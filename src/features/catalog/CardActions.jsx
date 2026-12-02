import { useCart } from '../../context/CartContext.jsx';
import { useCompare } from '../../context/CompareContext.jsx';
import { useFavorites } from '../../context/FavoritesContext.jsx';
import { getProduct } from '../../data/products.js';

/* Кнопка «В корзину» в карточке каталога (заменяет ссылку «Купить онлайн»). */
export function CardAddButton({ id, featured }) {
  const cart = useCart();
  const product = getProduct(id);
  if (!product) return null;
  const inCart = cart.qtyOf(id);

  if (inCart) {
    return (
      <button type="button" className={`btn ${featured ? 'btn-light' : 'btn-success'}`} onClick={cart.open}>
        <i className="bi bi-bag-check me-1" aria-hidden="true" />В корзине · {inCart}
      </button>
    );
  }
  return (
    <button type="button" className={`btn ${featured ? 'btn-outline-light' : 'btn-outline-secondary'}`} onClick={() => cart.addProduct(id)}>
      <i className="bi bi-bag-plus me-1" aria-hidden="true" />В корзину
    </button>
  );
}

/* Избранное и сравнение — круглые кнопки в правом верхнем углу карточки. */
export function CardTools({ id }) {
  const favorites = useFavorites();
  const compare = useCompare();
  const product = getProduct(id);
  if (!product) return null;
  const fav = favorites.has(id);
  const cmp = compare.has(id);

  return (
    <div className="zc-card-tools">
      <button
        type="button"
        className={`zc-tool${fav ? ' is-active is-fav' : ''}`}
        onClick={() => favorites.toggle(id)}
        aria-pressed={fav}
        aria-label={fav ? `Убрать «${product.title}» из избранного` : `Добавить «${product.title}» в избранное`}
        title={fav ? 'В избранном' : 'В избранное'}
      >
        <i className={`bi ${fav ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`zc-tool${cmp ? ' is-active' : ''}`}
        onClick={() => compare.toggle(id)}
        aria-pressed={cmp}
        aria-label={cmp ? `Убрать «${product.title}» из сравнения` : `Добавить «${product.title}» к сравнению`}
        title={cmp ? 'В сравнении' : 'Сравнить'}
      >
        <i className="bi bi-bar-chart-line" aria-hidden="true" />
      </button>
    </div>
  );
}
