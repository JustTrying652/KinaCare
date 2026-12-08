import { useState } from "react";
import { api } from "../api/client";
import { ACTIVE_STATUSES, STATUS_TONE } from "../utils/constants";
import { addDaysISO, formatDate, formatTime } from "../utils/format";
import Alert from "./Alert";
import Chip from "./Chip";

export default function ProviderAppointmentCard({ appointment: a, showFacility, onChanged }) {
  const [mode, setMode] = useState(null); // null | "propose" | "cancel"
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isActive = ACTIVE_STATUSES.includes(a.status);
  const awaiting = isActive && a.proposal_status === "pending";
  const canConfirm =
    (a.status === "pending" || a.status === "reschedule_requested") && !awaiting;
  const canFinish = a.status === "confirmed" && !awaiting;

  const run = async (action, message) => {
    setBusy(true);
    setError("");
    try {
      await action();
      setMode(null);
      setDate("");
      setTime("");
      setReason("");
      onChanged(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = () =>
    run(
      () => api.setAppointmentStatus(a.id, "confirmed"),
      `Confirmed ${a.mother_name} for ${formatDate(a.appointment_date)}.`
    );

  const complete = () =>
    run(
      () => api.setAppointmentStatus(a.id, "completed"),
      a.anc_contact
        ? `Completed. ${a.mother_name}'s antenatal visit is now ticked off in her journey.`
        : `Marked ${a.mother_name}'s visit as completed.`
    );

  const noShow = () =>
    run(
      () => api.setAppointmentStatus(a.id, "no_show"),
      `Marked ${a.mother_name} as a no-show.`
    );

  const propose = (e) => {
    e.preventDefault();
    run(
      () => api.proposeAppointment(a.id, date, time || null),
      `Proposed ${formatDate(date)} to ${a.mother_name}. Waiting for her answer.`
    );
  };

  const cancel = () =>
    run(
      () => api.cancelAppointment(a.id, reason.trim()),
      `Cancelled ${a.mother_name}'s appointment.`
    );

  return (
    <article className="mc-card mc-appt h-100">
      <div className="mc-appt-head">
        <div className="mc-appt-person">
          <h3>{a.mother_name}</h3>
          <p className="mc-muted mb-0">
            {a.visit_type_label}
            {showFacility && ` · ${a.facility_name}`}
          </p>
          {a.mother_phone && (
            <a href={`tel:+${a.mother_phone}`} className="mc-phone">
              {a.mother_phone}
            </a>
          )}
        </div>
        <Chip tone={STATUS_TONE[a.status]}>{a.status_label}</Chip>
      </div>

      <p className="mc-appt-when">
        {formatDate(a.appointment_date)}
        {a.appointment_time ? ` at ${formatTime(a.appointment_time)}` : ""}
      </p>

      {a.anc_contact && <Chip tone="teal">Linked to her antenatal visit</Chip>}
      {a.notes && <p className="mc-muted mt-2 mb-0">“{a.notes}”</p>}

      <Alert>{error}</Alert>

      {awaiting && (
        <div className="mc-proposal">
          <strong>Waiting for her answer</strong>
          <p className="mb-0">
            You proposed {formatDate(a.proposed_date)}
            {a.proposed_time ? ` at ${formatTime(a.proposed_time)}` : ""}.
          </p>
        </div>
      )}

      {isActive && !mode && (
        <div className="mc-appt-actions">
          {canConfirm && (
            <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy} onClick={confirm}>
              Confirm
            </button>
          )}
          {canFinish && (
            <>
              <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy} onClick={complete}>
                Mark completed
              </button>
              <button className="mc-btn mc-btn-ghost mc-btn-sm" disabled={busy} onClick={noShow}>
                No-show
              </button>
            </>
          )}
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode("propose")}>
            {awaiting ? "Change proposal" : "Propose another date"}
          </button>
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode("cancel")}>
            Cancel
          </button>
        </div>
      )}

      {canFinish && a.anc_contact && !mode && (
        <p className="mc-hint mt-2 mb-0">Completing this visit ticks it off in her journey.</p>
      )}

      {mode === "propose" && (
        <form className="mc-inline-form" onSubmit={propose}>
          <div className="row g-2">
            <div className="col-7">
              <label htmlFor={`pd-${a.id}`} className="mc-label">
                New date
              </label>
              <input
                id={`pd-${a.id}`}
                type="date"
                className="mc-input"
                value={date}
                min={addDaysISO(1)}
                max={addDaysISO(120)}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div className="col-5">
              <label htmlFor={`pt-${a.id}`} className="mc-label">
                Time
              </label>
              <input
                id={`pt-${a.id}`}
                type="time"
                className="mc-input"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <p className="mc-hint">She can accept or decline. The date must be in the future.</p>
          <div className="d-flex gap-2">
            <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy || !date}>
              {busy ? "Sending…" : "Send proposal"}
            </button>
            <button type="button" className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode(null)}>
              Back
            </button>
          </div>
        </form>
      )}

      {mode === "cancel" && (
        <div className="mc-inline-form">
          <p className="mb-2">
            <strong>Cancel this appointment?</strong>
          </p>
          <label htmlFor={`cr-${a.id}`} className="mc-label">
            Reason (optional)
          </label>
          <input
            id={`cr-${a.id}`}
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