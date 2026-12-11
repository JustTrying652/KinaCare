import { useState } from "react";
import { api } from "../api/client";
import { ACTIVE_STATUSES, STATUS_TONE } from "../utils/constants";
import { addDaysISO, formatDate, formatTime } from "../utils/format";
import Alert from "./Alert";
import Chip from "./Chip";

function stageOf(weeks) {
  if (weeks == null) return "Pregnancy details not entered";
  const trimester = weeks < 13 ? "1st" : weeks < 28 ? "2nd" : "3rd";
  return `${trimester} trimester (week ${weeks})`;
}

export default function ProviderRow({ appointment: a, showFacility, onChanged }) {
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
    <>
      <tr>
        <td>
          <strong>{a.mother_name}</strong>
          {a.mother_phone && (
            <div>
              <a className="mc-phone" href={`tel:+${a.mother_phone}`}>
                +{a.mother_phone}
              </a>
            </div>
          )}
          {a.notes && <div className="mc-muted small fst-italic">“{a.notes}”</div>}
        </td>

        <td>
          <div>{stageOf(a.gestational_weeks)}</div>
          <div className="mc-muted small">
            {a.anc_visit_number ? `ANC visit ${a.anc_visit_number}` : a.visit_type_label}
            {showFacility ? ` · ${a.facility_name}` : ""}
          </div>
        </td>

        <td>
          <div>{formatDate(a.appointment_date)}</div>
          {a.appointment_time && (
            <div className="mc-muted small">{formatTime(a.appointment_time)}</div>
          )}
        </td>

        <td>
          <Chip tone={STATUS_TONE[a.status]}>{a.status_label}</Chip>
          {awaiting && (
            <div className="mc-muted small mt-1">
              Proposed {formatDate(a.proposed_date)}
              {a.proposed_time ? ` at ${formatTime(a.proposed_time)}` : ""}
            </div>
          )}
        </td>

        <td>
          {isActive && (
            <div className="mc-row-actions">
              {canConfirm && (
                <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy} onClick={confirm}>
                  Confirm
                </button>
              )}
              {canFinish && (
                <>
                  <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy} onClick={complete}>
                    Complete
                  </button>
                  <button className="mc-btn mc-btn-ghost mc-btn-sm" disabled={busy} onClick={noShow}>
                    No-show
                  </button>
                </>
              )}
              <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode("propose")}>
                {awaiting ? "Change date" : "Suggest new time"}
              </button>
              <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setMode("cancel")}>
                Cancel
              </button>
            </div>
          )}
        </td>
      </tr>

      {(mode || error) && (
        <tr className="mc-row-detail">
          <td colSpan={5}>
            <Alert>{error}</Alert>

            {mode === "propose" && (
              <form className="mc-inline-form" onSubmit={propose}>
                <div className="row g-2 align-items-end">
                  <div className="col-sm-4">
                    <label htmlFor={`pd-${a.id}`} className="mc-label">New date</label>
                    <input id={`pd-${a.id}`} type="date" className="mc-input" value={date}
                      min={addDaysISO(1)} max={addDaysISO(120)}
                      onChange={(e) => setDate(e.target.value)} required />
                  </div>
                  <div className="col-sm-3">
                    <label htmlFor={`pt-${a.id}`} className="mc-label">Time</label>
                    <input id={`pt-${a.id}`} type="time" className="mc-input" value={time}
                      onChange={(e) => setTime(e.target.value)} />
                  </div>
                  <div className="col-sm-5 d-flex gap-2">
                    <button className="mc-btn mc-btn-primary mc-btn-sm" disabled={busy || !date}>
                      {busy ? "Sending…" : "Send proposal"}
                    </button>
                    <button type="button" className="mc-btn mc-btn-ghost mc-btn-sm"
                      onClick={() => setMode(null)}>
                      Back
                    </button>
                  </div>
                </div>
                <p className="mc-hint mb-0">She can accept or decline. The date must be in the future.</p>
              </form>
            )}

            {mode === "cancel" && (
              <div className="mc-inline-form">
                <label htmlFor={`cr-${a.id}`} className="mc-label">
                  Cancel this appointment? Reason (optional)
                </label>
                <input id={`cr-${a.id}`} className="mc-input" value={reason} maxLength={200}
                  onChange={(e) => setReason(e.target.value)} />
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
          </td>
        </tr>
      )}
    </>
  );
}