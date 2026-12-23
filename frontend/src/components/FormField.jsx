// Small reusable form controls with an inline error message.
export function Field({ label, error, children, htmlFor }) {
  return (
    <div>
      {label && <label className="label" htmlFor={htmlFor}>{label}</label>}
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Input({ label, error, id, name, ...props }) {
  const inputId = id || name;
  return (
    <Field label={label} error={error} htmlFor={inputId}>
      <input id={inputId} name={name} className={`input ${error ? 'border-red-400' : ''}`} {...props} />
    </Field>
  );
}

export function Select({ label, error, id, name, options, placeholder, ...props }) {
  const inputId = id || name;
  return (
    <Field label={label} error={error} htmlFor={inputId}>
      <select id={inputId} name={name} className={`input ${error ? 'border-red-400' : ''}`} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </Field>
  );
}

export function TextArea({ label, error, id, name, ...props }) {
  const inputId = id || name;
  return (
    <Field label={label} error={error} htmlFor={inputId}>
      <textarea id={inputId} name={name} rows={3} className={`input ${error ? 'border-red-400' : ''}`} {...props} />
    </Field>
  );
}
