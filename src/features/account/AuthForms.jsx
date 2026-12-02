import { useRef, useState } from 'react';
import Field from '../../components/Field.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import * as rules from '../../lib/validation.js';

const STRENGTH = [
  { label: 'слишком простой', className: 'bg-danger' },
  { label: 'слабый', className: 'bg-danger' },
  { label: 'средний', className: 'bg-warning' },
  { label: 'хороший', className: 'bg-success' },
  { label: 'отличный', className: 'bg-success' },
];

function PasswordInput({ label, value, onChange, error, name, autoComplete, hint }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      label={label}
      name={name}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={onChange}
      error={error}
      hint={hint}
      suffix={(
        <button type="button" className="btn btn-outline-secondary" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'} aria-pressed={visible}>
          <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
        </button>
      )}
    />
  );
}

function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: '' } : e));
  };
  return { values, setValues, errors, setErrors, set };
}

export function LoginForm({ onSwitch }) {
  const { login } = useAuth();
  const { notify } = useToast();
  const formRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const { values, errors, setErrors, set } = useForm({ email: '', password: '' });

  const submit = async (event) => {
    event.preventDefault();
    const found = rules.validate(values, { email: rules.email, password: rules.required('Введите пароль.') });
    setErrors(found);
    if (Object.keys(found).length) { rules.focusFirstError(formRef.current, found); return; }
    setBusy(true);
    const result = await login(values);
    setBusy(false);
    if (!result.ok) {
      const next = { [result.field]: result.error };
      setErrors(next);
      rules.focusFirstError(formRef.current, next);
      return;
    }
    notify({ title: 'С возвращением!', text: `${result.user.name}, вы вошли в личный кабинет.` });
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="d-grid gap-3">
      <Field label="E-mail" name="email" type="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />
      <PasswordInput label="Пароль" name="password" autoComplete="current-password" value={values.password} onChange={set('password')} error={errors.password} />
      <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
        {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}Войти
      </button>
      <p className="small text-body-secondary text-center mb-0">
        Нет аккаунта? <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={onSwitch}>Зарегистрируйтесь</button>
      </p>
    </form>
  );
}

export function RegisterForm({ onSwitch }) {
  const { register } = useAuth();
  const { notify } = useToast();
  const formRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const { values, errors, setErrors, set } = useForm({ name: '', email: '', phone: '', password: '', confirm: '', agree: false });

  const strength = rules.passwordStrength(values.password);

  const submit = async (event) => {
    event.preventDefault();
    const found = rules.validate(values, {
      name: rules.name,
      email: rules.email,
      phone: rules.phone,
      password: rules.password,
      confirm: (v, all) => (!v ? 'Повторите пароль.' : v !== all.password ? 'Пароли не совпадают.' : ''),
      agree: (v) => (v ? '' : 'Нужно согласие на обработку данных.'),
    });
    setErrors(found);
    if (Object.keys(found).length) { rules.focusFirstError(formRef.current, found); return; }
    setBusy(true);
    const result = await register(values);
    setBusy(false);
    if (!result.ok) {
      const next = { [result.field]: result.error };
      setErrors(next);
      rules.focusFirstError(formRef.current, next);
      return;
    }
    notify({ title: 'Аккаунт создан', text: `${result.user.name}, добро пожаловать в «Зацеп»!` });
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="row g-3">
      <Field className="col-12" label="Имя и фамилия" name="name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />
      <Field className="col-12 col-md-6" label="E-mail" name="email" type="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} hint="По нему найдём ваши прошлые заказы" />
      <Field className="col-12 col-md-6" label="Телефон" name="phone" type="tel" prefix="+7" autoComplete="tel-national" placeholder="900 000-00-00" value={values.phone} onChange={set('phone')} error={errors.phone} />
      <div className="col-12 col-md-6">
        <PasswordInput label="Пароль" name="password" autoComplete="new-password" value={values.password} onChange={set('password')} error={errors.password} hint="От 6 символов, буквы и цифры" />
        {values.password && (
          <div className="mt-2" aria-live="polite">
            <div className="zc-strength" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <span key={i} className={i < strength ? STRENGTH[strength].className : ''} />)}
            </div>
            <small className="text-body-secondary">Надёжность: {STRENGTH[strength].label}</small>
          </div>
        )}
      </div>
      <div className="col-12 col-md-6">
        <PasswordInput label="Повторите пароль" name="confirm" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm} />
      </div>
      <div className="col-12">
        <div className="form-check">
          <input id="reg-agree" name="agree" type="checkbox" className={`form-check-input${errors.agree ? ' is-invalid' : ''}`} checked={values.agree} onChange={set('agree')} />
          <label htmlFor="reg-agree" className="form-check-label">Согласен(на) на обработку персональных данных</label>
          {errors.agree && <div className="invalid-feedback">{errors.agree}</div>}
        </div>
      </div>
      <div className="col-12 d-grid">
        <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
          {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}Создать аккаунт
        </button>
      </div>
      <p className="col-12 small text-body-secondary text-center mb-0">
        Уже зарегистрированы? <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={onSwitch}>Войдите</button>
      </p>
    </form>
  );
}

export function PasswordChangeForm() {
  const { changePassword } = useAuth();
  const { notify } = useToast();
  const formRef = useRef(null);
  const { values, setValues, errors, setErrors, set } = useForm({ old: '', password: '', confirm: '' });

  const submit = async (event) => {
    event.preventDefault();
    const found = rules.validate(values, {
      old: rules.required('Введите текущий пароль.'),
      password: rules.password,
      confirm: (v, all) => (v !== all.password ? 'Пароли не совпадают.' : ''),
    });
    setErrors(found);
    if (Object.keys(found).length) { rules.focusFirstError(formRef.current, found); return; }
    const result = await changePassword(values.old, values.password);
    if (!result.ok) { setErrors({ [result.field || 'old']: result.error }); return; }
    setValues({ old: '', password: '', confirm: '' });
    notify({ title: 'Пароль изменён', text: 'Используйте новый пароль при следующем входе.' });
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="row g-3">
      <div className="col-12 col-md-4"><PasswordInput label="Текущий пароль" name="old" autoComplete="current-password" value={values.old} onChange={set('old')} error={errors.old} /></div>
      <div className="col-12 col-md-4"><PasswordInput label="Новый пароль" name="password" autoComplete="new-password" value={values.password} onChange={set('password')} error={errors.password} /></div>
      <div className="col-12 col-md-4"><PasswordInput label="Ещё раз" name="confirm" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm} /></div>
      <div className="col-12"><button className="btn btn-outline-dark" type="submit">Сменить пароль</button></div>
    </form>
  );
}
