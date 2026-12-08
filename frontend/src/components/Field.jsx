export default function Field({ label, name, error, hint, ...inputProps }) {
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="mc-field">
      <label htmlFor={id} className="mc-label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        className={`mc-input${error ? " is-invalid" : ""}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...inputProps}
      />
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