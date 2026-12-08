import { useState } from "react";
import { api, fieldErrors } from "../api/client";
import { addDaysISO, todayISO } from "../utils/format";
import Alert from "./Alert";
import Field from "./Field";

export default function DueDateForm({ profile, onSaved, onCancel }) {
  const [mode, setMode] = useState("due"); // "due" | "lmp"
  const [value, setValue] = useState(profile?.due_date ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const switchMode = (next) => {
    setMode(next);
    setValue("");
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    const payload =
      mode === "due" ? { due_date: value } : { last_menstrual_period: value };
    if (profile && mode === "due") payload.last_menstrual_period = null;

    try {
      const saved = await api.saveProfile(payload, Boolean(profile));
      onSaved(saved);
    } catch (err) {
      const fe = fieldErrors(err);
      setError(fe.due_date || fe.last_menstrual_period || fe.non_field_errors || err.message);
    } finally {
      setBusy(false);
    }
  };

  const isDue = mode === "due";

  return (
    <form onSubmit={submit} noValidate>
      <div className="mc-segment" role="group" aria-label="How do you want to enter your dates?">
        <button
          type="button"
          className={isDue ? "is-active" : ""}
          onClick={() => switchMode("due")}
        >
          I know my due date
        </button>
        <button
          type="button"
          className={!isDue ? "is-active" : ""}
          onClick={() => switchMode("lmp")}
        >
          I know my last period
        </button>
      </div>

      <Alert>{error}</Alert>

      <Field
        label={isDue ? "Expected due date" : "First day of your last period"}
        name="date"
        type="date"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        min={isDue ? addDaysISO(-14) : addDaysISO(-280)}
        max={isDue ? addDaysISO(280) : todayISO()}
        hint={
          isDue
            ? "From your clinic or your Mother and Child Health booklet."
            : "We will work out your due date from this."
        }
        required
      />

      <div className="d-flex gap-2">
        <button className="mc-btn mc-btn-primary" disabled={busy || !value}>
          {busy ? "Saving…" : profile ? "Save changes" : "Start my journey"}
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