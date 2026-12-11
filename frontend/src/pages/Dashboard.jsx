import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import Chip from "../components/Chip";
import DueDateForm from "../components/DueDateForm";
import Icon from "../components/Icon";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { formatDate, todayISO } from "../utils/format";

const TRIMESTERS = ["", "First", "Second", "Third"];

const STATUS = {
  attended: { label: "Attended", tone: "teal" },
  due_now: { label: "Due now", tone: "amber" },
  overdue: { label: "Overdue", tone: "amber" },
  upcoming: { label: "Upcoming", tone: "" },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, profile: null, contacts: [], error: "" });
  const [editing, setEditing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      let profile = null;
      try {
        profile = await api.getProfile();
      } catch (err) {
        if (err.status !== 404) throw err;
      }
      const contacts = profile ? await api.getContacts() : [];
      setState({ loading: false, profile, contacts, error: "" });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = () => {
    setEditing(false);
    load();
  };

  const markAttended = async (contact) => {
    setBusyId(contact.id);
    try {
      await api.markAttended(contact.id, todayISO());
      await load();
    } catch (err) {
      setState((s) => ({ ...s, error: err.message }));
    } finally {
      setBusyId(null);
    }
  };

  if (state.loading) return <Loader label="Loading your journey" />;

  const { profile, contacts, error } = state;
  const showForm = !profile || editing;
  const next = contacts.find((c) => c.status !== "attended");

  let weeks = 0, days = 0, progress = 0, dueText = "";
  if (profile) {
    weeks = profile.gestational_weeks;
    days = profile.gestational_extra_days;
    progress = Math.min(100, Math.round(((weeks * 7 + days) / 280) * 100));
    dueText =
      profile.days_to_due >= 0
        ? `${profile.days_to_due} days to go`
        : `${Math.abs(profile.days_to_due)} days past your due date`;
  }

  return (
    <div className="container mc-section">
      <Alert>{error}</Alert>

      {showForm ? (
        <section className="mc-card mc-auth-card">
          <p className="mc-eyebrow">{profile ? "Update" : "Let's begin"}</p>
          <h1 className="h2 mb-2">
            {profile ? "Update your dates" : `Welcome, ${user.first_name || user.username}`}
          </h1>
          <p className="mc-muted">
            {profile
              ? "Changing your due date moves the dates of visits you have not attended yet."
              : "Tell us your due date and we will build your schedule of antenatal visits."}
          </p>
          <DueDateForm
            profile={profile}
            onSaved={handleSaved}
            onCancel={profile ? () => setEditing(false) : undefined}
          />
        </section>
      ) : (
        <>
          <section className="mc-journey" aria-label="Pregnancy progress">
            <p className="mc-eyebrow">{TRIMESTERS[profile.trimester]} trimester · Pregnancy tracker</p>
            <div className="mc-journey-week">
              Week {weeks}
              <small>+ {days} days</small>
            </div>

            <div
              className="mc-progress"
              role="progressbar"
              aria-label="Pregnancy progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="mc-journey-meta">
              {weeks} weeks completed · Due {formatDate(profile.due_date)} · {dueText}
            </p>

            {next ? (
              <div className="mc-journey-next">
                <div>
                  <strong>Next: visit {next.number}</strong>
                  <div>Target: around {formatDate(next.target_date)}</div>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <Chip tone={STATUS[next.status]?.tone}>{STATUS[next.status]?.label}</Chip>
                  <Link to={`/appointments/new?contact=${next.id}`} className="mc-btn mc-btn-sm mc-btn-white">
                    <Icon name="plus" size={16} /> Book this visit
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mc-journey-next">
                <strong>You have completed all eight antenatal visits.</strong>
              </div>
            )}

            <div className="mc-journey-bottom d-flex gap-2 flex-wrap">
              <Link to="/appointments" className="mc-btn mc-btn-light mc-btn-sm">
                <Icon name="calendar" size={16} /> My appointments
              </Link>
              <Link to="/danger-check" className="mc-btn mc-btn-light mc-btn-sm">
                <Icon name="alert" size={16} /> Check danger signs
              </Link>
              <Link to="/fund" className="mc-btn mc-btn-light mc-btn-sm">
                <Icon name="gift" size={16} /> Delivery fund
              </Link>
              <button className="mc-btn mc-btn-light mc-btn-sm" onClick={() => setEditing(true)}>
                <Icon name="edit" size={16} /> Edit due date
              </button>
            </div>
          </section>

          <div className="mc-journey-grid">
            <section className="mc-card">
              <h2 className="h4">Your antenatal visits</h2>
              <p className="mc-muted">
                Kenya's Ministry of Health recommends eight antenatal contacts. These dates are
                guides worked out from your due date. Your clinic's advice always comes first.
              </p>

              <ol className="mc-timeline">
                {contacts.map((c) => {
                  const s = STATUS[c.status] ?? STATUS.upcoming;
                  return (
                    <li key={c.id} className={`mc-visit is-${c.status}`}>
                      <span className="mc-visit-num">{c.number}</span>
                      <div>
                        <h3>
                          Visit {c.number} · {c.number === 1 ? "by" : "around"} week {c.target_week}
                        </h3>
                        <p>
                          {c.attended_on
                            ? `Attended ${formatDate(c.attended_on)}`
                            : `Around ${formatDate(c.target_date)}`}
                        </p>
                      </div>
                      <div className="mc-visit-actions">
                        <Chip tone={c.status === "overdue" ? "red" : s.tone}>{s.label}</Chip>
                        {c.status !== "attended" && (
                          <>
                            <Link
                              to={`/appointments/new?contact=${c.id}`}
                              className="mc-btn mc-btn-ghost mc-btn-sm"
                            >
                              Book visit
                            </Link>
                            <button
                              className="mc-btn mc-btn-ghost mc-btn-sm"
                              disabled={busyId === c.id}
                              onClick={() => markAttended(c)}
                            >
                              {busyId === c.id ? "Saving…" : "I attended"}
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            <aside className="mc-tip">
              <h2>Plan ahead</h2>
              <p>
                Saving a little at a time makes delivery day less stressful. Set a goal and share
                the link with family and friends.
              </p>
              <Link to="/fund" className="mc-btn mc-btn-primary mc-btn-sm">
                Open my delivery fund
              </Link>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}