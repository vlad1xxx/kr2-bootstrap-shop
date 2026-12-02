/* Промокоды и итоговые суммы. Одна функция считает и в корзине, и при оформлении. */

const PROMOS = {
  'ЗАЦЕП10': { type: 'percent', value: 10, label: 'скидка 10%' },
  ZACEP10: { type: 'percent', value: 10, label: 'скидка 10%' },
  'ДРУГ500': { type: 'fixed', value: 500, min: 3000, label: '500 ₽ при заказе от 3 000 ₽' },
};

export const PROMO_HINT = 'ЗАЦЕП10 — скидка 10%, ДРУГ500 — 500 ₽ при заказе от 3 000 ₽';

export const normalizePromo = (code) => String(code || '').trim().toUpperCase();

/** Проверка промокода: { ok, promo?, error? } */
export function checkPromo(code, subtotal) {
  const key = normalizePromo(code);
  if (!key) return { ok: false, error: 'Введите промокод.' };
  const promo = PROMOS[key];
  if (!promo) return { ok: false, error: 'Такого промокода нет.' };
  if (promo.min && subtotal < promo.min) {
    return { ok: false, error: `Промокод действует при заказе от ${promo.min.toLocaleString('ru-RU')} ₽.` };
  }
  return { ok: true, promo: { code: key, ...promo } };
}

/** Итоги корзины: количество, сумма, скидка, к оплате. */
export function calcTotals(items, promoCode) {
  const count = items.reduce((s, it) => s + it.qty, 0);
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const savings = items.reduce((s, it) => s + Math.max(0, (it.oldPrice || it.price) - it.price) * it.qty, 0);

  let discount = 0;
  let promo = null;
  let promoError = '';
  if (promoCode) {
    const result = checkPromo(promoCode, subtotal);
    if (result.ok) {
      promo = result.promo;
      discount = promo.type === 'percent' ? Math.round((subtotal * promo.value) / 100) : Math.min(promo.value, subtotal);
    } else {
      promoError = result.error;
    }
  }
  return { count, subtotal, discount, total: Math.max(0, subtotal - discount), savings, promo, promoError };
}
