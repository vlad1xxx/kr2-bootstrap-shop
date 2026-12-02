import { useEffect, useRef, useState } from 'react';
import Field from '../../components/Field.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { toCartItem, useCart } from '../../context/CartContext.jsx';
import { useOrders } from '../../context/OrdersContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getProduct } from '../../data/products.js';
import { formatDate, formatPhone, plural, rub } from '../../lib/format.js';
import * as rules from '../../lib/validation.js';
import { CartLine, CartSummary } from '../cart/CartDrawer.jsx';
import PromoField from '../cart/PromoField.jsx';
import SlotPicker from './SlotPicker.jsx';

/* Оформление заказа: состав из корзины → дата и время по загруженности зала →
   контакты и оплата → заказ попадает в историю личного кабинета. */

const PAYMENTS = [
  { id: 'onsite', label: 'На ресепшене', hint: 'картой или наличными', icon: 'bi-shop' },
  { id: 'card', label: 'Картой онлайн', hint: 'ссылка придёт на почту', icon: 'bi-credit-card' },
  { id: 'sbp', label: 'СБП', hint: 'по QR-коду', icon: 'bi-qr-code' },
];

const QUICK_PICKS = ['intro', 'single', 'sub-8', 'sub-month'];

function StepTitle({ n, children }) {
  return <legend className="h6 font-display mb-3"><span className="badge rounded-pill text-bg-dark me-2">{n}</span>{children}</legend>;
}

function Success({ order }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  return (
    <div className="card border-0 shadow-sm rounded-4 zc-fade-in">
      <div className="card-body p-4 p-lg-5 text-center">
        <span className="zc-success-icon" aria-hidden="true"><i className="bi bi-check-lg" /></span>
        <h2 className="h3 mt-3" ref={ref} tabIndex={-1}>Заказ {order.id} оформлен!</h2>
        <p className="text-body-secondary mb-4">
          Ждём вас {formatDate(order.visit.date, { day: 'numeric', month: 'long', weekday: 'long' })} в {order.visit.time}.
          Подтверждение отправили на {order.email}.
        </p>
        <div className="mx-auto text-start mb-4" style={{ maxWidth: 420 }}>
          <ul className="list-unstyled small mb-3">
            {order.items.map((it) => (
              <li key={it.key} className="d-flex justify-content-between gap-3 py-1 border-bottom">
                <span>{it.title}{it.variant ? ` · ${it.variant}` : ''} × {it.qty}</span>
                <strong className="text-nowrap">{rub(it.price * it.qty, { free: true })}</strong>
              </li>
            ))}
          </ul>
          <div className="d-flex justify-content-between fw-bold fs-5"><span>Итого</span><span>{rub(order.total)}</span></div>
        </div>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <a className="btn btn-primary" href="account.html#orders">Мои заказы</a>
          <a className="btn btn-outline-dark" href="catalog.html">Вернуться в каталог</a>
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  const cart = useCart();
  const { user } = useAuth();
  const orders = useOrders();
  const { notify } = useToast();
  const formRef = useRef(null);
  const handledUrl = useRef(false);

  const [visit, setVisit] = useState({ date: '', time: '' });
  const [values, setValues] = useState(() => ({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    comment: '',
    payment: 'onsite',
    rules: false,
  }));
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);

  // order.html?service=sub-month — услуга из ссылки сразу попадает в корзину
  useEffect(() => {
    if (handledUrl.current) return;
    handledUrl.current = true;
    const url = new URL(window.location.href);
    const product = getProduct(url.searchParams.get('service'));
    if (product && !cart.qtyOf(product.id)) cart.add(toCartItem(product), { silent: true });
    if (url.searchParams.has('service')) {
      url.searchParams.delete('service');
      window.history.replaceState(null, '', url);
    }
  }, [cart]);

  // данные профиля подставляются, когда пользователь вошёл
  useEffect(() => {
    if (!user) return;
    setValues((v) => ({ ...v, name: v.name || user.name, phone: v.phone || user.phone, email: v.email || user.email }));
  }, [user]);

  const morningOnly = cart.items.some((it) => it.morning);
  // если в корзину добавили утренний тариф, выбранное вечернее время сбрасываем
  useEffect(() => {
    if (!morningOnly || !visit.time) return;
    const day = new Date(`${visit.date}T00:00`).getDay();
    if (day === 0 || day === 6 || Number(visit.time.slice(0, 2)) >= 16) setVisit({ date: '', time: '' });
  }, [morningOnly, visit]);

  const set = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };

  const schema = {
    visit: () => (!visit.date ? 'Выберите дату посещения.' : !visit.time ? 'Выберите время.' : ''),
    name: rules.name,
    phone: rules.phone,
    email: rules.email,
    rules: (v) => (v ? '' : 'Подтвердите, что прочитали правила.'),
  };

  const submit = (event) => {
    event.preventDefault();
    if (!cart.items.length) return;
    const found = Object.fromEntries(Object.entries(rules.validate(values, schema)).filter(([, msg]) => msg));
    setErrors(found);
    if (Object.keys(found).length) {
      if (found.visit) formRef.current?.querySelector('#checkout-when')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else rules.focusFirstError(formRef.current, found);
      notify({ variant: 'warning', title: 'Проверьте форму', text: `${Object.keys(found).length} ${plural(Object.keys(found).length, ['поле требует', 'поля требуют', 'полей требуют'])} внимания.` });
      return;
    }
    const order = orders.create({
      items: cart.items,
      visit,
      name: values.name.trim(),
      phone: formatPhone(values.phone),
      email: values.email,
      comment: values.comment.trim(),
      payment: values.payment,
      promo: cart.totals.promo?.code || '',
      subtotal: cart.totals.subtotal,
      discount: cart.totals.discount,
      total: cart.totals.total,
    });
    cart.clear();
    setSubmitted(order);
    notify({
      variant: 'success',
      title: `Заказ ${order.id} оформлен`,
      text: user ? 'Он уже в вашем личном кабинете.' : 'Зарегистрируйтесь с этим e-mail — и заказ появится в личном кабинете.',
    });
  };

  if (submitted) return <Success order={submitted} />;

  if (!cart.items.length) {
    return (
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-4 p-lg-5">
          <div className="text-center mb-4">
            <i className="bi bi-bag display-4 text-body-tertiary" aria-hidden="true" />
            <h2 className="h4 mt-3">Корзина пуста</h2>
            <p className="text-body-secondary mb-0">Выберите, что бронируем, — или загляните в <a href="catalog.html">каталог</a>.</p>
          </div>
          <div className="row g-3">
            {QUICK_PICKS.map((id) => {
              const p = getProduct(id);
              return (
                <div className="col-12 col-sm-6 col-lg-3" key={id}>
                  <button type="button" className="zc-option w-100 h-100" onClick={() => cart.addProduct(id)}>
                    <span className="d-block fw-bold">{p.short}</span>
                    <span className="d-block small text-body-secondary">{rub(p.price)} / {p.unit}</span>
                    <span className="d-block small text-orange fw-bold mt-2"><i className="bi bi-plus-lg me-1" aria-hidden="true" />Добавить</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="row g-4">
      <div className="col-12 col-lg-8">
        <div className="card shadow-sm border-0">
          <div className="card-header bg-ink text-white p-4 border-0">
            <h2 className="h4 mb-1">Оформление заказа</h2>
            <p className="mb-0 small text-white-50">Поля со звёздочкой обязательны</p>
          </div>
          <div className="card-body p-4">
            {!user && (
              <div className="alert alert-info d-flex gap-2 small" role="note">
                <i className="bi bi-person-circle flex-shrink-0" aria-hidden="true" />
                <div>Уже есть аккаунт? <a href="account.html" className="alert-link">Войдите</a> — контакты подставятся сами, а заказ сохранится в истории.</div>
              </div>
            )}

            <fieldset className="mb-4">
              <StepTitle n={1}>Состав заказа</StepTitle>
              <ul className="list-unstyled zc-cart-list mb-0">
                {cart.items.map((item) => (
                  <CartLine key={item.key} item={item} onQty={(q) => cart.setQty(item.key, q)} onRemove={() => cart.remove(item.key)} />
                ))}
              </ul>
              <a className="btn btn-sm btn-link px-0" href="catalog.html"><i className="bi bi-plus-lg me-1" aria-hidden="true" />Добавить ещё</a>
            </fieldset>

            <fieldset className="mb-4" id="checkout-when">
              <StepTitle n={2}>Когда придёте</StepTitle>
              <SlotPicker
                date={visit.date}
                time={visit.time}
                morningOnly={morningOnly}
                error={errors.visit}
                onChange={(next) => { setVisit(next); if (errors.visit) setErrors((e) => ({ ...e, visit: '' })); }}
              />
            </fieldset>

            <fieldset className="mb-4">
              <StepTitle n={3}>Контакты</StepTitle>
              <div className="row g-3">
                <Field className="col-12 col-md-6" label="Имя и фамилия *" name="name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />
                <Field className="col-12 col-md-6" label="E-mail *" name="email" type="email" autoComplete="email" placeholder="you@example.ru" value={values.email} onChange={set('email')} error={errors.email} hint="Пришлём подтверждение и привяжем заказ к кабинету" />
                <Field className="col-12 col-md-6" label="Телефон *" name="phone" type="tel" prefix="+7" autoComplete="tel-national" placeholder="900 000-00-00" value={values.phone} onChange={set('phone')} error={errors.phone} />
                <Field className="col-12" label="Комментарий" name="comment" as="textarea" rows={2} placeholder="Например: нужен размер туфель 38" value={values.comment} onChange={set('comment')} />
              </div>
            </fieldset>

            <fieldset className="mb-4">
              <StepTitle n={4}>Оплата</StepTitle>
              <div className="row g-2">
                {PAYMENTS.map((p) => (
                  <div className="col-12 col-md-4" key={p.id}>
                    <input type="radio" className="btn-check" name="payment" id={`pay-${p.id}`} value={p.id} checked={values.payment === p.id} onChange={set('payment')} />
                    <label className="zc-option-label w-100 h-100" htmlFor={`pay-${p.id}`}>
                      <i className={`bi ${p.icon} text-orange me-2`} aria-hidden="true" /><span className="fw-bold">{p.label}</span>
                      <span className="d-block small text-body-secondary">{p.hint}</span>
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="form-check mb-4">
              <input id="checkout-rules" name="rules" className={`form-check-input${errors.rules ? ' is-invalid' : ''}`} type="checkbox" checked={values.rules} onChange={set('rules')} aria-describedby={errors.rules ? 'checkout-rules-error' : undefined} />
              <label className="form-check-label" htmlFor="checkout-rules">
                Я ознакомлен(а) с <a href="#rulesModal" data-bs-toggle="modal" data-bs-target="#rulesModal">правилами посещения</a> и согласен(на) на обработку персональных данных *
              </label>
              {errors.rules && <div id="checkout-rules-error" className="invalid-feedback">{errors.rules}</div>}
            </div>

            <button className="btn btn-primary btn-lg d-lg-none w-100" type="submit">
              <i className="bi bi-check2-circle me-2" aria-hidden="true" />Оформить · {rub(cart.totals.total)}
            </button>
          </div>
        </div>
      </div>

      <div className="col-12 col-lg-4">
        <div className="summary-card d-grid gap-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h2 className="h5 mb-3">Ваш заказ</h2>
              <p className="small mb-3">
                <i className="bi bi-calendar2 me-2 text-orange" aria-hidden="true" />
                {visit.date ? `${formatDate(visit.date)}${visit.time ? `, ${visit.time}` : ' — выберите время'}` : 'Дата не выбрана'}
              </p>
              <CartSummary totals={cart.totals} />
              <div className="mt-3"><PromoField compact /></div>
              <button className="btn btn-primary btn-lg w-100 mt-3 d-none d-lg-block" type="submit">
                <i className="bi bi-check2-circle me-2" aria-hidden="true" />Оформить заказ
              </button>
              <p className="small text-body-secondary mb-0 mt-2">Оплатить можно на месте — бронь держим 15 минут после начала.</p>
            </div>
          </div>
          <div className="card border-0 bg-chalk">
            <div className="card-body p-4">
              <h2 className="h6 mb-3">Нужна помощь?</h2>
              <p className="small text-body-secondary">Позвоните — поможем выбрать услугу и удобное время.</p>
              <a className="btn btn-dark w-100" href="tel:+79642042976"><i className="bi bi-telephone me-2" aria-hidden="true" />+7 (964) 204-29-76</a>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
