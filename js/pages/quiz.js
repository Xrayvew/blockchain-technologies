// Страница «Тест»: 10 случайных вопросов, пояснения, результат и разбор ошибок.
import { questions } from '../../data/quiz.js';
import { el } from '../modules/dom.js';
import { load, save } from '../modules/storage.js';

const QUESTIONS_PER_TEST = 10;
const BEST_KEY = 'quiz-best';

const state = {
  list: [], // вопросы текущей попытки
  current: 0, // номер текущего вопроса
  score: 0, // количество правильных ответов
  answered: false, // дан ли ответ на текущий вопрос
  mistakes: [], // ошибки для разбора в конце
};

let root = null;

export function init() {
  root = document.getElementById('quiz');
  if (!root) return;

  showBest(document.getElementById('quiz-best'));
  document.getElementById('quiz-start')?.addEventListener('click', start);
}

/** Перемешивание массива (алгоритм Фишера — Йетса) */
function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showBest(target) {
  if (!target) return;
  const best = load(BEST_KEY, null);
  target.textContent = best
    ? `Ваш лучший результат: ${best.score} из ${best.total} (${new Date(best.date).toLocaleDateString('ru-RU')})`
    : 'Вы ещё не проходили тест.';
}

function start() {
  state.list = shuffle(questions).slice(0, QUESTIONS_PER_TEST);
  state.current = 0;
  state.score = 0;
  state.mistakes = [];
  renderQuestion();
}

function renderQuestion() {
  const question = state.list[state.current];
  const total = state.list.length;
  state.answered = false;

  const form = el(
    'form',
    { class: 'quiz__form', novalidate: true },
    el(
      'div',
      { class: 'quiz__top' },
      el('span', {}, `Вопрос ${state.current + 1} из ${total}`),
      el('span', { dataset: { role: 'score' } }, `Правильных: ${state.score}`),
    ),
    el(
      'div',
      {
        class: 'quiz__progress',
        role: 'progressbar',
        'aria-label': 'Пройдено вопросов',
        'aria-valuemin': '0',
        'aria-valuemax': String(total),
        'aria-valuenow': String(state.current),
      },
      el('div', { class: 'quiz__progress-bar', style: `width: ${(state.current / total) * 100}%` }),
    ),
    el(
      'fieldset',
      { class: 'quiz__fieldset' },
      el('legend', { class: 'quiz__question', tabindex: '-1' }, question.question),
      el(
        'div',
        { class: 'quiz__options' },
        question.options.map((option, i) =>
          el(
            'label',
            { class: 'quiz__option' },
            el('input', { class: 'quiz__radio', type: 'radio', name: 'answer', value: String(i) }),
            el('span', {}, option),
          ),
        ),
      ),
    ),
    el('p', { class: 'quiz__feedback', role: 'status', hidden: true }),
    el('div', { class: 'quiz__actions' }, el('button', { class: 'button button--primary', type: 'submit' }, 'Ответить')),
  );

  form.addEventListener('submit', onSubmit);
  root.replaceChildren(form);
  form.querySelector('.quiz__question').focus();
}

function onSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;

  // Ответ уже дан — кнопка работает как «Далее»
  if (state.answered) {
    next();
    return;
  }

  const feedback = form.querySelector('.quiz__feedback');
  const checked = form.querySelector('input[name="answer"]:checked');
  if (!checked) {
    feedback.hidden = false;
    feedback.className = 'quiz__feedback';
    feedback.textContent = 'Выберите один из вариантов ответа.';
    return;
  }

  const question = state.list[state.current];
  const chosen = Number(checked.value);
  const correct = chosen === question.answer;
  state.answered = true;

  if (correct) {
    state.score++;
  } else {
    state.mistakes.push({
      question: question.question,
      chosen: question.options[chosen],
      right: question.options[question.answer],
      explanation: question.explanation,
    });
  }

  // Подсвечиваем правильный и выбранный варианты, блокируем выбор
  form.querySelectorAll('.quiz__option').forEach((label, i) => {
    if (i === question.answer) label.classList.add('quiz__option--correct');
    else if (i === chosen) label.classList.add('quiz__option--wrong');
    label.querySelector('input').disabled = true;
  });

  feedback.hidden = false;
  feedback.className = `quiz__feedback quiz__feedback--${correct ? 'correct' : 'wrong'}`;
  feedback.replaceChildren(el('strong', {}, correct ? 'Верно! ' : 'Неверно. '), question.explanation);

  form.querySelector('[data-role="score"]').textContent = `Правильных: ${state.score}`;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = state.current + 1 < state.list.length ? 'Следующий вопрос' : 'Показать результат';
  button.focus();
}

function next() {
  state.current++;
  if (state.current < state.list.length) {
    renderQuestion();
  } else {
    renderResult();
  }
}

function renderResult() {
  const total = state.list.length;
  const best = load(BEST_KEY, null);
  const isRecord = !best || state.score > best.score;
  const saved = !isRecord || save(BEST_KEY, { score: state.score, total, date: new Date().toISOString() });

  const percent = Math.round((state.score / total) * 100);
  let verdict = 'Стоит ещё раз изучить раздел «Основы» и словарь терминов.';
  if (percent >= 90) verdict = 'Отлично! Вы уверенно разбираетесь в блокчейне.';
  else if (percent >= 60) verdict = 'Хороший результат. Повторите темы, в которых были ошибки.';

  root.replaceChildren(
    el(
      'div',
      { class: 'quiz__result' },
      el('h2', { tabindex: '-1', dataset: { role: 'result-title' } }, 'Результат'),
      el('p', { class: 'quiz__score' }, `${state.score} из ${total}`),
      el('p', {}, verdict),
      el('p', { class: 'quiz__best' }, !saved ? 'Браузер не сохранил результат.' : isRecord ? 'Это ваш новый лучший результат!' : `Лучший результат: ${best.score} из ${best.total}`),
    ),
    state.mistakes.length > 0
      ? el(
          'section',
          { class: 'quiz__mistakes', 'aria-label': 'Разбор ошибок' },
          el('h3', {}, 'Разбор ошибок'),
          state.mistakes.map((mistake) =>
            el(
              'article',
              { class: 'quiz__mistake' },
              el('p', {}, el('strong', {}, mistake.question)),
              el('p', { class: 'quiz__mistake-answer' }, `Ваш ответ: ${mistake.chosen}. Правильный ответ: ${mistake.right}.`),
              el('p', { class: 'quiz__mistake-answer' }, mistake.explanation),
            ),
          ),
        )
      : null,
    el(
      'div',
      { class: 'quiz__actions' },
      el('a', { class: 'button button--outline', href: 'basics.html' }, 'Повторить основы'),
      el('button', { class: 'button button--primary', type: 'button', onClick: start }, 'Пройти ещё раз'),
    ),
  );

  root.querySelector('[data-role="result-title"]').focus();
}
