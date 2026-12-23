// Страница «Основы»: вкладки и интерактивная модель цепочки блоков.
import { initTabs } from '../modules/tabs.js';
import { el } from '../modules/dom.js';
import { load, save, remove } from '../modules/storage.js';
import {
  GENESIS_PREV_HASH,
  calcHash,
  createBlock,
  isBlockValid,
  mineBlock,
  relink,
} from '../modules/blockchain.js';

const STORAGE_KEY = 'chain-demo';
const MAX_BLOCKS = 8;
const INITIAL_DATA = ['Генезис-блок: начало цепочки', 'Аня → Борис: 5 монет', 'Борис → Вика: 2 монеты'];

// Состояние модели
const state = {
  blocks: [],
  difficulty: 3,
  mining: false,
};

// Ссылки на элементы страницы
const ui = {};

// Очередь пересчётов: пересчёты после ввода выполняются строго по порядку
let pending = Promise.resolve();
function schedule(task) {
  pending = pending.then(task).catch((error) => console.error(error));
  return pending;
}

export async function init() {
  document.querySelectorAll('[data-tabs]').forEach(initTabs);

  ui.chain = document.getElementById('chain');
  ui.status = document.getElementById('chain-status');
  ui.difficulty = document.getElementById('difficulty');
  ui.add = document.getElementById('add-block');
  ui.reset = document.getElementById('reset-chain');
  if (!ui.chain) return;

  // Web Crypto доступен только в «безопасном контексте»: https:// или localhost
  if (!window.crypto?.subtle) {
    setStatus('Модель недоступна: откройте сайт по https или через локальный сервер.', 'error');
    [ui.difficulty, ui.add, ui.reset].forEach((control) => (control.disabled = true));
    return;
  }

  ui.difficulty.addEventListener('change', onDifficultyChange);
  ui.add.addEventListener('click', onAddBlock);
  ui.reset.addEventListener('click', onReset);
  ui.chain.addEventListener('input', onDataInput);
  ui.chain.addEventListener('click', onMineClick);

  // Восстанавливаем цепочку из localStorage или создаём новую
  const saved = load(STORAGE_KEY, null);
  if (saved && Array.isArray(saved.blocks) && saved.blocks.length > 0) {
    state.difficulty = [2, 3, 4].includes(saved.difficulty) ? saved.difficulty : 3;
    state.blocks = saved.blocks.slice(0, MAX_BLOCKS).map((block, i) => ({
      index: i + 1,
      timestamp: Number(block.timestamp) || Date.now(),
      data: String(block.data ?? ''),
      nonce: Number(block.nonce) || 0,
      prevHash: '',
      hash: '',
    }));
    ui.difficulty.value = String(state.difficulty);
    await relink(state.blocks);
    render();
  } else {
    await createInitialChain();
  }
}

/** Создаёт и майнит начальную цепочку из трёх блоков */
async function createInitialChain() {
  setControlsDisabled(true);
  setStatus('Майним начальную цепочку…');
  state.blocks = [];

  for (const data of INITIAL_DATA) {
    const prev = state.blocks.at(-1);
    const block = createBlock(state.blocks.length + 1, data, prev ? prev.hash : GENESIS_PREV_HASH);
    const result = await mineBlock(block, state.difficulty);
    block.nonce = result.nonce;
    block.hash = result.hash;
    state.blocks.push(block);
  }

  setControlsDisabled(false);
  persist();
  render();
}

/* ---------- Отрисовка ---------- */

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/** Создаёт разметку одного блока */
function renderBlock(block, i) {
  const textarea = el('textarea', {
    class: 'chain__input',
    id: `block-data-${i}`,
    rows: 3,
    maxlength: 200,
    dataset: { role: 'data' },
  });
  textarea.value = block.data;

  return el(
    'article',
    { class: 'chain__block', dataset: { index: i }, 'aria-labelledby': `block-title-${i}` },
    el(
      'div',
      { class: 'chain__head' },
      el('h3', { class: 'chain__title', id: `block-title-${i}` }, `Блок #${block.index}`),
      el('span', { class: 'chain__badge', dataset: { role: 'badge' } }),
    ),
    el(
      'p',
      { class: 'chain__meta' },
      el('span', {}, 'Создан: ', el('time', { datetime: new Date(block.timestamp).toISOString() }, formatTime(block.timestamp))),
      el('span', {}, 'Nonce: ', el('b', { dataset: { role: 'nonce' } })),
    ),
    el('div', { class: 'chain__field' }, el('label', { class: 'chain__label', for: textarea.id }, 'Данные'), textarea),
    el(
      'div',
      { class: 'chain__field' },
      el('span', { class: 'chain__label' }, 'Хеш предыдущего блока'),
      el('p', { class: 'chain__hash', dataset: { role: 'prev' } }),
    ),
    el(
      'div',
      { class: 'chain__field' },
      el('span', { class: 'chain__label' }, 'Хеш этого блока'),
      el('p', { class: 'chain__hash', dataset: { role: 'hash' } }),
    ),
    el(
      'div',
      { class: 'chain__footer' },
      el('span', { class: 'chain__info', dataset: { role: 'info' }, 'aria-live': 'polite' }),
      el('button', { class: 'button button--primary button--small', type: 'button', dataset: { action: 'mine' } }, 'Майнить'),
    ),
  );
}

/** Полная перерисовка цепочки (при загрузке, добавлении и сбросе) */
function render() {
  ui.chain.replaceChildren(...state.blocks.map(renderBlock));
  refresh();
}

/** Показывает хеш, выделяя нули в начале, которых требует сложность */
function renderHash(target, hash) {
  const zeros = hash.match(/^0*/)[0].length;
  const highlighted = Math.min(zeros, state.difficulty);
  target.replaceChildren(el('span', { class: 'chain__zeros' }, hash.slice(0, highlighted)), hash.slice(highlighted));
}

/** Обновляет хеши, nonce и статусы блоков без пересоздания полей ввода */
function refresh() {
  const nodes = ui.chain.querySelectorAll('.chain__block');
  let allValid = true;

  state.blocks.forEach((block, i) => {
    const node = nodes[i];
    const valid = isBlockValid(state.blocks, i, state.difficulty);
    allValid = allValid && valid;

    node.classList.toggle('chain__block--invalid', !valid);
    node.querySelector('[data-role="badge"]').textContent = valid ? 'валиден' : 'нарушен';
    node.querySelector('[data-role="nonce"]').textContent = String(block.nonce);
    renderHash(node.querySelector('[data-role="prev"]'), block.prevHash);
    renderHash(node.querySelector('[data-role="hash"]'), block.hash);
  });

  if (allValid) {
    setStatus(`Цепочка корректна — блоков в цепочке: ${state.blocks.length}`, 'ok');
  } else {
    setStatus('Цепочка нарушена: перемайните красные блоки по порядку', 'error');
  }
  updateAddButton();
}

function setStatus(text, type) {
  ui.status.textContent = text;
  ui.status.classList.toggle('demo__status--ok', type === 'ok');
  ui.status.classList.toggle('demo__status--error', type === 'error');
}

function updateAddButton() {
  const full = state.blocks.length >= MAX_BLOCKS;
  ui.add.disabled = state.mining || full;
  ui.add.textContent = full ? `Максимум ${MAX_BLOCKS} блоков` : 'Добавить блок';
}

function setControlsDisabled(disabled) {
  ui.difficulty.disabled = disabled;
  ui.add.disabled = disabled;
  ui.reset.disabled = disabled;
}

/** Блокирует интерфейс на время майнинга */
function setMining(on, activeNode) {
  state.mining = on;
  setControlsDisabled(on);
  activeNode.classList.toggle('chain__block--mining', on);

  ui.chain.querySelectorAll('[data-action="mine"]').forEach((button) => {
    button.disabled = on;
  });
  ui.chain.querySelectorAll('[data-role="data"]').forEach((textarea) => {
    textarea.readOnly = on;
  });
  activeNode.querySelector('[data-action="mine"]').textContent = on ? 'Майнинг…' : 'Майнить';
  if (!on) updateAddButton();
}

function persist() {
  save(STORAGE_KEY, {
    difficulty: state.difficulty,
    blocks: state.blocks.map(({ timestamp, data, nonce }) => ({ timestamp, data, nonce })),
  });
}

/* ---------- Обработчики событий ---------- */

/** Пользователь меняет данные блока: пересчитываем его и все следующие блоки */
function onDataInput(event) {
  const textarea = event.target.closest('[data-role="data"]');
  if (!textarea || state.mining) return;

  const i = Number(textarea.closest('.chain__block').dataset.index);
  state.blocks[i].data = textarea.value;

  schedule(async () => {
    await relink(state.blocks, i);
    refresh();
    persist();
  });
}

/** Кнопка «Майнить»: подбираем nonce для блока */
async function onMineClick(event) {
  const button = event.target.closest('[data-action="mine"]');
  if (!button || state.mining) return;

  const node = button.closest('.chain__block');
  const i = Number(node.dataset.index);
  const info = node.querySelector('[data-role="info"]');

  await pending; // дожидаемся пересчёта после последнего ввода
  setMining(true, node);

  const started = performance.now();
  const result = await mineBlock(state.blocks[i], state.difficulty, (attempts) => {
    info.textContent = `Перебрано: ${attempts.toLocaleString('ru-RU')}`;
  });
  const ms = Math.round(performance.now() - started);

  state.blocks[i].nonce = result.nonce;
  state.blocks[i].hash = result.hash;
  await relink(state.blocks, i + 1); // следующие блоки получают новый «хеш предыдущего»

  setMining(false, node);
  refresh();
  persist();
  info.textContent = `Найден за ${result.attempts.toLocaleString('ru-RU')} попыток, ${ms} мс`;
}

/** Добавление нового пустого блока в конец цепочки */
async function onAddBlock() {
  if (state.mining || state.blocks.length >= MAX_BLOCKS) return;
  await pending;

  const prev = state.blocks.at(-1);
  const block = createBlock(state.blocks.length + 1, '', prev.hash);
  block.hash = await calcHash(block);
  state.blocks.push(block);

  render();
  persist();
  ui.chain.lastElementChild.querySelector('[data-role="data"]').focus();
}

/** Смена сложности: блоки проверяются по новому правилу */
function onDifficultyChange() {
  state.difficulty = Number(ui.difficulty.value);
  refresh();
  persist();
}

/** Сброс к исходной цепочке */
async function onReset() {
  if (state.mining) return;
  if (!window.confirm('Сбросить модель к исходной цепочке из трёх блоков?')) return;
  await pending;
  remove(STORAGE_KEY);
  ui.chain.replaceChildren();
  await createInitialChain();
}
