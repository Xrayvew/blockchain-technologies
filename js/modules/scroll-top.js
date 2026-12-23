// Кнопка «Наверх»: появляется после прокрутки страницы вниз.

const SHOW_AFTER = 500; // пикселей прокрутки

export function initScrollTop() {
  const button = document.querySelector('.scroll-top');
  if (!button) return;

  let ticking = false;

  function update() {
    button.classList.toggle('scroll-top--visible', window.scrollY > SHOW_AFTER);
    ticking = false;
  }

  // requestAnimationFrame ограничивает пересчёт одним разом за кадр
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );

  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelector('.logo')?.focus({ preventScroll: true });
  });

  update();
}
