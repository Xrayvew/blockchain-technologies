// Главная страница: анимированные счётчики и блок «Знаете ли вы?».

const FACTS = [
  'Первый блок сети Bitcoin — генезис-блок — был создан 3 января 2009 года.',
  '22 мая 2010 года за 10 000 биткоинов купили две пиццы. Этот день отмечают как Bitcoin Pizza Day.',
  'Новый блок в сети Bitcoin появляется в среднем раз в 10 минут.',
  'Всего может быть выпущено не более 21 миллиона биткоинов.',
  'После перехода на Proof of Stake в 2022 году энергопотребление Ethereum сократилось примерно на 99,95 %.',
  'Награда за блок в Bitcoin уменьшается вдвое каждые 210 000 блоков — это называется халвинг.',
  'Наименьшая единица биткоина — 1 сатоши, одна стомиллионная BTC.',
  'Идею связывать документы в цепочку хешей Стюарт Хабер и Скотт Сторнетта описали ещё в 1991 году.',
];

export function init() {
  initCounters();
  initFacts();
}

/** Счётчики плавно «досчитывают» до значения, когда блок появляется на экране */
function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return; // в HTML уже стоят итоговые значения

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 },
  );

  counters.forEach((counter) => observer.observe(counter));
}

function animateCounter(element) {
  const target = Number(element.dataset.count);
  const suffix = element.dataset.suffix ?? '';
  // Для года начинаем не с нуля, а с 1990 — так анимация выглядит естественнее
  const from = target > 1000 ? 1990 : 0;
  const duration = 1200;
  const start = performance.now();

  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // замедление к концу
    element.textContent = Math.round(from + (target - from) * eased) + suffix;
    if (progress < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

/** Кнопка «Другой факт» показывает случайный факт, не повторяя текущий */
function initFacts() {
  const text = document.getElementById('fact-text');
  const button = document.getElementById('fact-button');
  if (!text || !button) return;

  let current = 0;

  button.addEventListener('click', () => {
    let next;
    do {
      next = Math.floor(Math.random() * FACTS.length);
    } while (next === current);
    current = next;

    // Короткое затухание текста перед сменой
    text.classList.add('fact__text--hidden');
    setTimeout(() => {
      text.textContent = FACTS[current];
      text.classList.remove('fact__text--hidden');
    }, 200);
  });
}
