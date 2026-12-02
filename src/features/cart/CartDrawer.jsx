import { Drawer } from '../../components/Dialog.jsx';
import QtyStepper from '../../components/QtyStepper.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { RENTALS } from '../../data/products.js';
import { plural, rub } from '../../lib/format.js';
import PromoField from './PromoField.jsx';

export function CartLine({ item, onQty, onRemove }) {
  return (
    <li className="zc-cart-line">
      <div className="flex-grow-1" style={{ minWidth: 0 }}>
        <p className="fw-bold mb-0">{item.title}</p>
        {item.variant && <p className="small text-body-secondary mb-0">{item.variant}</p>}
        <p className="small text-body-secondary mb-2">
          {rub(item.price, { free: true })}
          {item.unit && ` / ${item.unit}`}
          {item.oldPrice > item.price && <span className="price-old ms-2">{rub(item.oldPrice)}</span>}
        </p>
        <div className="d-flex align-items-center gap-2">
          <QtyStepper value={item.qty} onChange={onQty} label={`Количество: ${item.title}`} />
          <button type="button" className="btn btn-sm btn-link text-body-secondary px-1" onClick={onRemove} aria-label={`Удалить ${item.title}`}>
            <i className="bi bi-trash3" aria-hidden="true" />
          </button>
        </div>
      </div>
      <strong className="text-nowrap zc-cart-line-sum">{rub(item.price * item.qty, { free: true })}</strong>
    </li>
  );
}

export function CartSummary({ totals }) {
  return (
    <dl className="zc-summary mb-0">
      <div><dt>Товары ({totals.count})</dt><dd>{rub(totals.subtotal)}</dd></div>
      {totals.savings > 0 && <div className="text-success"><dt>Выгода по акциям</dt><dd>{rub(totals.savings)}</dd></div>}
      {totals.discount > 0 && <div className="text-success"><dt>Промокод {totals.promo.code}</dt><dd>−{rub(totals.discount)}</dd></div>}
      <div className="zc-summary-total"><dt>Итого</dt><dd>{rub(totals.total)}</dd></div>
    </dl>
  );
}

export default function CartDrawer() {
  const cart = useCart();
  const { items, totals } = cart;
  const rentalsToOffer = RENTALS.filter((r) => !items.some((it) => it.productId === r.id));
  const onOrderPage = /order\.html$/.test(window.location.pathname);

  const footer = items.length > 0 && (
    <>
      <CartSummary totals={totals} />
      <div className="d-grid gap-2 mt-3">
        {onOrderPage
          ? <button type="button" className="btn btn-primary btn-lg" onClick={cart.close}>Продолжить оформление</button>
          : <a className="btn btn-primary btn-lg" href="order.html">Оформить заказ · {rub(totals.total)}</a>}
        <button type="button" className="btn btn-link btn-sm text-body-secondary" onClick={cart.clear}>Очистить корзину</button>
      </div>
    </>
  );

  return (
    <Drawer
      open={cart.isOpen}
      onClose={cart.close}
      title={items.length ? `Корзина · ${totals.count} ${plural(totals.count, ['товар', 'товара', 'товаров'])}` : 'Корзина'}
      footer={footer}
    >
      {items.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-bag display-4 text-body-tertiary" aria-hidden="true" />
          <p className="fw-bold mt-3 mb-1">В корзине пока пусто</p>
          <p className="text-body-secondary small">Выберите абонемент, тренировку или разовое посещение.</p>
          <a className="btn btn-primary" href="catalog.html">Перейти в каталог</a>
        </div>
      ) : (
        <>
          <ul className="list-unstyled zc-cart-list mb-4">
            {items.map((item) => (
              <CartLine
                key={item.key}
                item={item}
                onQty={(qty) => cart.setQty(item.key, qty)}
                onRemove={() => cart.remove(item.key)}
              />
            ))}
          </ul>

          {rentalsToOffer.length > 0 && (
            <div className="mb-4">
              <h3 className="h6 mb-2">Добавить прокат</h3>
              <div className="d-flex flex-wrap gap-2">
                {rentalsToOffer.map((r) => (
                  <button key={r.id} type="button" className="btn btn-sm btn-outline-dark" onClick={() => cart.addProduct(r.id)}>
                    <i className={`bi ${r.icon} me-1`} aria-hidden="true" />{r.short} · {rub(r.price)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <PromoField />
        </>
      )}
    </Drawer>
  );
}
