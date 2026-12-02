import { useId } from 'react';

/* Поле формы Bootstrap с подписью, подсказкой и сообщением об ошибке. */
export default function Field({ label, error, hint, prefix, suffix, className = '', as = 'input', children, ...props }) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  const Tag = as;
  const control = (
    <Tag
      id={id}
      className={`${as === 'select' ? 'form-select' : 'form-control'}${error ? ' is-invalid' : ''}`}
      aria-invalid={Boolean(error)}
      aria-describedby={describedBy}
      {...props}
    >
      {children}
    </Tag>
  );

  return (
    <div className={className}>
      <label htmlFor={id} className="form-label">{label}</label>
      {prefix || suffix ? (
        <div className={`input-group${error ? ' has-validation' : ''}`}>
          {prefix && <span className="input-group-text">{prefix}</span>}
          {control}
          {suffix}
          {error && <div id={`${id}-error`} className="invalid-feedback">{error}</div>}
        </div>
      ) : (
        <>
          {control}
          {error && <div id={`${id}-error`} className="invalid-feedback">{error}</div>}
        </>
      )}
      {hint && <div id={`${id}-hint`} className="form-text">{hint}</div>}
    </div>
  );
}
