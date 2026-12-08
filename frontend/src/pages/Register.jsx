import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fieldErrors } from "../api/client";
import Alert from "../components/Alert";
import Field from "../components/Field";
import { useAuth } from "../context/AuthContext";

const EMPTY = {
  first_name: "",
  last_name: "",
  username: "",
  email: "",
  phone_number: "",
  password: "",
};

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
      await register({ ...form, username: form.username.trim(), email: form.email.trim() });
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
      <div className="mc-card mc-auth-card">
        <p className="mc-eyebrow">Join MamaCare</p>
        <h1 className="h2 mb-3">Create your account</h1>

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
          <Field label="Email" name="email" type="email" value={form.email}
            onChange={update} error={errors.email} autoComplete="email" required />
          <Field label="Phone number" name="phone_number" type="tel" value={form.phone_number}
            onChange={update} error={errors.phone_number} autoComplete="tel"
            placeholder="254712345678"
            hint="Used by your clinic to reach you. Format: 254712345678." />
          <Field label="Password" name="password" type="password" value={form.password}
            onChange={update} error={errors.password} autoComplete="new-password"
            hint="At least 8 characters." required />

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
  );
}