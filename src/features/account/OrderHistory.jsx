import { useMemo, useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { ORDER_STATUS, orderStatus, useOrders } from '../../context/OrdersContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, formatDateTime, plural, rub } from '../../lib/format.js';

/* История заказов: фильтр по статусу, подробности заказа, повтор и отмена. */

const FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'upcoming', label: 'Предстоящие' },
  { id: 'done', label: 'Завершённые' },
  { id: 'cancelled', label: 'Отменённые' },
];
const PAYMENT_LABEL = { onsite: 'на ресепшене', card: 'картой онлайн', sbp: 'через СБП' };

function OrderCard({ order }) {
  const [open, setOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cart = useCart();
  const orders = useOrders();
  const { notify } = useToast();
  const status = orderStatus(order);
  const meta = ORDER_STATUS[status];
  const count = order.items.reduce((s, it) => s + it.qty, 0);
  const visitDate = new Date(`${order.visit.date}T00:00`);
  const detailsId = `order-${order.id}`;

  const repeat = () => {
    order.items.forEach(({ key, ...item }) => cart.add(item, { silent: true }));
    notify({ variant: 'cart', title: 'Заказ добавлен в корзину', text: `${count} ${plural(count, ['позиция', 'позиции', 'позиций'])} из заказа ${order.id}.`, action: { label: 'Оформить', onClick: () => { window.location.href = 'order.html'; } } });
  };

  const cancel = () => {
    orders.cancel(order.id);
    setConfirmCancel(false);
    notify({ variant: 'info', title: `Заказ ${order.id} отменён`, text: 'Если передумаете — повторите его в один клик.' });
  };

  return (
    <article className={`card border-0 shadow-sm zc-order${status === 'cancelled' ? ' is-cancelled' : ''}`}>
      <div className="card-body p-3 p-md-4">
        <div className="d-flex align-items-center gap-3">
          <div className="booking-date" aria-hidden="true">
            <strong>{visitDate.getDate()}</strong>
            <small>{visitDate.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</small>
          </div>
          <div className="flex-grow-1" style={{ minWidth: 0 }}>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <h3 className="h6 mb-0">Заказ {order.id}</h3>
              <span className={`badge rounded-pill ${meta.badge}`}><i className={`bi ${meta.icon} me-1`} aria-hidden="true" />{meta.label}</span>
            </div>
            <p className="small text-body-secondary mb-0 text-truncate">
              {formatDate(order.visit.date)}, {order.visit.time} · {count} {plural(count, ['позиция', 'позиции', 'позиций'])} · {order.items.map((it) => it.title).join(', ')}
            </p>
          </div>
          <strong className="text-nowrap d-none d-sm-block">{rub(order.total)}</strong>
        </div>

        <div className="d-flex flex-wrap gap-2 mt-3">
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={detailsId}>
            <i className={`bi ${open ? 'bi-chevron-up' : 'bi-chevron-down'} me-1`} aria-hidden="true" />{open ? 'Скрыть' : 'Подробнее'}
          </button>
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={repeat}>
            <i className="bi bi-arrow-repeat me-1" aria-hidden="true" />Повторить
          </button>
          {status === 'upcoming' && !confirmCancel && (
            <button type="button" className="btn btn-sm btn-link text-danger" onClick={() => setConfirmCancel(true)}>Отменить</button>
          )}
          {confirmCancel && (
            <span className="d-inline-flex align-items-center gap-2 small" role="group" aria-label="Подтверждение отмены">
              Точно отменить?
              <button type="button" className="btn btn-sm btn-danger" onClick={cancel}>Да, отменить</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setConfirmCancel(false)}>Нет</button>
            </span>
          )}
          <strong className="ms-auto d-sm-none align-self-center">{rub(order.total)}</strong>
        </div>

        {open && (
          <div id={detailsId} className="mt-3 pt-3 border-top zc-fade-in">
            <div className="table-responsive">
              <table className="table table-sm small align-middle mb-3">
                <caption className="visually-hidden">Состав заказа {order.id}</caption>
                <thead><tr><th scope="col">Услуга</th><th scope="col" className="text-end">Цена</th><th scope="col" className="text-end">Кол-во</th><th scope="col" className="text-end">Сумма</th></tr></thead>
                <tbody>
                  {order.items.map((it) => (
                    <tr key={it.key}>
                      <td>{it.title}{it.variant && <span className="d-block text-body-secondary">{it.variant}</span>}</td>
                      <td className="text-end text-nowrap">{rub(it.price, { free: true })}</td>
                      <td className="text-end">{it.qty}</td>
                      <td className="text-end text-nowrap">{rub(it.price * it.qty, { free: true })}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  {order.discount > 0 && <tr><td colSpan={3} className="text-end">Промокод {order.promo}</td><td className="text-end text-success text-nowrap">−{rub(order.discount)}</td></tr>}
                  <tr><th scope="row" colSpan={3} className="text-end">Итого</th><td className="text-end fw-bold text-nowrap">{rub(order.total)}</td></tr>
                </tfoot>
              </table>
            </div>
            <dl className="row small mb-0">
              <dt className="col-sm-4 text-body-secondary fw-normal">Оформлен</dt><dd className="col-sm-8">{formatDateTime(order.createdAt)}</dd>
              <dt className="col-sm-4 text-body-secondary fw-normal">Оплата</dt><dd className="col-sm-8">{PAYMENT_LABEL[order.payment]}</dd>
              <dt className="col-sm-4 text-body-secondary fw-normal">Контакты</dt><dd className="col-sm-8">{order.name}, {order.phone}</dd>
              {order.comment && <><dt className="col-sm-4 text-body-secondary fw-normal">Комментарий</dt><dd className="col-sm-8">{order.comment}</dd></>}
              {order.cancelledAt && <><dt className="col-sm-4 text-body-secondary fw-normal">Отменён</dt><dd className="col-sm-8">{formatDateTime(order.cancelledAt)}</dd></>}
            </dl>
          </div>
        )}
      </div>
    </article>
  );
}

export default function OrderHistory({ email }) {
  const { byEmail } = useOrders();
  const [filter, setFilter] = useState('all');
  const all = byEmail(email);
  const counts = useMemo(() => all.reduce((acc, o) => { const s = orderStatus(o); acc[s] = (acc[s] || 0) + 1; return acc; }, { all: all.length }), [all]);

  const list = all
    .filter((o) => filter === 'all' || orderStatus(o) === filter)
    .sort((a, b) => (filter === 'upcoming'
      ? `${a.visit.date}${a.visit.time}`.localeCompare(`${b.visit.date}${b.visit.time}`)
      : b.createdAt.localeCompare(a.createdAt)));

  if (!all.length) {
    return (
      <div className="card border-0 bg-chalk">
        <div className="card-body p-4 p-lg-5 text-center">
          <i className="bi bi-receipt display-5 text-body-tertiary" aria-hidden="true" />
          <h3 className="h5 mt-3">Заказов пока нет</h3>
          <p className="text-body-secondary">Оформите первый — он сразу появится здесь.</p>
          <a className="btn btn-primary" href="catalog.html">Выбрать услугу</a>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Фильтр заказов">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`btn btn-sm btn-outline-dark${filter === f.id ? ' active' : ''}`}
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label} <span className="opacity-75">{counts[f.id] || 0}</span>
          </button>
        ))}
      </div>
      <div className="d-grid gap-3">
        {list.map((o) => <OrderCard key={o.id} order={o} />)}
        {!list.length && <p className="text-body-secondary">В этой категории заказов нет.</p>}
      </div>
    </>
  );
}
