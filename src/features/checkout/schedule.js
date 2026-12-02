import { isoDate, parseIso } from '../../lib/format.js';

/* Расписание и загруженность зала. Сервера нет, поэтому загрузка «моделируется»:
   типичный профиль по часам (утром свободно, вечером пик) + детерминированный шум от даты,
   чтобы при перезагрузке страницы цифры не прыгали. */

export const CAPACITY = 40;

const PROFILE = { 7: 0.25, 8: 0.3, 9: 0.3, 10: 0.35, 11: 0.35, 12: 0.4, 13: 0.4, 14: 0.4, 15: 0.45, 16: 0.55, 17: 0.7, 18: 0.9, 19: 0.95, 20: 0.85, 21: 0.6 };

function noise(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000; // 0…1
}

export const isWeekend = (iso) => [0, 6].includes(parseIso(iso).getDay());

/** Ближайшие days дней начиная с сегодняшнего */
export function upcomingDays(days = 14) {
  const today = new Date();
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return isoDate(d);
  });
}

/** Слоты дня: будни 7:00–21:00, выходные 9:00–20:00 (последний слот за 2 часа до закрытия) */
export function slotsFor(iso, { morningOnly = false, now = new Date() } = {}) {
  const weekend = isWeekend(iso);
  const [from, to] = weekend ? [9, 20] : [7, 21];
  const today = isoDate(now);
  const slots = [];
  for (let hour = from; hour <= to; hour += 1) {
    const base = PROFILE[hour] ?? 0.5;
    const load = Math.min(1, base * (weekend ? 1.1 : 1) + (noise(`${iso}-${hour}`) - 0.5) * 0.3);
    const free = Math.max(0, Math.round(CAPACITY * (1 - load)));
    let disabledReason = '';
    if (iso === today && hour <= now.getHours()) disabledReason = 'время прошло';
    else if (morningOnly && (weekend || hour >= 16)) disabledReason = 'утренний тариф — будни до 16:00';
    else if (free === 0) disabledReason = 'мест нет';
    slots.push({ time: `${String(hour).padStart(2, '0')}:00`, hour, load, free, disabledReason });
  }
  return slots;
}

export function loadLevel(load) {
  if (load >= 0.8) return { id: 'high', label: 'много людей' };
  if (load >= 0.5) return { id: 'mid', label: 'средне' };
  return { id: 'low', label: 'свободно' };
}
