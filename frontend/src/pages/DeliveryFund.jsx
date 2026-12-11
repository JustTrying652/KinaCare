import { useCallback, useEffect, useState } from "react";
import { api, fieldErrors } from "../api/client";
import Alert from "../components/Alert";
import ContributeForm from "../components/ContributeForm";
import Field from "../components/Field";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatKES } from "../utils/format";

const TX_LABEL = {
  success: "Received", pending: "Waiting", failed: "Failed",
  cancelled: "Cancelled", timeout: "Timed out",
};
const TX_CLASS = {
  success: "mc-status-success", pending: "mc-status-pending",
  failed: "mc-status-bad", cancelled: "mc-status-bad", timeout: "mc-status-bad",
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
      <div className="mc-page-head">
        <p className="mc-eyebrow">Savings &amp; community fund</p>
        <h1>My delivery fund</h1>
      </div>

      <Alert>{error}</Alert>

      <div className="mc-fund-grid">
        <div className="d-grid gap-4">
          <section className="mc-card">
            <div className="mc-fund-raised">{formatKES(fund.raised)} raised</div>
            <p className="mc-muted">
              of {formatKES(fund.goal_amount)} goal · {fund.progress}% complete ·{" "}
              {fund.supporters} {fund.supporters === 1 ? "contribution" : "contributions"}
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
            <button className="mc-btn mc-btn-ghost mc-btn-sm mt-3" onClick={() => setEditing(true)}>
              Change goal
            </button>
          </section>

          <section className="mc-card">
            <h2 className="h5">Share with family &amp; friends</h2>
            <div className="mc-share">
              <input className="mc-input" readOnly value={link} aria-label="Fund link"
                onFocus={(e) => e.target.select()} />
              <button className="mc-btn mc-btn-ghost" onClick={copy}>
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <a className="mc-btn mc-btn-whatsapp mc-btn-block mt-3" href={whatsapp}
              target="_blank" rel="noreferrer">
              Share on WhatsApp
            </a>
            <p className="mc-hint mt-3 mb-0">
              Invite family, friends or your chama to contribute by M-Pesa. Every small gift helps.
            </p>
          </section>
        </div>

        <section className="mc-card">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 mb-0">Add to your delivery fund</h2>
            <span className="mc-mpesa-tag">M-PESA</span>
          </div>
          <ContributeForm token={fund.token} defaultName={user.first_name} onPaid={load} />
        </section>
      </div>

      <section className="mc-card mt-4">
        <h2 className="h5">Recent contributions</h2>
        {transactions.length === 0 ? (
          <p className="mc-muted mb-0">Nothing yet. Share your link to get started.</p>
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Date</th>
                  <th scope="col" className="num">Amount</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td>{t.contributor_name}</td>
                    <td>{formatDate(t.created_at.slice(0, 10))}</td>
                    <td className="num">{formatKES(t.amount)}</td>
                    <td className={TX_CLASS[t.status]}>{TX_LABEL[t.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}