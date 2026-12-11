import { useState } from "react";
import Icon from "./Icon";

function strength(pw = "") {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw)) score += 1;
  if (pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

const WORDS = ["", "weak", "fair", "strong"];

export default function PasswordField({
  label = "Password",
  name = "password",
  error,
  hint,
  showStrength = false,
  value,
  onChange,
  ...rest
}) {
  const [visible, setVisible] = useState(false);
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const score = strength(value);

  return (
    <div className="mc-field">
      <div className="mc-label-row">
        <label htmlFor={id} className="mc-label">
          {label}
        </label>
        {showStrength && value && (
          <span className={`mc-strength s${score}`}>
            <i /><i /><i />
            <span className="visually-hidden">Password strength: {WORDS[score] || "too short"}</span>
          </span>
        )}
      </div>
      <div className="mc-input-wrap">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          className={`mc-input${error ? " is-invalid" : ""}`}
          value={value}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...rest}
        />
        <button
          type="button"
          className="mc-input-btn"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          <Icon name={visible ? "eyeOff" : "eye"} size={18} />
        </button>
      </div>
      {hint && !error && <p className="mc-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="mc-field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}