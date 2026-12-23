// Страница «Применение»: каталог с поиском и фильтром по сферам.
import { applications, categories } from '../../data/applications.js';
import { el, icon, debounce, highlight } from '../modules/dom.js';

const state = {
  category: 'all',
  query: '',
};

const ui = {};

export function init() {
  ui.list = document.getElementById('apps-list');
  ui.search = document.getElementById('apps-search');
  ui.chips = document.getElementById('apps-chips');
  ui.summary = document.getElementById('apps-summary');
  ui.empty = document.getElementById('apps-empty');
  if (!ui.list) return;

  // Фильтр можно передать ссылкой с другой страницы: applications.html?category=finance
  const params = new URLSearchParams(window.location.search);
  if (categories.some((c) => c.id === params.get('category'))) {
    state.category = params.get('category');
  }
  state.query = params.get('q') ?? '';
  ui.search.value = state.query;

  renderChips();
  render();

  ui.chips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category]');
    if (!chip) return;
    state.category = chip.dataset.category;
    renderChips();
    render();
    updateUrl();
  });

  ui.search.addEventListener(
    'input',
    debounce(() => {
      state.query = ui.search.value;
      render();
      updateUrl();
    }),
  );
}

function renderChips() {
  ui.chips.replaceChildren(
    ...categories.map((category) => {
      const active = category.id === state.category;
      return el(
        'button',
        {
          class: `chip${active ? ' chip--active' : ''}`,
          type: 'button',
          'aria-pressed': String(active),
          dataset: { category: category.id },
        },
        category.label,
      );
    }),
  );
}

/** Отбирает подходящие карточки и перерисовывает список */
function render() {
  const query = state.query.trim().toLowerCase();

  const items = applications.filter((item) => {
    const inCategory = state.category === 'all' || item.category === state.category;
    const text = `${item.title} ${item.text} ${item.examples.join(' ')}`.toLowerCase();
    return inCategory && (!query || text.includes(query));
  });

  ui.list.replaceChildren(...items.map(createCard));
  ui.summary.textContent = `Найдено: ${items.length} из ${applications.length}`;
  ui.empty.hidden = items.length > 0;
}

function createCard(item) {
  const categoryLabel = categories.find((c) => c.id === item.category).label;

  return el(
    'li',
    { class: 'card' },
    el('span', { class: 'card__icon' }, icon(item.category)),
    el('span', { class: 'card__tag' }, categoryLabel),
    el('h3', { class: 'card__title' }, highlight(item.title, state.query, 'glossary__mark')),
    el('p', { class: 'card__text' }, highlight(item.text, state.query, 'glossary__mark')),
    el(
      'details',
      { class: 'card__more' },
      el('summary', { class: 'card__summary' }, 'Примеры'),
      el('ul', { class: 'card__list' }, item.examples.map((example) => el('li', {}, highlight(example, state.query, 'glossary__mark')))),
    ),
  );
}

/** Сохраняет фильтр в адресной строке, чтобы ссылкой можно было поделиться */
function updateUrl() {
  const params = new URLSearchParams();
  if (state.category !== 'all') params.set('category', state.category);
  if (state.query.trim()) params.set('q', state.query.trim());
  const search = params.toString();
  history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
}
