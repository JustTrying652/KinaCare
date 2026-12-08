import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import Field from "../components/Field";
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
      setError(
        err.status === 401 ? "That username or password is not right." : err.message
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mc-auth">
      <div className="mc-card mc-auth-card">
        <p className="mc-eyebrow">Welcome back</p>
        <h1 className="h2 mb-3">Log in</h1>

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
          <Field
            label="Password"
            name="password"
            type="password"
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
  );
}