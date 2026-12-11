export default function PhoneField({ label = "Phone number", name = "phone_number", error, hint, ...inputProps }) {
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="mc-field">
      <label htmlFor={id} className="mc-label">
        {label}
      </label>
      <div className={`mc-phone-wrap${error ? " is-invalid" : ""}`}>
        <span className="mc-phone-prefix" aria-hidden="true">+254</span>
        <input
          id={id}
          name={name}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="712 345 678"
          maxLength={14}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
      </div>
      {hint && !error && <p className="mc-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="mc-field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}