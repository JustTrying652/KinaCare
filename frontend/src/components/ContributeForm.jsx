import { useEffect, useRef, useState } from "react";
import { api, fieldErrors } from "../api/client";
import { formatKES } from "../utils/format";
import Alert from "./Alert";
import Field from "./Field";
import PhoneField from "./PhoneField";

const POLL_MS = 3000;
const GIVE_UP_MS = 120000;
const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export default function ContributeForm({ token, defaultName = "", onPaid }) {
  const [form, setForm] = useState({ name: defaultName, phone: "", amount: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("form"); // form | waiting | success | failed | slow
  const [outcome, setOutcome] = useState(null);
  const [checkoutId, setCheckoutId] = useState(null);

  const onPaidRef = useRef(onPaid);
  useEffect(() => {
    onPaidRef.current = onPaid;
  });

  // While waiting, ask the server for the result every few seconds.
  useEffect(() => {
    if (phase !== "waiting" || !checkoutId) return undefined;

    let cancelled = false;
    let timer;
    const startedAt = Date.now();

    const tick = async () => {
      try {
        const result = await api.contributionStatus(token, checkoutId);
        if (cancelled) return;
        if (result.status === "success") {
          setOutcome(result);
          setPhase("success");
          onPaidRef.current?.();
          return;
        }
        if (result.status !== "pending") {
          setOutcome(result);
          setPhase("failed");
          return;
        }
      } catch {
        /* a flaky connection should not end the wait */
      }
      if (cancelled) return;
      if (Date.now() - startedAt > GIVE_UP_MS) {
        setPhase("slow");
        return;
      }
      timer = setTimeout(tick, POLL_MS);
    };

    timer = setTimeout(tick, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phase, checkoutId, token]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => {
    setPhase("form");
    setOutcome(null);
    setCheckoutId(null);
    setForm((f) => ({ ...f, amount: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setError("");
    try {
      const res = await api.contribute(token, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        amount: Number(form.amount),
      });
      setCheckoutId(res.checkout_request_id);
      setPhase("waiting");
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      setError(["name", "phone", "amount"].some((k) => fe[k]) ? "" : err.message);
    } finally {
      setBusy(false);
    }
  };

  if (phase === "waiting") {
    return (
      <div className="mc-pay-state" role="status" aria-live="polite">
        <div className="mc-spinner mx-auto mb-3" />
        <h3>Check your phone</h3>
        <p className="mc-muted mb-0">
          Enter your M-Pesa PIN to send {formatKES(form.amount)}. This page updates by itself.
        </p>
      </div>
    );
  }

  if (phase === "success") {
    return (
      <div className="mc-pay-state" role="status">
        <h3>Thank you! {formatKES(outcome?.amount)} received</h3>
        {outcome?.mpesa_receipt && (
          <p className="mc-muted">M-Pesa receipt: {outcome.mpesa_receipt}</p>
        )}
        <button className="mc-btn mc-btn-ghost" onClick={reset}>
          Send another
        </button>
      </div>
    );
  }

  if (phase === "failed" || phase === "slow") {
    return (
      <div className="mc-pay-state" role="alert">
        <h3>{phase === "failed" ? "Payment not completed" : "Taking longer than usual"}</h3>
        <p className="mc-muted">
          {phase === "failed"
            ? outcome?.message
            : "If you entered your PIN, the payment will show up soon. You can close this page."}
        </p>
        <button className="mc-btn mc-btn-primary" onClick={reset}>
          {phase === "failed" ? "Try again" : "Start over"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <Alert>{error}</Alert>

      <Field label="Your name (optional)" name="name" value={form.name}
        onChange={update} error={errors.name} autoComplete="name" />
      <PhoneField label="M-Pesa phone number" name="phone" value={form.phone}
        onChange={update}
        error={errors.phone && "Enter a valid Safaricom number, for example 712 345 678."} />

      <div className="mc-quick" role="group" aria-label="Quick amounts">
        {QUICK_AMOUNTS.map((n) => (
          <button
            type="button"
            key={n}
            className={Number(form.amount) === n ? "is-active" : ""}
            onClick={() => setForm({ ...form, amount: String(n) })}
          >
            {formatKES(n)}
          </button>
        ))}
      </div>

      <Field label="Amount (KSh)" name="amount" type="number" inputMode="numeric"
        min="1" max="150000" value={form.amount} onChange={update}
        error={errors.amount} required />

      <button className="mc-btn mc-btn-mpesa mc-btn-block" disabled={busy || !form.phone || !form.amount}>
        {busy ? "Sending prompt…" : `Pay${form.amount ? ` ${formatKES(form.amount)}` : ""} with M-Pesa`}
      </button>
      <p className="mc-hint text-center mt-2 mb-0">
        You will get an M-Pesa prompt on your phone to enter your PIN.
      </p>
    </form>
  );
}