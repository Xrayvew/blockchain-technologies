// Вспомогательные функции для работы с DOM.

/**
 * Создаёт HTML-элемент: el('p', { class: 'card__text' }, 'Текст').
 * Текст добавляется как текстовый узел, а не через innerHTML,
 * поэтому пользовательский ввод не может внедрить разметку или скрипт.
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;

    if (key === 'class') {
      node.className = value;
    } else if (key === 'text') {
      node.textContent = value;
    } else if (key === 'dataset') {
      Object.assign(node.dataset, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, value);
    }
  }

  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

/**
 * Создаёт SVG-иконку из набора готовых контуров.
 * Иконки — собственные простые рисунки, их код хранится в объекте ICONS.
 */
const ICONS = {
  finance: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
  government: '<path d="M3 21h18M5 21V10M19 21V10M9.5 21v-7M14.5 21v-7M2 10l10-6 10 6z"/>',
  business: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  society: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 4.8"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] ?? '';
  return svg;
}

/**
 * Откладывает вызов функции, пока пользователь не перестанет печатать.
 * Нужна, чтобы не пересчитывать список на каждое нажатие клавиши.
 */
export function debounce(fn, delay = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Возвращает фрагмент текста, в котором совпадения с запросом обёрнуты в <mark>.
 * Работает через текстовые узлы — без innerHTML.
 */
export function highlight(text, query, markClass) {
  const fragment = document.createDocumentFragment();
  const q = query.trim().toLowerCase();

  if (!q) {
    fragment.append(text);
    return fragment;
  }

  const lower = text.toLowerCase();
  let position = 0;
  let index = lower.indexOf(q);

  while (index !== -1) {
    fragment.append(text.slice(position, index));
    fragment.append(el('mark', { class: markClass }, text.slice(index, index + q.length)));
    position = index + q.length;
    index = lower.indexOf(q, position);
  }

  fragment.append(text.slice(position));
  return fragment;
}
