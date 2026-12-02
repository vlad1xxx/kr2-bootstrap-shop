import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePersistentReducer } from '../lib/storage.js';
import { calcTotals } from '../lib/pricing.js';
import { getProduct } from '../data/products.js';
import { useToast } from './ToastContext.jsx';

/* Корзина: позиции + промокод. Позиция определяется товаром и вариантом
   (например, «Вводное занятие · индивидуально» и «Вводное занятие · мини-группа» — разные строки). */

const CartContext = createContext(null);
const MAX_QTY = 20;

const initialCart = { items: [], promo: '' };
export const itemKey = (productId, variant = '') => `${productId}|${variant}`;

function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const { item } = action;
      const key = itemKey(item.productId, item.variant);
      const existing = state.items.find((it) => it.key === key);
      const items = existing
        ? state.items.map((it) => (it.key === key ? { ...it, qty: Math.min(MAX_QTY, it.qty + item.qty) } : it))
        : [...state.items, { ...item, key, qty: Math.min(MAX_QTY, item.qty) }];
      return { ...state, items };
    }
    case 'setQty': {
      const qty = Math.max(0, Math.min(MAX_QTY, action.qty));
      const items = qty === 0
        ? state.items.filter((it) => it.key !== action.key)
        : state.items.map((it) => (it.key === action.key ? { ...it, qty } : it));
      return { ...state, items };
    }
    case 'remove':
      return { ...state, items: state.items.filter((it) => it.key !== action.key) };
    case 'restore':
      return { ...state, items: action.items };
    case 'promo':
      return { ...state, promo: action.code };
    case 'clear':
      return initialCart;
    default:
      return state;
  }
}

/** Позиция корзины из товара справочника */
export function toCartItem(product, { variant = '', price = product.price, oldPrice = product.oldPrice, qty = 1, title = product.title } = {}) {
  return { productId: product.id, title, variant, price, oldPrice: oldPrice || null, unit: product.unit, qty, morning: Boolean(product.morning) };
}

export function CartProvider({ children }) {
  const [cart, dispatch] = usePersistentReducer('zc-cart', cartReducer, initialCart);
  const [isOpen, setOpen] = useState(false);
  const { notify } = useToast();

  const totals = useMemo(() => calcTotals(cart.items, cart.promo), [cart.items, cart.promo]);

  const add = useCallback((item, { silent = false } = {}) => {
    dispatch({ type: 'add', item });
    if (!silent) {
      notify({
        variant: 'cart',
        title: 'Добавлено в корзину',
        text: item.variant ? `${item.title} · ${item.variant}` : item.title,
        action: { label: 'Открыть корзину', onClick: () => setOpen(true) },
      });
    }
  }, [dispatch, notify]);

  const addProduct = useCallback((id, options) => {
    const product = getProduct(id);
    if (product) add(toCartItem(product, options));
  }, [add]);

  const remove = useCallback((key) => {
    const removed = cart.items.find((it) => it.key === key);
    dispatch({ type: 'remove', key });
    if (removed) {
      const snapshot = cart.items;
      notify({
        variant: 'info',
        title: 'Удалено из корзины',
        text: removed.title,
        action: { label: 'Вернуть', onClick: () => dispatch({ type: 'restore', items: snapshot }) },
      });
    }
  }, [cart.items, dispatch, notify]);

  const value = useMemo(() => ({
    items: cart.items,
    promo: cart.promo,
    totals,
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    add,
    addProduct,
    remove,
    setQty: (key, qty) => dispatch({ type: 'setQty', key, qty }),
    setPromo: (code) => dispatch({ type: 'promo', code }),
    clear: () => dispatch({ type: 'clear' }),
    qtyOf: (productId) => cart.items.filter((it) => it.productId === productId).reduce((s, it) => s + it.qty, 0),
  }), [cart, totals, isOpen, add, addProduct, remove, dispatch]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
