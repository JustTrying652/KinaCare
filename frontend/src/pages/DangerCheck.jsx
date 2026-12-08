import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import Loader from "../components/Loader";

const LEVELS = {
  emergency: { title: "Get help now", className: "mc-result-emergency" },
  urgent: { title: "See a health worker today", className: "mc-result-urgent" },
  none: { title: "No danger signs selected", className: "mc-result-none" },
};

export default function DangerCheck() {
  const [signs, setSigns] = useState(null);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const resultRef = useRef(null);

  useEffect(() => {
    api.getDangerSigns().then(setSigns).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  const toggle = (code) => {
    setResult(null);
    setSelected((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setResult(await api.checkDangerSigns(selected));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!signs && !error) return <Loader label="Loading the checklist" />;

  const level = result ? LEVELS[result.level] : null;

  return (
    <div className="container mc-section">
      <div className="mc-wide mx-auto">
        <p className="mc-eyebrow">Safety check</p>
        <h1 className="mb-2">Are you feeling any of these?</h1>
        <p className="mc-lead">Tick anything you are feeling right now, then check.</p>

        <Alert>{error}</Alert>

        {signs && (
          <form onSubmit={submit}>
            <fieldset className="mc-check-list">
              <legend className="visually-hidden">Danger signs in pregnancy</legend>
              {signs.map((s) => (
                <label
                  key={s.code}
                  className={`mc-check${selected.includes(s.code) ? " is-on" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(s.code)}
                    onChange={() => toggle(s.code)}
                  />
                  <span>{s.label}</span>
                </label>
              ))}
            </fieldset>

            <button className="mc-btn mc-btn-primary" disabled={busy}>
              {busy ? "Checking…" : "Check"}
            </button>
          </form>
        )}

        {result && (
          <section
            ref={resultRef}
            tabIndex={-1}
            aria-live="polite"
            className={`mc-result ${level.className}`}
          >
            <h2>{level.title}</h2>
            {result.matched.length > 0 && (
              <ul>
                {result.matched.map((m) => (
                  <li key={m.code}>{m.label}</li>
                ))}
              </ul>
            )}
            <p className="mb-0">
              <strong>{result.advice}</strong>
            </p>

            {result.level === "urgent" && (
              <Link to="/appointments/new" className="mc-btn mc-btn-primary mt-3">
                Book a visit
              </Link>
            )}
            {result.level === "none" && (
              <Link to="/dashboard" className="mc-btn mc-btn-primary mt-3">
                Back to my journey
              </Link>
            )}

            <p className="mc-result-note">{result.disclaimer}</p>
          </section>
        )}
      </div>
    </div>
  );
}