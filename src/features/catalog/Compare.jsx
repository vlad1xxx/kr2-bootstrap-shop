import { useMemo, useState } from 'react';
import BarChart from '../../components/BarChart.jsx';
import { Modal } from '../../components/Dialog.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { COMPARE_LIMIT, useCompare } from '../../context/CompareContext.jsx';
import { costPerVisit, getProduct, isUnlimited, monthlyCost } from '../../data/products.js';
import { num, rub } from '../../lib/format.js';

/* Сравнение услуг: плавающая панель внизу экрана + окно с графиками и таблицей. */

const short = (v) => (v >= 10000 ? `${Math.round(v / 1000)} тыс.` : num(v));

const METRICS = [
  {
    id: 'visit',
    label: 'Цена визита',
    best: 'min',
    value: (p, n) => costPerVisit(p, n),
    format: (v, axis) => (axis ? short(v) : rub(v)),
    hint: (p, n) => (isUnlimited(p) ? `безлимит: ${rub(monthlyCost(p, n))} в месяц ÷ ${n} визитов` : `${rub(p.price)} ÷ ${p.visits} визитов`),
    caption: (n) => `Сколько стоит один визит, если ходить ${n} раз в месяц.`,
  },
  {
    id: 'month',
    label: 'Месяц лазания',
    best: 'min',
    value: (p, n) => monthlyCost(p, n),
    format: (v, axis) => (axis ? short(v) : rub(v)),
    hint: (p, n) => (isUnlimited(p) ? `${rub(p.price)} за ${p.days} дней` : `${n} визитов × ${rub(p.price / p.visits)}`),
    caption: (n) => `Во сколько обойдётся месяц при ${n} визитах.`,
  },
  {
    id: 'days',
    label: 'Срок действия',
    best: 'max',
    value: (p) => p.days,
    format: (v) => `${num(v)} дн.`,
    hint: (p) => `действует ${p.unit}`,
    caption: () => 'Сколько дней действует покупка.',
  },
  {
    id: 'price',
    label: 'Цена покупки',
    best: 'min',
    value: (p) => p.price,
    format: (v, axis) => (axis ? short(v) : rub(v)),
    hint: (p) => `${rub(p.price)} / ${p.unit}`,
    caption: () => 'Сколько нужно заплатить сразу.',
  },
];

const ROWS = [
  ['Цена', (p) => `${rub(p.price, { free: true })} / ${p.unit}`],
  ['Визитов / занятий', (p) => (isUnlimited(p) ? 'без ограничений' : p.visits)],
  ['Срок действия', (p) => `${p.days} дн.`],
  ['Время', (p) => (p.morning ? 'будни до 16:00' : 'любое')],
  ['Заморозка', (p) => (p.freeze ? `до ${p.freeze} дней` : '—')],
  ['Снаряжение', (p) => (p.gear ? 'включено' : 'прокат отдельно')],
  ['Особенности', (p) => (p.perks || []).join(', ')],
];

export function CompareModal() {
  const compare = useCompare();
  const cart = useCart();
  const [metricId, setMetricId] = useState('visit');
  const [visits, setVisits] = useState(8);
  const products = compare.ids.map(getProduct).filter(Boolean);
  const metric = METRICS.find((m) => m.id === metricId);

  const data = useMemo(() => products.map((p) => ({
    id: p.id,
    label: p.short,
    value: metric.value(p, visits),
    hint: metric.hint(p, visits),
  })), [products, metric, visits]);

  const usesVisits = metricId === 'visit' || metricId === 'month';

  return (
    <Modal
      open={compare.isOpen && products.length > 0}
      onClose={compare.close}
      title="Сравнение услуг"
      subtitle={`Выбрано ${products.length} из ${COMPARE_LIMIT}`}
      size="xl"
      footer={(
        <>
          <button type="button" className="btn btn-link text-body-secondary me-auto" onClick={compare.clear}>Очистить сравнение</button>
          <button type="button" className="btn btn-primary" onClick={compare.close}>Готово</button>
        </>
      )}
    >
      {products.length < 2 && (
        <div className="alert alert-info small">Добавьте ещё хотя бы одну услугу — кнопка <i className="bi bi-bar-chart-line" aria-hidden="true" /> в карточке каталога.</div>
      )}

      {/* Фильтры в одну строку над графиком */}
      <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
        <div className="d-flex flex-wrap gap-2" role="group" aria-label="Показатель для сравнения">
          {METRICS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`btn btn-sm btn-outline-dark${m.id === metricId ? ' active' : ''}`}
              aria-pressed={m.id === metricId}
              onClick={() => setMetricId(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        {usesVisits && (
          <div className="d-flex align-items-center gap-2 ms-lg-auto zc-range">
            <label htmlFor="compare-visits" className="small text-nowrap">Визитов в месяц: <strong>{visits}</strong></label>
            <input id="compare-visits" type="range" className="form-range" min={1} max={20} value={visits} onChange={(e) => setVisits(Number(e.target.value))} />
          </div>
        )}
      </div>

      <BarChart data={data} format={metric.format} best={metric.best} caption={metric.caption(visits)} />

      <div className="table-responsive mt-4">
        <table className="table align-middle small mb-0 zc-compare-table">
          <caption className="visually-hidden">Характеристики выбранных услуг</caption>
          <thead>
            <tr>
              <th scope="col" className="text-body-secondary fw-semibold">Параметр</th>
              {products.map((p) => (
                <th scope="col" key={p.id}>
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <span>{p.title}</span>
                    <button type="button" className="btn-close btn-sm flex-shrink-0" aria-label={`Убрать «${p.title}» из сравнения`} onClick={() => compare.remove(p.id)} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, get]) => (
              <tr key={label}>
                <th scope="row" className="text-body-secondary fw-semibold">{label}</th>
                {products.map((p) => <td key={p.id}>{get(p)}</td>)}
              </tr>
            ))}
            <tr>
              <th scope="row" className="text-body-secondary fw-semibold">Купить</th>
              {products.map((p) => (
                <td key={p.id}>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => cart.addProduct(p.id)}>
                    <i className="bi bi-bag-plus me-1" aria-hidden="true" />В корзину
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

export function CompareBar() {
  const compare = useCompare();
  const products = compare.ids.map(getProduct).filter(Boolean);

  return (
    <>
      <div className={`zc-compare-bar shadow-lg${products.length ? ' is-visible' : ''}`} aria-hidden={!products.length}>
        {products.length > 0 && (
          <div className="container d-flex flex-wrap align-items-center gap-2 py-2">
            <span className="fw-bold me-1"><i className="bi bi-bar-chart-line me-1" aria-hidden="true" />Сравнение</span>
            <ul className="list-unstyled d-flex flex-wrap gap-2 mb-0 flex-grow-1">
              {products.map((p) => (
                <li key={p.id} className="badge rounded-pill text-bg-light border d-inline-flex align-items-center gap-1 fw-semibold">
                  {p.short}
                  <button type="button" className="btn-close zc-chip-close" aria-label={`Убрать «${p.title}» из сравнения`} onClick={() => compare.remove(p.id)} />
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn-sm btn-link text-body-secondary" onClick={compare.clear}>Сбросить</button>
            <button type="button" className="btn btn-sm btn-primary" onClick={compare.open} disabled={products.length < 2}>
              {products.length < 2 ? 'Выберите ещё одну' : `Сравнить (${products.length})`}
            </button>
          </div>
        )}
      </div>
      <CompareModal />
    </>
  );
}
