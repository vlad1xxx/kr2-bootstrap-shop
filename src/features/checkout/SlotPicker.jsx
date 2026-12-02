import { useId, useMemo } from 'react';
import { formatDate, parseIso } from '../../lib/format.js';
import { isWeekend, loadLevel, slotsFor, upcomingDays } from './schedule.js';

/* Выбор даты (ближайшие 2 недели) и времени с индикатором загруженности зала. */
export default function SlotPicker({ date, time, onChange, morningOnly, error }) {
  const uid = useId();
  const days = useMemo(() => upcomingDays(14), []);
  const slots = useMemo(() => (date ? slotsFor(date, { morningOnly }) : []), [date, morningOnly]);
  // день недоступен, если в нём не осталось ни одного свободного слота
  const closedDays = useMemo(
    () => new Set(days.filter((iso) => slotsFor(iso, { morningOnly }).every((s) => s.disabledReason))),
    [days, morningOnly],
  );
  const dayDisabled = (iso) => closedDays.has(iso);

  return (
    <div>
      <fieldset className="mb-3">
        <legend className="form-label fs-6">Дата *</legend>
        <div className="zc-days" role="radiogroup" aria-label="Дата посещения">
          {days.map((iso, i) => {
            const d = parseIso(iso);
            const disabled = dayDisabled(iso);
            return (
              <span key={iso}>
                <input
                  type="radio"
                  className="btn-check"
                  name={`${uid}-date`}
                  id={`${uid}-${iso}`}
                  checked={date === iso}
                  disabled={disabled}
                  onChange={() => onChange({ date: iso, time: '' })}
                />
                <label className={`zc-day${isWeekend(iso) ? ' is-weekend' : ''}`} htmlFor={`${uid}-${iso}`} title={disabled ? 'Нет свободного времени' : formatDate(iso)}>
                  <small>{i === 0 ? 'сегодня' : i === 1 ? 'завтра' : d.toLocaleDateString('ru-RU', { weekday: 'short' })}</small>
                  <strong>{d.getDate()}</strong>
                  <small>{d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</small>
                </label>
              </span>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="form-label fs-6">Время *</legend>
        {!date && <p className="small text-body-secondary mb-0">Сначала выберите дату — покажем свободное время и загруженность зала.</p>}
        {date && (
          <>
            <div className="zc-slots" role="radiogroup" aria-label="Время посещения">
              {slots.map((s) => {
                const level = loadLevel(s.load);
                const id = `${uid}-t${s.hour}`;
                return (
                  <span key={s.time}>
                    <input
                      type="radio"
                      className="btn-check"
                      name={`${uid}-time`}
                      id={id}
                      checked={time === s.time}
                      disabled={Boolean(s.disabledReason)}
                      onChange={() => onChange({ date, time: s.time })}
                    />
                    <label className={`zc-slot is-${level.id}`} htmlFor={id}>
                      <strong>{s.time}</strong>
                      <span className="zc-load" aria-hidden="true"><span style={{ width: `${Math.round(s.load * 100)}%` }} /></span>
                      <small>{s.disabledReason || `${level.label} · ${s.free} мест`}</small>
                    </label>
                  </span>
                );
              })}
            </div>
            <ul className="list-inline small text-body-secondary mt-2 mb-0 zc-legend">
              <li className="list-inline-item"><span className="zc-dot is-low" aria-hidden="true" />свободно</li>
              <li className="list-inline-item"><span className="zc-dot is-mid" aria-hidden="true" />средне</li>
              <li className="list-inline-item"><span className="zc-dot is-high" aria-hidden="true" />много людей</li>
            </ul>
          </>
        )}
        {morningOnly && <p className="small text-body-secondary mt-2 mb-0"><i className="bi bi-info-circle me-1" aria-hidden="true" />В заказе есть утренний тариф — доступны только будни до 16:00.</p>}
        {error && <div className="invalid-feedback d-block">{error}</div>}
      </fieldset>
    </div>
  );
}
