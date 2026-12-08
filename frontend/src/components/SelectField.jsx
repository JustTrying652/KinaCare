export default function SelectField({ label, name, error, hint, children, ...selectProps }) {
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="mc-field">
      <label htmlFor={id} className="mc-label">
        {label}
      </label>
      <select
        id={id}
        name={name}
        className={`mc-input${error ? " is-invalid" : ""}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...selectProps}
      >
        {children}
      </select>
      {hint && !error && (
        <p className="mc-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="mc-field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}