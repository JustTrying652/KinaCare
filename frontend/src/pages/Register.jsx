import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fieldErrors } from "../api/client";
import Alert from "../components/Alert";
import Field from "../components/Field";
import Icon from "../components/Icon";
import PasswordField from "../components/PasswordField";
import PhoneField from "../components/PhoneField";
import { useAuth } from "../context/AuthContext";

const EMPTY = {
  first_name: "",
  last_name: "",
  username: "",
  email: "",
  phone_number: "",
  password: "",
};

const REASONS = [
  {
    title: "Personalised 8-visit schedule",
    text: "Stay on track with the recommended antenatal contacts.",
  },
  {
    title: "M-Pesa Delivery Fund",
    text: "Save for delivery and receive contributions from family and friends.",
  },
  {
    title: "Danger-sign check",
    text: "Know when something cannot wait for your next visit.",
  },
];

// 0712 345 678, 712345678 and +254 712 345 678 all become 254712345678
function toApiPhone(input) {
  const digits = input.replace(/\D/g, "").replace(/^254/, "").replace(/^0/, "");
  return digits ? `254${digits}` : "";
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setGeneral("");
    try {
      await register({
        ...form,
        username: form.username.trim(),
        email: form.email.trim(),
        phone_number: toApiPhone(form.phone_number),
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      const hasFieldErrors = Object.keys(fe).some((k) => k in form);
      setGeneral(hasFieldErrors ? "" : fe.non_field_errors || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mc-auth">
      <div className="mc-register">
        <div>
          <div className="mc-photo" aria-hidden="true" />
          <p className="mc-eyebrow mt-4 mb-0">Why join MamaCare?</p>
          <ul className="mc-checks">
            {REASONS.map((r) => (
              <li key={r.title}>
                <Icon name="check" size={22} />
                <div>
                  <strong>{r.title}</strong>
                  <span>{r.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mc-card mc-register-form">
          <p className="mc-eyebrow">Join MamaCare</p>
          <h1 className="mb-3">Create your account</h1>

          <Alert>{general}</Alert>

          <form onSubmit={submit} noValidate>
            <div className="row">
              <div className="col-sm-6">
                <Field label="First name" name="first_name" value={form.first_name}
                  onChange={update} error={errors.first_name} autoComplete="given-name" required />
              </div>
              <div className="col-sm-6">
                <Field label="Last name" name="last_name" value={form.last_name}
                  onChange={update} error={errors.last_name} autoComplete="family-name" />
              </div>
            </div>
            <Field label="Username" name="username" value={form.username}
              onChange={update} error={errors.username} autoComplete="username" required />
            <Field label="Email address" name="email" type="email" value={form.email}
              onChange={update} error={errors.email} autoComplete="email"
              placeholder="amina@example.com" required />
            <PhoneField
              value={form.phone_number}
              onChange={update}
              error={errors.phone_number && "Enter a valid Safaricom number, for example 712 345 678."}
              hint="Used by your clinic to reach you."
            />
            <PasswordField
              value={form.password}
              onChange={update}
              error={errors.password}
              showStrength
              hint="At least 8 characters."
              autoComplete="new-password"
              required
            />

            <button className="mc-btn mc-btn-primary mc-btn-block" disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="mc-muted mt-3 mb-0">
            Already registered? <Link to="/login">Log in</Link>
          </p>
          <p className="mc-hint mt-2 mb-0">
            This sign-up is for mothers. Healthcare providers are added by an administrator.
          </p>
        </div>
      </div>
    </div>
  );
}