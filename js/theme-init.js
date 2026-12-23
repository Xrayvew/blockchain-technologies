// Подключается в <head> обычным (не модульным) скриптом и выполняется ДО отрисовки страницы.
// Сразу ставит сохранённую тему, чтобы при загрузке не было «вспышки» светлой темы.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('theme');
  } catch (e) {
    // localStorage может быть недоступен (например, в режиме инкогнито с запретом хранилища)
  }
  if (theme !== 'light' && theme !== 'dark') {
    // Если пользователь ещё не выбирал тему — берём настройку операционной системы
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
