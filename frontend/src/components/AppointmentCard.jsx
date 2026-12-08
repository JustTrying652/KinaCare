import { useState } from "react";
import { api } from "../api/client";
import { ACTIVE_STATUSES, STATUS_TONE } from "../utils/constants";
import { addDaysISO, formatDate, formatTime, todayISO } from "../utils/format";
import Alert from "./Alert";
import Chip from "./Chip";

export default function AppointmentCard({ appointment: a, onChanged }) {
  const [mode, setMode] = useState(null); // null | "reschedule" | "cancel"
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isActive = ACTIVE_STATUSES.includes(a.status);
  const canChange = isActive && a.appointment_date >= todayISO();
  const hasProposal = a.proposal_status === "pending" && isActive;

  const run = async (action, message) => {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      setMode(null);
      onChanged(typeof message === "function" ? message(result) : message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const accept = () =>
    run(
      () => api.acceptProposal(a.id),
      `Confirmed for ${formatDate(a.proposed_date)}. See you there.`
    );

  const decline = () =>
    run(
      () => api.rejectProposal(a.id),
      (result) =>
        result.suggested_dates?.length
          ? `Declined, and the request was cancelled. This clinic has space on ${result.suggested_dates
              .map(formatDate)
              .join(", ")}. You can book again.`
          : "Declined, and the request was cancelled. You can book again for another day."
    );

  const reschedule = (e) => {
    e.preventDefault();
    run(
      () => api.rescheduleAppointment(a.id, date),
      "Rescheduled. Your clinic will confirm the new date."
    );
  };

  const cancel = () =>
    run(() => api.cancelAppointment(a.id, reason.trim()), "Appointment cancelled.");

  return (
    <article className="mc-card mc-appt">
      <div className="mc-appt-head">
        <div>
          <h3>{a.facility_name}</h3>
          <p className="mc-muted mb-0">{a.visit_type_label}</p>
        </div>
        <Chip tone={STATUS_TONE[a.status]}>{a.status_label}</Chip>
      </div>

      <p className="mc-appt-when">
        {formatDate(a.appointment_date)}
        {a.appointment_time ? ` at ${formatTime(a.appointment_time)}` : ""}
      </p>
      {a.notes && <p className="mc-muted">{a.notes}</p>}

      <Alert>{error}</Alert>

      {hasProposal && (
        <div className="mc-proposal">
          <strong>The clinic suggests a new time</strong>
          <p className="mb-2">
            {formatDate(a.proposed_date)}
            {a.proposed_time ? ` at ${formatTime(a.proposed_time)}` : ""}
          </p>
          <div className="d-flex gap-2 flex-wrap">
            <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy} onClick={accept}>
              Accept
            </button>
            <button className="mc-btn mc-btn-ghost mc-btn-sm" disabled={busy} onClick={decline}>
              Decline
            </button>
          </div>
          <p className="mc-hint mb-0">
            Declining cancels this request. You can book again for another day.
          </p>
        </div>
      )}

      {canChange && !mode && (
        <div className="mc-appt-actions">
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode("reschedule")}>
            Reschedule
          </button>
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode("cancel")}>
            Cancel
          </button>
        </div>
      )}

      {mode === "reschedule" && (
        <form className="mc-inline-form" onSubmit={reschedule}>
          <label htmlFor={`resched-${a.id}`} className="mc-label">
            New date
          </label>
          <input
            id={`resched-${a.id}`}
            type="date"
            className="mc-input"
            value={date}
            min={todayISO()}
            max={addDaysISO(280)}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <p className="mc-hint">The clinic will need to confirm the new date.</p>
          <div className="d-flex gap-2">
            <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy || !date}>
              {busy ? "Saving…" : "Reschedule"}
            </button>
            <button type="button" className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode(null)}>
              Keep as is
            </button>
          </div>
        </form>
      )}

      {mode === "cancel" && (
        <div className="mc-inline-form">
          <p className="mb-2">
            <strong>Cancel this appointment?</strong>
          </p>
          <label htmlFor={`reason-${a.id}`} className="mc-label">
            Reason (optional)
          </label>
          <input
            id={`reason-${a.id}`}
            className="mc-input"
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="d-flex gap-2 mt-3">
            <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy} onClick={cancel}>
              {busy ? "Cancelling…" : "Yes, cancel it"}
            </button>
            <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode(null)}>
              No, keep it
            </button>
          </div>
        </div>
      )}
    </article>
  );
}