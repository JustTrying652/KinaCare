import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import Field from "../components/Field";
import PasswordField from "../components/PasswordField";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(form.username.trim(), form.password);
      const fallback = user.role === "mother" ? "/dashboard" : "/provider";
      navigate(location.state?.from?.pathname ?? fallback, { replace: true });
    } catch (err) {
      setError(err.status === 401 ? "That username or password is not right." : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mc-auth">
      <div className="mc-split">
        <div className="mc-split-photo">
          <div className="mc-photo-caption">
            <span className="mc-pill">8-visit antenatal schedule</span>
            <h2>Caring for you and your baby, every step of the journey.</h2>
            <p>Your personal guide to healthy antenatal visits.</p>
          </div>
        </div>

        <div className="mc-split-form">
          <p className="mc-eyebrow">Welcome back</p>
          <h1 className="mb-2">Log in</h1>
          <p className="mc-muted">Access your pregnancy journey and care timeline.</p>

          <Alert>{error}</Alert>

          <form onSubmit={submit}>
            <Field
              label="Username"
              name="username"
              value={form.username}
              onChange={update}
              autoComplete="username"
              required
            />
            <PasswordField
              value={form.password}
              onChange={update}
              autoComplete="current-password"
              required
            />
            <button className="mc-btn mc-btn-primary mc-btn-block" disabled={busy}>
              {busy ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="mc-muted mt-3 mb-0">
            New to MamaCare? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}