// Small reusable form controls with an inline error message.
export function Field({ label, error, children, htmlFor }) {
  const errorId = htmlFor ? `${htmlFor}-error` : undefined;
  return (
    <div>
      {label && <label className="label" htmlFor={htmlFor}>{label}</label>}
      {typeof children === 'function' ? children(errorId) : children}
      {error && <p id={errorId} className="mt-1 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}

export function Input({ label, error, id, name, ...props }) {
  const inputId = id || name;
  return (
    <Field label={label} error={error} htmlFor={inputId}>
      {(errorId) => <input id={inputId} name={name} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className={`input ${error ? 'border-red-500' : ''}`} {...props} />}
    </Field>
  );
}

export function Select({ label, error, id, name, options, placeholder, ...props }) {
  const inputId = id || name;
  return (
    <Field label={label} error={error} htmlFor={inputId}>
      {(errorId) => (
        <select id={inputId} name={name} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className={`input ${error ? 'border-red-500' : ''}`} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function TextArea({ label, error, id, name, ...props }) {
  const inputId = id || name;
  return (
    <Field label={label} error={error} htmlFor={inputId}>
      {(errorId) => <textarea id={inputId} name={name} rows={3} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className={`input ${error ? 'border-red-500' : ''}`} {...props} />}
    </Field>
  );
}
