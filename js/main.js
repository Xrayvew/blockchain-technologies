// Точка входа: подключается на всех страницах как ES-модуль.
// Сначала запускает общие модули, затем — модуль текущей страницы.
import { initTheme } from './modules/theme.js';
import { initNav } from './modules/nav.js';
import { initScrollTop } from './modules/scroll-top.js';

initTheme();
initNav();
initScrollTop();

// Модуль страницы выбирается по атрибуту data-page у <body>.
// Динамический import() загружает только тот код, который нужен этой странице.
const pageModules = {
  home: () => import('./pages/home.js'),
  basics: () => import('./pages/basics.js'),
  applications: () => import('./pages/applications.js'),
  history: () => import('./pages/history.js'),
  glossary: () => import('./pages/glossary.js'),
  quiz: () => import('./pages/quiz.js'),
  feedback: () => import('./pages/feedback.js'),
};

const page = document.body.dataset.page;

if (pageModules[page]) {
  pageModules[page]()
    .then((module) => module.init())
    .catch((error) => console.error(`Не удалось запустить модуль страницы «${page}»:`, error));
}
