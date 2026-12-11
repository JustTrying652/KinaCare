import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import Icon from "../components/Icon";
import Loader from "../components/Loader";
import { ACTIVE_STATUSES } from "../utils/constants";

const LEVELS = {
  emergency: { title: "Get help now", className: "mc-result-emergency" },
  urgent: { title: "See a health worker today", className: "mc-result-urgent" },
  none: { title: "No danger signs selected", className: "mc-result-none" },
};

export default function DangerCheck() {
  const [signs, setSigns] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const resultRef = useRef(null);

  useEffect(() => {
    api.getDangerSigns().then(setSigns).catch((err) => setError(err.message));
    // The mother's own clinic (from her appointments) for the contact card.
    api
      .getAppointments("?page_size=20")
      .then((data) => {
        const list = data.results;
        setClinic(list.find((a) => ACTIVE_STATUSES.includes(a.status)) ?? list[0] ?? null);
      })
      .catch(() => {});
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
      <span className="mc-safety-badge">
        <Icon name="alert" size={16} /> Safety check
      </span>
      <h1 className="mt-3 mb-2">Are you feeling any of these symptoms?</h1>
      <p className="mc-lead">
        Tick any signs you are feeling right now. This helps you decide whether you need care
        straight away.
      </p>

      <Alert>{error}</Alert>

      <div className="mc-danger-grid mt-4">
        <div>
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

              <button className="mc-btn mc-btn-primary mc-btn-block" disabled={busy}>
                {busy ? "Checking…" : "Check my symptoms"}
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

        <aside className="mc-emergency" aria-label="Emergency contact numbers">
          <h2>Emergency contact numbers</h2>
          <dl className="mb-0">
            <dt>Ambulance / emergency</dt>
            <dd>
              <a href="tel:999">999</a> / <a href="tel:112">112</a>
            </dd>

            {clinic?.facility_phone && (
              <>
                <dt>{clinic.facility_name}</dt>
                <dd>
                  <a href={`tel:${clinic.facility_phone.replace(/\s/g, "")}`}>
                    {clinic.facility_phone}
                  </a>
                </dd>
              </>
            )}
          </dl>
          <p className="mb-3">
            If you have bleeding, fits, a severe headache with blurred vision, trouble breathing,
            severe tummy pain or fluid leaking, <strong>do not wait</strong>. Go to the nearest
            hospital now.
          </p>
          <div className="mc-note">
            Always carry your Mother and Child Health booklet when you go to a health facility.
          </div>
        </aside>
      </div>
    </div>
  );
}