import { useId, useState } from 'react';
import { useCart } from '../../context/CartContext.jsx';
import { PROMO_HINT } from '../../lib/pricing.js';

/* Поле промокода. Проверка — в calcTotals, здесь только ввод и сообщения. */
export default function PromoField({ compact = false }) {
  const { promo, setPromo, totals } = useCart();
  const [value, setValue] = useState(promo);
  const [touched, setTouched] = useState(false);
  const id = useId();

  const apply = () => {
    setTouched(true);
    setPromo(value.trim());
  };

  const reset = () => {
    setValue('');
    setPromo('');
    setTouched(false);
  };

  const invalid = Boolean(promo && totals.promoError);
  const valid = Boolean(totals.promo);

  return (
    // не <form>: поле промокода стоит и внутри формы оформления заказа
    <div>
      <label htmlFor={id} className={compact ? 'visually-hidden' : 'form-label'}>Промокод</label>
      <div className="input-group">
        <input
          id={id}
          className={`form-control text-uppercase${invalid ? ' is-invalid' : ''}${valid ? ' is-valid' : ''}`}
          placeholder={compact ? 'Промокод' : 'Например, ЗАЦЕП10'}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); apply(); } }}
          aria-describedby={`${id}-help`}
          autoComplete="off"
        />
        {valid
          ? <button className="btn btn-outline-secondary" type="button" onClick={reset}>Убрать</button>
          : <button className="btn btn-outline-dark" type="button" onClick={apply}>Применить</button>}
      </div>
      <div id={`${id}-help`} className={`form-text${invalid ? ' text-danger' : ''}${valid ? ' text-success' : ''}`} role={touched ? 'status' : undefined}>
        {valid && `Промокод ${totals.promo.code} применён: ${totals.promo.label}.`}
        {invalid && totals.promoError}
        {!valid && !invalid && PROMO_HINT}
      </div>
    </div>
  );
}
