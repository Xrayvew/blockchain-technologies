// Мобильное меню: открытие и закрытие кнопкой-«бургером».

const DESKTOP_QUERY = window.matchMedia('(min-width: 900px)');

export function initNav() {
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.nav');
  if (!burger || !nav) return;

  function setOpen(open) {
    nav.classList.toggle('nav--open', open);
    burger.classList.toggle('burger--active', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  burger.addEventListener('click', () => {
    const open = !nav.classList.contains('nav--open');
    setOpen(open);
    // После открытия переводим фокус на первый пункт меню — удобно при работе с клавиатуры
    if (open) nav.querySelector('.nav__link')?.focus();
  });

  // Закрываем меню после выбора пункта
  nav.addEventListener('click', (event) => {
    if (event.target.closest('.nav__link')) setOpen(false);
  });

  // Закрываем по клавише Escape и возвращаем фокус на кнопку
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('nav--open')) {
      setOpen(false);
      burger.focus();
    }
  });

  // Закрываем по клику вне меню
  document.addEventListener('click', (event) => {
    if (nav.classList.contains('nav--open') && !nav.contains(event.target) && !burger.contains(event.target)) {
      setOpen(false);
    }
  });

  // При переходе к широкому экрану мобильное меню не нужно
  DESKTOP_QUERY.addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}
