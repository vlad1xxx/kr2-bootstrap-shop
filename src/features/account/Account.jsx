import { useEffect, useRef, useState } from 'react';
import Field from '../../components/Field.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useFavorites } from '../../context/FavoritesContext.jsx';
import { orderStatus, useOrders } from '../../context/OrdersContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getProduct } from '../../data/products.js';
import { formatDate, formatPhone, initials, rub } from '../../lib/format.js';
import * as rules from '../../lib/validation.js';
import { LoginForm, PasswordChangeForm, RegisterForm } from './AuthForms.jsx';
import OrderHistory from './OrderHistory.jsx';

/* Личный кабинет: вход/регистрация, затем вкладки «Заказы», «Избранное», «Профиль».
   Вкладка хранится в адресе (account.html#favorites), чтобы на неё можно было сослаться. */

const TABS = [
  { id: 'orders', label: 'Мои заказы', icon: 'bi-receipt' },
  { id: 'favorites', label: 'Избранное', icon: 'bi-heart' },
  { id: 'profile', label: 'Профиль', icon: 'bi-gear' },
];
const LEVELS = ['новичок', 'любитель', 'продолжающий', 'опытный'];

function useHashTab(fallback) {
  const read = () => (TABS.some((t) => t.id === window.location.hash.slice(1)) ? window.location.hash.slice(1) : fallback);
  const [tab, setTab] = useState(read);
  useEffect(() => {
    const onHash = () => setTab(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });
  const change = (id) => {
    window.history.replaceState(null, '', `#${id}`);
    setTab(id);
  };
  return [tab, change];
}

function AuthScreen() {
  const [mode, setMode] = useState('login');
  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-10 col-lg-7 col-xl-6">
        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-4 p-lg-5">
            <div className="text-center mb-4">
              <span className="zc-avatar mx-auto mb-3" aria-hidden="true"><i className="bi bi-person" /></span>
              <h2 className="h4 mb-1">{mode === 'login' ? 'Вход в личный кабинет' : 'Регистрация'}</h2>
              <p className="text-body-secondary small mb-0">История заказов, избранное и быстрые повторные покупки</p>
            </div>
            <ul className="nav nav-pills nav-fill mb-4 zc-auth-switch">
              <li className="nav-item"><button type="button" className={`nav-link w-100${mode === 'login' ? ' active' : ''}`} aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Вход</button></li>
              <li className="nav-item"><button type="button" className={`nav-link w-100${mode === 'register' ? ' active' : ''}`} aria-pressed={mode === 'register'} onClick={() => setMode('register')}>Регистрация</button></li>
            </ul>
            <div key={mode} className="zc-fade-in">
              {mode === 'login'
                ? <LoginForm onSwitch={() => setMode('register')} />
                : <RegisterForm onSwitch={() => setMode('login')} />}
            </div>
            <p className="small text-body-secondary text-center mt-4 mb-0">
              <i className="bi bi-shield-lock me-1" aria-hidden="true" />Учебный проект: данные хранятся только в вашем браузере.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FavoritesTab() {
  const favorites = useFavorites();
  const cart = useCart();
  const products = favorites.ids.map(getProduct).filter(Boolean);

  if (!products.length) {
    return (
      <div className="card border-0 bg-chalk">
        <div className="card-body p-4 p-lg-5 text-center">
          <i className="bi bi-heart display-5 text-body-tertiary" aria-hidden="true" />
          <h3 className="h5 mt-3">В избранном пусто</h3>
          <p className="text-body-secondary">Нажмите <i className="bi bi-heart" aria-label="сердечко" /> на карточке в каталоге, чтобы сохранить услугу.</p>
          <a className="btn btn-primary" href="catalog.html">Перейти в каталог</a>
        </div>
      </div>
    );
  }

  return (
    <div className="row g-3">
      {products.map((p) => (
        <div className="col-12 col-md-6" key={p.id}>
          <article className="card h-100 border-0 shadow-sm">
            <div className="card-body p-4 d-flex flex-column">
              <div className="d-flex justify-content-between gap-2">
                <h3 className="h6 mb-1">{p.title}</h3>
                <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={() => favorites.toggle(p.id)} aria-label={`Убрать «${p.title}» из избранного`}>
                  <i className="bi bi-heart-fill" aria-hidden="true" />
                </button>
              </div>
              <p className="small text-body-secondary">{(p.perks || []).join(' · ')}</p>
              <div className="mt-auto d-flex align-items-center justify-content-between gap-2">
                <span className="price fs-5">{rub(p.price, { free: true })} <small>/ {p.unit}</small></span>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => cart.addProduct(p.id)}>
                  <i className="bi bi-bag-plus me-1" aria-hidden="true" />В корзину
                </button>
              </div>
            </div>
          </article>
        </div>
      ))}
    </div>
  );
}

function ProfileTab({ user }) {
  const { updateProfile, logout } = useAuth();
  const { notify } = useToast();
  const formRef = useRef(null);
  const [values, setValues] = useState({ name: user.name, phone: user.phone, level: user.level, news: user.news });
  const [errors, setErrors] = useState({});
  const theme = window.zcTheme?.get?.() || 'light';

  const set = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };

  const submit = (event) => {
    event.preventDefault();
    const found = rules.validate(values, { name: rules.name, phone: rules.phone });
    setErrors(found);
    if (Object.keys(found).length) { rules.focusFirstError(formRef.current, found); return; }
    updateProfile({ ...values, name: values.name.trim(), phone: values.phone.trim() });
    notify({ title: 'Профиль сохранён', text: 'Изменения применены.' });
  };

  return (
    <div className="d-grid gap-4">
      <form ref={formRef} onSubmit={submit} noValidate className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h3 className="h5 mb-3">Личные данные</h3>
          <div className="row g-3">
            <Field className="col-12 col-md-6" label="Имя и фамилия" name="name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />
            <Field className="col-12 col-md-6" label="Телефон" name="phone" type="tel" prefix="+7" autoComplete="tel-national" value={values.phone} onChange={set('phone')} error={errors.phone} />
            <Field className="col-12 col-md-6" label="E-mail" name="email" value={user.email} disabled hint="E-mail — логин, его изменить нельзя" />
            <Field className="col-12 col-md-6" label="Уровень" name="level" as="select" value={values.level} onChange={set('level')}>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </Field>
            <div className="col-12">
              <div className="form-check form-switch">
                <input id="profile-news" className="form-check-input" type="checkbox" role="switch" checked={values.news} onChange={set('news')} />
                <label className="form-check-label" htmlFor="profile-news">Присылать анонсы соревнований и новых трасс</label>
              </div>
            </div>
          </div>
          <button className="btn btn-primary mt-3" type="submit">Сохранить</button>
        </div>
      </form>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h3 className="h5 mb-3">Смена пароля</h3>
          <PasswordChangeForm />
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h3 className="h5 mb-3">Оформление</h3>
          <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Тема оформления">
            {/* обработку выбора берёт на себя js/theme.js — он слушает input[name="theme-choice"] */}
            <input type="radio" className="btn-check" name="theme-choice" id="theme-light" value="light" defaultChecked={theme === 'light'} />
            <label className="btn btn-sm btn-outline-dark" htmlFor="theme-light"><i className="bi bi-sun me-1" aria-hidden="true" />Светлая</label>
            <input type="radio" className="btn-check" name="theme-choice" id="theme-dark" value="dark" defaultChecked={theme === 'dark'} />
            <label className="btn btn-sm btn-outline-dark" htmlFor="theme-dark"><i className="bi bi-moon-stars me-1" aria-hidden="true" />Тёмная</label>
          </div>
        </div>
      </div>

      <div>
        <button type="button" className="btn btn-outline-danger" onClick={() => { logout(); notify({ variant: 'info', title: 'Вы вышли', text: 'Заказы и избранное сохранены — войдите снова, чтобы их увидеть.' }); }}>
          <i className="bi bi-box-arrow-right me-1" aria-hidden="true" />Выйти из аккаунта
        </button>
      </div>
    </div>
  );
}

function Dashboard({ user }) {
  const [tab, setTab] = useHashTab('orders');
  const { byEmail } = useOrders();
  const favorites = useFavorites();
  const myOrders = byEmail(user.email);
  const active = myOrders.filter((o) => !o.cancelled);
  const spent = active.reduce((s, o) => s + o.total, 0);
  const next = active
    .filter((o) => orderStatus(o) === 'upcoming')
    .sort((a, b) => `${a.visit.date}${a.visit.time}`.localeCompare(`${b.visit.date}${b.visit.time}`))[0];
  const headingRef = useRef(null);

  useEffect(() => { headingRef.current?.focus(); }, []);

  const badges = { orders: myOrders.length, favorites: favorites.ids.length };

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-4 col-xl-3">
        <div className="card border-0 shadow-sm mb-3">
          <div className="card-body p-4 text-center">
            <span className="zc-avatar mx-auto mb-3" aria-hidden="true">{initials(user.name)}</span>
            <h2 className="h5 mb-1" ref={headingRef} tabIndex={-1}>{user.name}</h2>
            <p className="small text-body-secondary mb-1">{formatPhone(user.phone)}</p>
            <span className="badge rounded-pill text-bg-light border">{user.level}</span>
          </div>
        </div>
        <div className="nav flex-lg-column nav-pills account-nav gap-1" role="tablist" aria-orientation="vertical">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-controls={`pane-${t.id}`}
              aria-selected={tab === t.id}
              className={`nav-link text-start d-flex align-items-center${tab === t.id ? ' active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <i className={`bi ${t.icon} me-2`} aria-hidden="true" />{t.label}
              {badges[t.id] > 0 && <span className="badge rounded-pill text-bg-secondary ms-auto">{badges[t.id]}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="col-12 col-lg-8 col-xl-9">
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-4"><div className="zc-stat"><small>Заказов</small><strong>{active.length}</strong></div></div>
          <div className="col-6 col-md-4"><div className="zc-stat"><small>Потрачено</small><strong>{rub(spent)}</strong></div></div>
          <div className="col-12 col-md-4"><div className="zc-stat"><small>Ближайший визит</small><strong>{next ? `${formatDate(next.visit.date, { day: 'numeric', month: 'short' })}, ${next.visit.time}` : '—'}</strong></div></div>
        </div>

        <div role="tabpanel" id={`pane-${tab}`} aria-labelledby={`tab-${tab}`} key={tab} className="zc-fade-in">
          <h2 className="h4 mb-3">{TABS.find((t) => t.id === tab).label}</h2>
          {tab === 'orders' && <OrderHistory email={user.email} />}
          {tab === 'favorites' && <FavoritesTab />}
          {tab === 'profile' && <ProfileTab user={user} />}
        </div>
      </div>
    </div>
  );
}

export default function Account() {
  const { user } = useAuth();
  return user ? <Dashboard key={user.email} user={user} /> : <AuthScreen />;
}
