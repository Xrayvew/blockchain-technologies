// Обёртка над localStorage: хранит данные в формате JSON
// и не ломает сайт, если хранилище недоступно или данные повреждены.

/** Прочитать значение по ключу. Если его нет или оно повреждено — вернуть fallback. */
export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Сохранить значение по ключу */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Не удалось сохранить «${key}» в localStorage:`, error);
    return false;
  }
}

/** Удалить значение по ключу */
export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // хранилище недоступно — удалять нечего
  }
}
