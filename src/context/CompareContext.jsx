import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePersistentState } from '../lib/storage.js';
import { getProduct } from '../data/products.js';
import { useToast } from './ToastContext.jsx';

/* Сравнение: до 4 услуг. Список можно передать ссылкой catalog.html?compare=sub-8,sub-month —
   так подбор абонемента на главной открывает готовое сравнение. */

const CompareContext = createContext(null);
export const COMPARE_LIMIT = 4;

export function CompareProvider({ children }) {
  const [ids, setIds] = usePersistentState('zc-compare', []);
  const [isOpen, setOpen] = useState(false);
  const { notify } = useToast();
  // актуальный список: несколько кликов подряд не должны работать со старым значением
  const idsRef = useRef(ids);
  useEffect(() => { idsRef.current = ids; }, [ids]);

  // Сравнение из адреса страницы
  useEffect(() => {
    const url = new URL(window.location.href);
    const fromUrl = (url.searchParams.get('compare') || '').split(',').filter((id) => getProduct(id));
    if (!fromUrl.length) return;
    setIds(fromUrl.slice(0, COMPARE_LIMIT));
    setOpen(fromUrl.length > 1);
    url.searchParams.delete('compare');
    window.history.replaceState(null, '', url);
  }, [setIds]);

  const toggle = useCallback((id) => {
    const list = idsRef.current;
    if (!list.includes(id) && list.length >= COMPARE_LIMIT) {
      notify({ variant: 'warning', title: 'Можно сравнить до 4 услуг', text: 'Уберите одну из списка сравнения, чтобы добавить новую.' });
      return;
    }
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    idsRef.current = next;
    setIds(next);
  }, [setIds, notify]);

  const value = useMemo(() => ({
    ids,
    has: (id) => ids.includes(id),
    toggle,
    remove: (id) => setIds((list) => list.filter((x) => x !== id)),
    clear: () => { setIds([]); setOpen(false); },
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
  }), [ids, toggle, setIds, isOpen]);

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export const useCompare = () => useContext(CompareContext);
