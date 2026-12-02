import { useId, useMemo, useState } from 'react';
import QtyStepper from '../../components/QtyStepper.jsx';
import { toCartItem, useCart } from '../../context/CartContext.jsx';
import { useFavorites } from '../../context/FavoritesContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getProduct } from '../../data/products.js';
import { plural, rub } from '../../lib/format.js';

/* Конфигуратор вводного занятия: формат, время, участники и дополнительные опции.
   Цена, длительность, размер группы и состав пересчитываются сразу. */

const FORMATS = [
  { id: 'group', label: 'Мини-группа', price: 2400, old: 2800, duration: 90, group: 'до 4 человек', people: [1, 4],
    note: 'Самый популярный формат: знакомитесь с другими новичками.' },
  { id: 'private', label: 'Индивидуально', price: 3900, old: 4500, duration: 75, group: 'только вы и инструктор', people: [1, 1],
    note: 'Всё внимание инструктора — вам. Удобно, если стесняетесь.' },
  { id: 'family', label: 'Взрослый + ребёнок', price: 2100, old: 2500, duration: 90, group: 'семья до 4 человек', people: [2, 4],
    note: 'Для детей от 7 лет вместе с родителем. Цена — за каждого участника.' },
];

const TIMES = [
  { id: 'evening', label: 'Вечер и выходные', factor: 1 },
  { id: 'morning', label: 'Будни до 16:00', factor: 0.85, badge: '−15%' },
];

const EXTRAS = [
  { id: 'video', label: 'Видеоразбор движений', hint: 'запись и разбор техники после занятия', price: 500, perPerson: true },
  { id: 'photo', label: 'Фотографии с занятия', hint: '20+ кадров в течение дня', price: 900, perPerson: false },
];

const INCLUDED = ['Инструктаж по технике безопасности', 'Скальные туфли и страховочная система', 'Лазание на автостраховке и боулдеринг', 'Допуск к самостоятельному лазанию'];

export default function IntroConfigurator() {
  const product = getProduct('intro');
  const cart = useCart();
  const favorites = useFavorites();
  const { notify } = useToast();
  const uid = useId();

  const [formatId, setFormatId] = useState('group');
  const [timeId, setTimeId] = useState('evening');
  const [people, setPeople] = useState(1);
  const [extras, setExtras] = useState([]);
  const [withSub, setWithSub] = useState(false);

  const format = FORMATS.find((f) => f.id === formatId);
  const time = TIMES.find((t) => t.id === timeId);
  const [minPeople, maxPeople] = format.people;
  const qty = Math.min(maxPeople, Math.max(minPeople, people));

  const calc = useMemo(() => {
    const base = Math.round(format.price * time.factor);
    const extrasPerPerson = EXTRAS.filter((e) => extras.includes(e.id) && e.perPerson).reduce((s, e) => s + e.price, 0);
    const extrasFixed = EXTRAS.filter((e) => extras.includes(e.id) && !e.perPerson).reduce((s, e) => s + e.price, 0);
    const perPerson = base + extrasPerPerson;
    const sub = getProduct('sub-8');
    const subPrice = Math.round(sub.price * 0.85);
    const total = perPerson * qty + extrasFixed + (withSub ? subPrice : 0);
    const oldTotal = format.old * qty + extrasPerPerson * qty + extrasFixed + (withSub ? sub.price : 0);
    return { base, perPerson, extrasFixed, subPrice, total, saving: oldTotal - total };
  }, [format, time, extras, qty, withSub]);

  const variant = [
    format.label,
    time.id === 'morning' ? 'будни до 16:00' : 'вечер/выходные',
    ...EXTRAS.filter((e) => extras.includes(e.id) && e.perPerson).map((e) => e.label.toLowerCase()),
  ].join(' · ');

  const toggleExtra = (id) => setExtras((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const addToCart = () => {
    cart.add({
      ...toCartItem(product, {
        variant,
        price: calc.perPerson,
        oldPrice: format.old + (calc.perPerson - calc.base),
        qty,
        title: 'Вводное занятие «Первый зацеп»',
      }),
      morning: time.id === 'morning',
    }, { silent: true });
    EXTRAS.filter((e) => extras.includes(e.id) && !e.perPerson).forEach((e) => {
      cart.add({ productId: `intro-${e.id}`, title: e.label, variant: 'к вводному занятию', price: e.price, oldPrice: null, unit: 'заказ', qty: 1 }, { silent: true });
    });
    if (withSub) {
      const sub = getProduct('sub-8');
      cart.add(toCartItem(sub, { variant: 'со скидкой 15% после вводного', price: calc.subPrice, oldPrice: sub.price }), { silent: true });
    }
    notify({
      variant: 'cart',
      title: 'Вводное занятие в корзине',
      text: `${variant}, ${qty} ${plural(qty, ['участник', 'участника', 'участников'])} — ${rub(calc.total)}`,
      action: { label: 'Оформить заказ', onClick: () => { window.location.href = 'order.html'; } },
    });
  };

  const fav = favorites.has('intro');

  return (
    <div className="zc-configurator">
      {/* Цена */}
      <div className="d-flex flex-wrap align-items-baseline gap-3 mb-1" aria-live="polite">
        <span className="price fs-2 zc-price-anim" key={calc.total}>{rub(calc.total)}</span>
        {calc.saving > 0 && <span className="price-old">{rub(calc.total + calc.saving)}</span>}
        {calc.saving > 0 && <span className="badge text-bg-danger">выгода {rub(calc.saving)}</span>}
      </div>
      <p className="small text-body-secondary mb-4">
        {rub(calc.perPerson)} за участника × {qty}
        {calc.extrasFixed > 0 && ` + фото ${rub(calc.extrasFixed)}`}
        {withSub && ` + абонемент ${rub(calc.subPrice)}`}
      </p>

      {/* Формат */}
      <fieldset className="mb-3">
        <legend className="form-label fs-6">Формат занятия</legend>
        <div className="row g-2">
          {FORMATS.map((f) => (
            <div className="col-12 col-sm-4" key={f.id}>
              <input type="radio" className="btn-check" name={`${uid}-format`} id={`${uid}-${f.id}`} checked={formatId === f.id} onChange={() => { setFormatId(f.id); setPeople((p) => Math.min(f.people[1], Math.max(f.people[0], p))); }} />
              <label className="zc-option-label w-100 h-100" htmlFor={`${uid}-${f.id}`}>
                <span className="fw-bold d-block">{f.label}</span>
                <span className="small text-body-secondary">{rub(Math.round(f.price * time.factor))}{f.id !== 'private' ? ' / чел.' : ''}</span>
              </label>
            </div>
          ))}
        </div>
        <p className="small text-body-secondary mt-2 mb-0">{format.note}</p>
      </fieldset>

      {/* Время */}
      <fieldset className="mb-3">
        <legend className="form-label fs-6">Когда удобно</legend>
        <div className="d-flex flex-wrap gap-2">
          {TIMES.map((t) => (
            <span key={t.id}>
              <input type="radio" className="btn-check" name={`${uid}-time`} id={`${uid}-${t.id}`} checked={timeId === t.id} onChange={() => setTimeId(t.id)} />
              <label className="btn btn-sm btn-outline-dark" htmlFor={`${uid}-${t.id}`}>
                {t.label}{t.badge && <span className="badge text-bg-warning ms-2">{t.badge}</span>}
              </label>
            </span>
          ))}
        </div>
      </fieldset>

      {/* Участники */}
      <div className="mb-3">
        <span className="form-label d-block" id={`${uid}-people`}>Участников</span>
        {minPeople === maxPeople ? (
          <p className="mb-0 small text-body-secondary">Индивидуальное занятие — 1 участник.</p>
        ) : (
          <div style={{ maxWidth: 160 }}>
            <QtyStepper value={qty} onChange={setPeople} min={minPeople} max={maxPeople} label="Количество участников" />
          </div>
        )}
      </div>

      {/* Дополнительно */}
      <fieldset className="mb-4">
        <legend className="form-label fs-6">Дополнительно</legend>
        <div className="d-grid gap-2">
          {EXTRAS.map((e) => (
            <div className="form-check" key={e.id}>
              <input className="form-check-input" type="checkbox" id={`${uid}-${e.id}`} checked={extras.includes(e.id)} onChange={() => toggleExtra(e.id)} />
              <label className="form-check-label" htmlFor={`${uid}-${e.id}`}>
                {e.label} <strong>+{rub(e.price)}</strong>{e.perPerson ? ' / чел.' : ''}
                <span className="d-block small text-body-secondary">{e.hint}</span>
              </label>
            </div>
          ))}
          <div className="form-check">
            <input className="form-check-input" type="checkbox" id={`${uid}-sub`} checked={withSub} onChange={() => setWithSub((v) => !v)} />
            <label className="form-check-label" htmlFor={`${uid}-sub`}>
              Абонемент «8 посещений» со скидкой 15% <strong>{rub(calc.subPrice)}</strong> <span className="price-old small">{rub(getProduct('sub-8').price)}</span>
              <span className="d-block small text-body-secondary">чтобы продолжить тренировки после вводного</span>
            </label>
          </div>
        </div>
      </fieldset>

      {/* Характеристики, которые меняются от выбора */}
      <div className="row g-3 mb-4">
        <div className="col-6"><div className="border rounded-3 p-3 h-100"><i className="bi bi-clock text-orange fs-5" aria-hidden="true" /><div className="small text-body-secondary mt-1">Длительность</div><div className="fw-bold">{format.duration} минут</div></div></div>
        <div className="col-6"><div className="border rounded-3 p-3 h-100"><i className="bi bi-people text-orange fs-5" aria-hidden="true" /><div className="small text-body-secondary mt-1">Группа</div><div className="fw-bold">{format.group}</div></div></div>
      </div>

      <details className="mb-4 zc-included">
        <summary className="fw-bold">Что входит</summary>
        <ul className="list-check small mt-2 mb-0">
          {INCLUDED.map((x) => <li key={x}>{x}</li>)}
          {extras.map((id) => <li key={id}>{EXTRAS.find((e) => e.id === id).label}</li>)}
          {withSub && <li>Абонемент «8 посещений» на 60 дней</li>}
        </ul>
      </details>

      <div className="d-grid d-sm-flex gap-2 mb-4">
        <button type="button" className="btn btn-primary btn-lg" onClick={addToCart}>
          <i className="bi bi-bag-plus me-2" aria-hidden="true" />В корзину · {rub(calc.total)}
        </button>
        <button
          type="button"
          className={`btn btn-lg ${fav ? 'btn-outline-danger' : 'btn-outline-secondary'}`}
          onClick={() => favorites.toggle('intro')}
          aria-pressed={fav}
          aria-label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
          title={fav ? 'В избранном' : 'В избранное'}
        >
          <i className={`bi ${fav ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
        </button>
        <button className="btn btn-outline-secondary btn-lg" type="button" data-bs-toggle="modal" data-bs-target="#quickBookModal" data-service="intro">Перезвоните мне</button>
      </div>
    </div>
  );
}
