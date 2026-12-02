import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { usePersistentState } from '../lib/storage.js';
import { getProduct } from '../data/products.js';
import { useToast } from './ToastContext.jsx';

/* Избранное: список id услуг, хранится в localStorage и переживает перезагрузку. */

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const [ids, setIds] = usePersistentState('zc-favorites', []);
  const { notify } = useToast();
  const idsRef = useRef(ids);
  useEffect(() => { idsRef.current = ids; }, [ids]);

  const toggle = useCallback((id) => {
    const product = getProduct(id);
    const list = idsRef.current;
    const wasFavorite = list.includes(id);
    const next = wasFavorite ? list.filter((x) => x !== id) : [...list, id];
    idsRef.current = next;
    setIds(next);
    notify(wasFavorite
      ? { variant: 'info', title: 'Убрано из избранного', text: product?.title }
      : { variant: 'heart', title: 'Добавлено в избранное', text: `${product?.title}. Список — в личном кабинете.` });
  }, [setIds, notify]);

  const value = useMemo(() => ({
    ids,
    has: (id) => ids.includes(id),
    toggle,
    remove: (id) => setIds((list) => list.filter((x) => x !== id)),
  }), [ids, toggle, setIds]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
