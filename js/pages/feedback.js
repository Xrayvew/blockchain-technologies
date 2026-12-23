// Страница «Обратная связь»: проверка полей формы и список сохранённых обращений.
import { el } from '../modules/dom.js';
import { load, save } from '../modules/storage.js';

const STORAGE_KEY = 'feedback-messages';
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 1000;

const TOPICS = {
  question: 'Вопрос по материалу',
  error: 'Ошибка на сайте',
  idea: 'Предложение новой темы',
};

const LEVELS = {
  beginner: 'новичок',
  middle: 'немного разбирается',
  expert: 'профессионал',
};

// Правила проверки: функция возвращает текст ошибки или пустую строку, если всё верно
const validators = {
  name(value) {
    const name = value.trim();
    if (!name) return 'Введите имя';
    if (name.length < 2) return 'Имя должно содержать не менее 2 символов';
    if (!/^\p{L}+([ -]\p{L}+)*$/u.test(name)) return 'Проверьте буквы, пробелы и дефисы';
    return '';
  },
  email(value) {
    const email = value.trim();
    if (!email) return 'Введите адрес электронной почты';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Проверьте адрес, например: name@mail.ru';
    return '';
  },
  topic(value) {
    return value ? '' : 'Выберите тему обращения';
  },
  level(value) {
    return value ? '' : 'Укажите уровень знаний';
  },
  message(value) {
    const length = value.trim().length;
    if (length < MESSAGE_MIN) return `Слишком коротко: добавьте ещё ${MESSAGE_MIN - length} симв.`;
    if (length > MESSAGE_MAX) return `Не более ${MESSAGE_MAX} символов`;
    return '';
  },
  agree(checked) {
    return checked ? '' : 'Без согласия отправить форму нельзя';
  },
};

const FIELDS = Object.keys(validators);
const ui = {};
const touched = new Set(); // поля, с которыми пользователь уже работал

export function init() {
  ui.form = document.getElementById('feedback-form');
  ui.counter = document.getElementById('message-counter');
  ui.success = document.getElementById('form-success');
  ui.list = document.getElementById('messages-list');
  ui.empty = document.getElementById('messages-empty');
  if (!ui.form) return;

  // Тему можно передать ссылкой: feedback.html?topic=error
  const topic = new URLSearchParams(window.location.search).get('topic');
  if (topic in TOPICS) ui.form.elements.topic.value = topic;

  ui.form.addEventListener('input', onInput);
  ui.form.addEventListener('change', onChange);
  ui.form.addEventListener('focusout', onFocusOut);
  ui.form.addEventListener('submit', onSubmit);
  ui.form.addEventListener('reset', onReset);
  ui.list.addEventListener('click', onDelete);

  updateCounter();
  renderMessages();
}

/* ---------- Проверка полей ---------- */

function getValue(name) {
  if (name === 'agree') return ui.form.elements.agree.checked;
  return ui.form.elements[name].value; // для радиокнопок level — значение выбранной
}

function getControls(name) {
  return name === 'level' ? [...ui.form.querySelectorAll('input[name="level"]')] : [ui.form.elements[name]];
}

/** Проверяет поле, показывает или убирает сообщение об ошибке */
function validateField(name) {
  const error = validators[name](getValue(name));
  showError(name, error);
  return error === '';
}

function showError(name, error) {
  document.getElementById(`${name}-error`).textContent = error;
  getControls(name).forEach((control) => {
    control.setAttribute('aria-invalid', String(Boolean(error)));
    if (control.matches('.form__input, .form__select, .form__textarea')) {
      control.classList.toggle('form__input--invalid', Boolean(error));
    }
  });
}

function updateCounter() {
  const length = ui.form.elements.message.value.length;
  ui.counter.textContent = `${length} / ${MESSAGE_MAX}`;
}

/* ---------- Обработчики событий ---------- */

// Во время ввода перепроверяем только те поля, где уже показывали ошибку
function onInput(event) {
  ui.success.hidden = true;
  const { name } = event.target;
  if (name === 'message') updateCounter();
  if (touched.has(name)) validateField(name);
}

// Выпадающий список, радиокнопки и флажок проверяем сразу при выборе
function onChange(event) {
  const { name } = event.target;
  if (['topic', 'level', 'agree'].includes(name)) {
    touched.add(name);
    validateField(name);
  }
}

// При уходе из заполненного текстового поля — проверяем его
function onFocusOut(event) {
  const { name, value } = event.target;
  if (['name', 'email', 'message'].includes(name) && (value || touched.has(name))) {
    touched.add(name);
    validateField(name);
  }
}

function reportFailure(text) {
  ui.success.classList.add('form__success--error');
  ui.success.textContent = text;
  ui.success.hidden = false;
  ui.success.scrollIntoView({ block: 'nearest' });
}

function onSubmit(event) {
  event.preventDefault();
  FIELDS.forEach((name) => touched.add(name));

  const results = FIELDS.map(validateField);
  const firstInvalid = FIELDS[results.indexOf(false)];
  if (firstInvalid) {
    ui.success.hidden = true;
    getControls(firstInvalid)[0].focus();
    return;
  }

  const message = {
    id: Date.now(),
    name: getValue('name').trim(),
    email: getValue('email').trim(),
    topic: getValue('topic'),
    level: getValue('level'),
    text: getValue('message').trim(),
    date: new Date().toISOString(),
  };

  const messages = load(STORAGE_KEY, []);
  messages.unshift(message);
  if (!save(STORAGE_KEY, messages.slice(0, 20))) {
    reportFailure('Не удалось сохранить обращение. Проверьте доступ к хранилищу браузера. Текст остался в форме.');
    return;
  }
  ui.success.classList.remove('form__success--error');
  renderMessages();

  ui.form.reset();
  ui.success.textContent = `Спасибо, ${message.name}! Обращение «${TOPICS[message.topic]}» сохранено и появилось в списке «Ваши обращения».`;
  ui.success.hidden = false;
}

function onReset(event) {
  touched.clear();
  FIELDS.forEach((name) => showError(name, ''));
  // Кнопку «Очистить» нажал пользователь — прячем и сообщение об успехе
  if (event.isTrusted) ui.success.hidden = true;
  // Значения полей сбрасываются после события reset, поэтому счётчик обновляем чуть позже
  setTimeout(updateCounter, 0);
}

function onDelete(event) {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  const id = Number(button.dataset.delete);
  const remaining = load(STORAGE_KEY, []).filter((message) => message.id !== id);
  if (!save(STORAGE_KEY, remaining)) {
    reportFailure('Не удалось удалить обращение. Проверьте доступ к хранилищу браузера.');
    return;
  }
  ui.success.hidden = true;
  renderMessages();
}

/* ---------- Список обращений ---------- */

function renderMessages() {
  const messages = load(STORAGE_KEY, []);
  ui.empty.hidden = messages.length > 0;

  ui.list.replaceChildren(
    ...messages.map((message) => {
      const date = new Date(message.date).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      return el(
        'li',
        { class: 'messages__item' },
        el(
          'div',
          { class: 'messages__head' },
          el(
            'div',
            {},
            el('p', { class: 'messages__topic' }, TOPICS[message.topic] ?? 'Обращение'),
            el('p', { class: 'messages__meta' }, `${message.name}, ${LEVELS[message.level] ?? ''} · `, el('time', { datetime: message.date }, date)),
          ),
          el(
            'button',
            { class: 'messages__delete', type: 'button', dataset: { delete: message.id }, 'aria-label': `Удалить обращение от ${date}` },
            'Удалить',
          ),
        ),
        el('p', { class: 'messages__text' }, message.text),
      );
    }),
  );
}
