import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

/* localStorage может быть недоступен (приватный режим, запрет cookies) —
   тогда состояние просто живёт до перезагрузки страницы. */
export const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* без сохранения */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* без сохранения */ }
  },
};

/** Подписка на изменения ключа из других вкладок. */
function useStorageSync(key, onChange) {
  const handler = useRef(onChange);
  handler.current = onChange;
  useEffect(() => {
    const listener = (event) => {
      if (event.key === key) handler.current(storage.get(key, undefined));
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  }, [key]);
}

/** useState, который сохраняется в localStorage и синхронизируется между вкладками. */
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => storage.get(key, initial));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    storage.set(key, value);
  }, [key, value]);
  useStorageSync(key, (next) => setValue(next === undefined ? initial : next));
  return [value, setValue];
}

/** useReducer с сохранением в localStorage. Внешнее изменение приходит экшеном { type: '@@sync' }. */
export function usePersistentReducer(key, reducer, initial) {
  const wrapped = useCallback((state, action) => (action.type === '@@sync' ? action.state : reducer(state, action)), [reducer]);
  const [state, dispatch] = useReducer(wrapped, undefined, () => storage.get(key, initial));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    storage.set(key, state);
  }, [key, state]);
  useStorageSync(key, (next) => dispatch({ type: '@@sync', state: next === undefined ? initial : next }));
  return [state, dispatch];
}
