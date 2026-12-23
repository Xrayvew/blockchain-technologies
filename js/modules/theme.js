// Переключатель светлой и тёмной темы.
// Тема хранится в атрибуте data-theme у <html>; CSS-переменные меняют цвета всего сайта.
// Выбор сохраняется в localStorage и применяется на всех страницах.

const STORAGE_KEY = 'theme';
const root = document.documentElement;

function currentTheme() {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Обновляет подпись кнопки для программ экранного доступа */
function updateButton(button) {
  const isDark = currentTheme() === 'dark';
  button.setAttribute('aria-pressed', String(isDark));
  button.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
  button.title = isDark ? 'Светлая тема' : 'Тёмная тема';
}

function applyTheme(theme, button) {
  root.dataset.theme = theme;
  updateButton(button);
}

export function initTheme() {
  const button = document.querySelector('.theme-toggle');
  if (!button) return;

  updateButton(button);

  button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, button);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // без хранилища тема просто не запомнится
    }
  });

  // Если тему переключили в другой вкладке сайта — применяем её и здесь
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
      applyTheme(event.newValue, button);
    }
  });
}
