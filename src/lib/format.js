const numberFormat = new Intl.NumberFormat('ru-RU');

/** 12400 → «12 400 ₽», 0 → «бесплатно» (если free = true) */
export const rub = (n, { free = false } = {}) =>
  free && Math.round(n) === 0 ? 'бесплатно' : `${numberFormat.format(Math.round(n))} ₽`;

export const num = (n) => numberFormat.format(Math.round(n));

/** plural(3, ['товар', 'товара', 'товаров']) → «товара» */
export function plural(n, forms) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

/** Дата в формате YYYY-MM-DD по местному времени */
export function isoDate(date = new Date()) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export const parseIso = (iso) => new Date(`${iso}T00:00`);

export const formatDate = (iso, options = { day: 'numeric', month: 'long', weekday: 'short' }) =>
  parseIso(iso).toLocaleDateString('ru-RU', options);

export const formatDateTime = (isoString) =>
  new Date(isoString).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** +7 (900) 123-45-67 */
export function formatPhone(value) {
  const d = String(value || '').replace(/\D/g, '').slice(-10);
  return d.length === 10 ? `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}` : value;
}

export const initials = (name) =>
  String(name || '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
