import { useCallback, useEffect, useState } from "react";
import { api, fieldErrors } from "../api/client";
import Alert from "../components/Alert";
import Chip from "../components/Chip";
import ContributeForm from "../components/ContributeForm";
import Field from "../components/Field";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatKES } from "../utils/format";

const TX_TONE = { success: "teal", pending: "amber", failed: "red", cancelled: "red", timeout: "red" };
const TX_LABEL = {
  success: "Received", pending: "Waiting", failed: "Failed",
  cancelled: "Cancelled", timeout: "Timed out",
};

function GoalForm({ fund, onSaved, onCancel }) {
  const [goal, setGoal] = useState(fund ? String(fund.goal_amount) : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onSaved(await api.saveFund(Number(goal), Boolean(fund)));
    } catch (err) {
      setError(fieldErrors(err).goal_amount || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Field label="Savings goal (KSh)" name="goal" type="number" inputMode="numeric"
        min="500" max="5000000" step="100" value={goal}
        onChange={(e) => setGoal(e.target.value)} error={error}
        hint="For example the cost of delivery, transport and baby essentials." required />
      <div className="d-flex gap-2">
        <button className="mc-btn mc-btn-primary" disabled={busy || !goal}>
          {busy ? "Saving…" : fund ? "Save goal" : "Create my fund"}
        </button>
        {onCancel && (
          <button type="button" className="mc-btn mc-btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function DeliveryFund() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, fund: null, transactions: [], error: "" });
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      let fund = null;
      try {
        fund = await api.getFund();
      } catch (err) {
        if (err.status !== 404) throw err;
      }
      const transactions = fund ? await api.getFundTransactions() : [];
      setState({ loading: false, fund, transactions, error: "" });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (state.loading) return <Loader label="Loading your fund" />;

  const { fund, transactions, error } = state;

  if (!fund || editing) {
    return (
      <div className="container mc-section">
        <Alert>{error}</Alert>
        <section className="mc-card mc-auth-card">
          <p className="mc-eyebrow">{fund ? "Update" : "Delivery fund"}</p>
          <h1 className="h2 mb-2">{fund ? "Change your goal" : "Save for your delivery"}</h1>
          <p className="mc-muted">
            Set a goal, then share a link. Family and friends can contribute by M-Pesa.
          </p>
          <GoalForm
            fund={fund}
            onSaved={() => {
              setEditing(false);
              load();
            }}
            onCancel={fund ? () => setEditing(false) : undefined}
          />
        </section>
      </div>
    );
  }

  const link = `${window.location.origin}/fund/${fund.token}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(
    `Please help me save for my delivery. You can contribute by M-Pesa here: ${link}`
  )}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="container mc-section">
      <Alert>{error}</Alert>

      <div className="row g-4">
        <div className="col-lg-7">
          <section className="mc-card">
            <p className="mc-eyebrow">Delivery fund</p>
            <div className="mc-fund-raised">{formatKES(fund.raised)}</div>
            <p className="mc-muted">
              raised of {formatKES(fund.goal_amount)} · {fund.supporters}{" "}
              {fund.supporters === 1 ? "contribution" : "contributions"}
            </p>
            <div
              className="mc-meter"
              role="progressbar"
              aria-label="Fund progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={fund.progress}
            >
              <span style={{ width: `${fund.progress}%` }} />
            </div>

            <h2 className="h6 mt-4">Share this link</h2>
            <div className="mc-share">
              <input className="mc-input" readOnly value={link} aria-label="Fund link"
                onFocus={(e) => e.target.select()} />
              <button className="mc-btn mc-btn-ghost" onClick={copy}>
                {copied ? "Copied" : "Copy"}
              </button>
              <a className="mc-btn mc-btn-primary" href={whatsapp} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </div>
            <button className="mc-btn mc-btn-ghost mc-btn-sm mt-3" onClick={() => setEditing(true)}>
              Change goal
            </button>
          </section>

          <section className="mc-card mt-4">
            <h2 className="h5">Contributions</h2>
            {transactions.length === 0 ? (
              <p className="mc-muted mb-0">Nothing yet. Share your link to get started.</p>
            ) : (
              <ul className="mc-tx-list">
                {transactions.map((t) => (
                  <li key={t.id}>
                    <div>
                      <strong>{t.contributor_name}</strong>
                      <div className="mc-muted small">
                        {formatDate(t.created_at.slice(0, 10))}
                        {t.mpesa_receipt ? ` · ${t.mpesa_receipt}` : ""}
                      </div>
                    </div>
                    <div className="text-end">
                      <div>{formatKES(t.amount)}</div>
                      <Chip tone={TX_TONE[t.status]}>{TX_LABEL[t.status]}</Chip>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="col-lg-5">
          <section className="mc-card">
            <h2 className="h5">Add to your own fund</h2>
            <ContributeForm token={fund.token} defaultName={user.first_name} onPaid={load} />
          </section>
        </div>
      </div>
    </div>
  );
}