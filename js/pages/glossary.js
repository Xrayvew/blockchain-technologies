// Страница «Словарь»: термины загружаются из локального JSON-файла.
// Поиск, алфавитный указатель и избранное (сохраняется в localStorage).
import { el, icon, debounce, highlight } from '../modules/dom.js';
import { load, save } from '../modules/storage.js';

const DATA_URL = new URL('../../data/glossary.json', import.meta.url);
const FAVORITES_KEY = 'glossary-favorites';

const state = {
  terms: [],
  query: '',
  letter: 'all',
  favoritesOnly: false,
  favorites: new Set(load(FAVORITES_KEY, [])),
};

const ui = {};

export async function init() {
  ui.list = document.getElementById('glossary-list');
  ui.search = document.getElementById('glossary-search');
  ui.letters = document.getElementById('letters');
  ui.favoritesOnly = document.getElementById('favorites-only');
  ui.summary = document.getElementById('glossary-summary');
  ui.empty = document.getElementById('glossary-empty');
  if (!ui.list) return;

  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const terms = await response.json();
    state.terms = terms.sort((a, b) => a.term.localeCompare(b.term, 'ru'));
  } catch (error) {
    console.error('Ошибка загрузки словаря:', error);
    ui.summary.textContent = 'Не удалось загрузить словарь. Откройте сайт через веб-сервер (например, Live Server в VS Code).';
    return;
  }

  renderLetters();
  render();
  focusTargetTerm();

  ui.search.addEventListener(
    'input',
    debounce(() => {
      state.query = ui.search.value;
      render();
    }),
  );

  ui.letters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-letter]');
    if (!button) return;
    state.letter = button.dataset.letter;
    renderLetters();
    render();
  });

  ui.favoritesOnly.addEventListener('change', () => {
    state.favoritesOnly = ui.favoritesOnly.checked;
    render();
  });

  // Делегирование: один обработчик на все кнопки «звёздочка»
  ui.list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-fav]');
    if (!button) return;
    toggleFavorite(button.dataset.fav);
  });

  // Переход по ссылке вида glossary.html#nonce без перезагрузки страницы
  window.addEventListener('hashchange', focusTargetTerm);
}

/** Первая буква термина в верхнем регистре */
function firstLetter(term) {
  return term.term[0].toUpperCase();
}

function renderLetters() {
  const letters = [...new Set(state.terms.map(firstLetter))];
  const buttons = [{ id: 'all', label: 'Все' }, ...letters.map((letter) => ({ id: letter, label: letter }))];

  ui.letters.replaceChildren(
    ...buttons.map(({ id, label }) => {
      const active = id === state.letter;
      return el(
        'button',
        {
          class: `letters__button${active ? ' letters__button--active' : ''}`,
          type: 'button',
          'aria-pressed': String(active),
          dataset: { letter: id },
        },
        label,
      );
    }),
  );
}

function render() {
  const query = state.query.trim().toLowerCase();

  const items = state.terms.filter((term) => {
    const byLetter = state.letter === 'all' || firstLetter(term) === state.letter;
    const byFavorite = !state.favoritesOnly || state.favorites.has(term.id);
    const text = `${term.term} ${term.en} ${term.definition}`.toLowerCase();
    return byLetter && byFavorite && (!query || text.includes(query));
  });

  ui.list.replaceChildren(...items.map(createItem));
  ui.empty.hidden = items.length > 0;
  ui.empty.textContent = state.favoritesOnly && state.favorites.size === 0
    ? 'В избранном пока пусто. Отметьте термины звёздочкой.'
    : 'Терминов не найдено.';
  ui.summary.textContent = `Показано: ${items.length} из ${state.terms.length}. В избранном: ${state.favorites.size}`;
}

function createItem(term) {
  const isFavorite = state.favorites.has(term.id);

  return el(
    'div',
    { class: 'glossary__item', id: term.id },
    el(
      'dt',
      { class: 'glossary__term' },
      el('span', {}, highlight(term.term, state.query, 'glossary__mark'), el('span', { class: 'glossary__en' }, term.en)),
      el(
        'button',
        {
          class: `glossary__fav${isFavorite ? ' glossary__fav--active' : ''}`,
          type: 'button',
          'aria-pressed': String(isFavorite),
          'aria-label': `${isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}: ${term.term}`,
          dataset: { fav: term.id },
        },
        icon('star'),
      ),
    ),
    el('dd', { class: 'glossary__definition' }, highlight(term.definition, state.query, 'glossary__mark')),
  );
}

function toggleFavorite(id) {
  if (state.favorites.has(id)) {
    state.favorites.delete(id);
  } else {
    state.favorites.add(id);
  }
  const saved = save(FAVORITES_KEY, [...state.favorites]);
  render();
  if (!saved) ui.summary.textContent += ' Изменения действуют только до перезагрузки.';
  // Возвращаем фокус на ту же кнопку после перерисовки
  ui.list.querySelector(`[data-fav="${CSS.escape(id)}"]`)?.focus();
}

/** Если пришли по ссылке glossary.html#термин — подсвечиваем и показываем термин */
function focusTargetTerm() {
  let id;
  try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
  if (!id) return;

  ui.list.querySelectorAll('.glossary__item--target').forEach((item) => item.classList.remove('glossary__item--target'));
  const target = document.getElementById(id);
  if (target && ui.list.contains(target)) {
    target.classList.add('glossary__item--target');
    target.scrollIntoView({ block: 'center' });
  }
}
