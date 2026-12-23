// Страница «История»: лента событий с фильтром по периодам и сортировкой.
import { eras, events } from '../../data/history.js';
import { el } from '../modules/dom.js';

const state = {
  era: 'all',
  newestFirst: false,
};

const ui = {};
let observer = null;

export function init() {
  ui.timeline = document.getElementById('timeline');
  ui.chips = document.getElementById('era-chips');
  ui.sort = document.getElementById('sort-button');
  ui.summary = document.getElementById('timeline-summary');
  if (!ui.timeline) return;

  // Плавное появление событий при прокрутке (если пользователь не отключил анимацию)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    ui.timeline.classList.add('timeline--animated');
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('timeline__item--visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 },
    );
  }

  renderChips();
  render();

  ui.chips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-era]');
    if (!chip) return;
    state.era = chip.dataset.era;
    renderChips();
    render();
  });

  ui.sort.addEventListener('click', () => {
    state.newestFirst = !state.newestFirst;
    ui.sort.setAttribute('aria-pressed', String(state.newestFirst));
    ui.sort.textContent = state.newestFirst ? 'Сначала старые' : 'Сначала новые';
    render();
  });
}

function renderChips() {
  ui.chips.replaceChildren(
    ...eras.map((era) => {
      const active = era.id === state.era;
      return el(
        'button',
        { class: `chip${active ? ' chip--active' : ''}`, type: 'button', 'aria-pressed': String(active), dataset: { era: era.id } },
        era.label,
      );
    }),
  );
}

function render() {
  const items = events
    .filter((event) => state.era === 'all' || event.era === state.era)
    .sort((a, b) => (state.newestFirst ? b.year - a.year : a.year - b.year));

  ui.timeline.replaceChildren(
    ...items.map((event) =>
      el(
        'li',
        { class: 'timeline__item' },
        el('time', { class: 'timeline__year', datetime: String(event.year) }, String(event.year)),
        el('h3', { class: 'timeline__title' }, event.title),
        el('p', { class: 'timeline__text' }, event.text),
      ),
    ),
  );

  if (observer) {
    ui.timeline.querySelectorAll('.timeline__item').forEach((item) => observer.observe(item));
  }

  const first = items.at(0)?.year;
  const last = items.at(-1)?.year;
  ui.summary.textContent = `Событий: ${items.length}, ${Math.min(first, last)}–${Math.max(first, last)} гг.`;
}
