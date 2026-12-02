import { useEffect, useRef, useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { plural } from '../../lib/format.js';

/* Кнопка корзины в шапке: счётчик «подпрыгивает», когда что-то добавили. */
export default function CartButton() {
  const { totals, open } = useCart();
  const [bump, setBump] = useState(false);
  const previous = useRef(totals.count);

  useEffect(() => {
    if (totals.count > previous.current) {
      setBump(true);
      const timer = setTimeout(() => setBump(false), 450);
      previous.current = totals.count;
      return () => clearTimeout(timer);
    }
    previous.current = totals.count;
    return undefined;
  }, [totals.count]);

  const label = totals.count
    ? `Корзина: ${totals.count} ${plural(totals.count, ['товар', 'товара', 'товаров'])}`
    : 'Корзина пуста';

  return (
    <button className="btn btn-icon position-relative" type="button" onClick={open} aria-label={label} title="Корзина">
      <i className="bi bi-bag" aria-hidden="true" />
      {totals.count > 0 && (
        <span className={`zc-cart-badge badge rounded-pill text-bg-primary${bump ? ' is-bumping' : ''}`} aria-hidden="true">
          {totals.count > 99 ? '99+' : totals.count}
        </span>
      )}
    </button>
  );
}
