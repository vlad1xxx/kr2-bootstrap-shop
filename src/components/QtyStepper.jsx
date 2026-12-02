/* Поле количества с кнопками − и +. */
export default function QtyStepper({ value, onChange, min = 1, max = 20, label, size = 'sm' }) {
  return (
    <div className={`input-group input-group-${size} zc-stepper`} role="group" aria-label={label}>
      <button className="btn btn-outline-secondary" type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Меньше">
        <i className="bi bi-dash" aria-hidden="true" />
      </button>
      <input
        className="form-control text-center"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next)));
        }}
      />
      <button className="btn btn-outline-secondary" type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Больше">
        <i className="bi bi-plus" aria-hidden="true" />
      </button>
    </div>
  );
}
