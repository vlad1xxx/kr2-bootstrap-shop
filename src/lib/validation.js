/* Правила проверки полей. Каждая функция возвращает текст ошибки или пустую строку. */

export const required = (message) => (v) => (String(v ?? '').trim() ? '' : message);

export const name = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Укажите имя.';
  if (s.length < 2) return 'Имя слишком короткое.';
  if (!/^[a-zа-яё\s-]+$/i.test(s)) return 'Только буквы, пробел и дефис.';
  return '';
};

export const email = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Укажите e-mail.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? '' : 'Проверьте адрес: например, you@example.ru.';
};

export const phone = (v) => {
  const digits = String(v || '').replace(/\D/g, '');
  if (!digits) return 'Укажите телефон.';
  const local = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
  return local.length === 10 ? '' : 'Нужен номер из 10 цифр после +7.';
};

export const password = (v) => {
  const s = String(v || '');
  if (s.length < 6) return 'Минимум 6 символов.';
  if (!/[a-zа-яё]/i.test(s) || !/\d/.test(s)) return 'Нужны и буквы, и цифры.';
  return '';
};

/** Проверить объект значений по схеме { поле: правило } → { поле: ошибка } */
export function validate(values, schema) {
  const errors = {};
  Object.entries(schema).forEach(([field, rule]) => {
    const message = rule(values[field], values);
    if (message) errors[field] = message;
  });
  return errors;
}

/** Надёжность пароля 0…4 для индикатора */
export function passwordStrength(v) {
  const s = String(v || '');
  let score = 0;
  if (s.length >= 6) score += 1;
  if (s.length >= 10) score += 1;
  if (/\d/.test(s) && /[a-zа-яё]/i.test(s)) score += 1;
  if (/[A-ZА-ЯЁ]/.test(s) && /[^a-zа-яё0-9]/i.test(s)) score += 1;
  return score;
}

/** Переводит фокус на первое поле с ошибкой */
export function focusFirstError(form, errors) {
  const first = Object.keys(errors)[0];
  if (!first || !form) return;
  const el = form.querySelector(`[name="${first}"]`);
  if (el) el.focus();
}
