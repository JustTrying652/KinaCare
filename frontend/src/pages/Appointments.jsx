import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import AppointmentCard from "../components/AppointmentCard";
import Icon from "../components/Icon";
import Loader from "../components/Loader";
import { ACTIVE_STATUSES } from "../utils/constants";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function Group({ title, items, onChanged }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-4">
      <h2 className="h5 mb-3">{title}</h2>
      <div className="d-grid gap-3">
        {items.map((a) => (
          <AppointmentCard key={a.id} appointment={a} onChanged={onChanged} />
        ))}
      </div>
    </section>
  );
}

export default function Appointments() {
  const location = useLocation();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice ?? "");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      const data = await api.getAppointments("?page_size=100");
      setItems(data.results);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleChanged = (message) => {
    setNotice(message);
    load();
  };

  if (!items && !error) return <Loader label="Loading your appointments" />;

  const list = items ?? [];
  const isActive = (a) => ACTIVE_STATUSES.includes(a.status);
  const needsResponse = list.filter((a) => isActive(a) && a.proposal_status === "pending");
  const upcoming = list.filter((a) => isActive(a) && a.proposal_status !== "pending");
  const past = list
    .filter((a) => !isActive(a))
    .reverse()
    .filter((a) => filter === "all" || a.status === filter);

  return (
    <div className="container mc-section">
      <div className="mc-page-head">
        <p className="mc-eyebrow">Your visits</p>
        <h1>Appointments</h1>
      </div>

      <Alert>{error}</Alert>
      <Alert kind="success">{notice}</Alert>

      <div className="mc-appt-grid">
        <div>
          <Link to="/appointments/new" className="mc-btn mc-btn-primary mc-book-cta">
            <Icon name="calendar" /> Book a new visit
          </Link>

          <Group title="Needs your answer" items={needsResponse} onChanged={handleChanged} />
          <Group title="Upcoming appointments" items={upcoming} onChanged={handleChanged} />

          {needsResponse.length + upcoming.length === 0 && !error && (
            <div className="mc-card text-center mt-4">
              <h2 className="h5">No upcoming appointments</h2>
              <p className="mc-muted mb-0">
                Request your next antenatal visit and your clinic will confirm it.
              </p>
            </div>
          )}
        </div>

        <div>
          <h2 className="h5 mb-3">Past &amp; cancelled visits</h2>
          <div className="mc-filter-pills" role="group" aria-label="Filter past visits">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                className={filter === f.value ? "is-active" : ""}
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {past.length === 0 ? (
            <p className="mc-muted">Nothing here yet.</p>
          ) : (
            <div className="d-grid gap-3">
              {past.map((a) => (
                <AppointmentCard key={a.id} appointment={a} onChanged={handleChanged} />
              ))}
            </div>
          )}

          <div className="mc-note mt-4">
            <strong>Planning transport?</strong> Your <Link to="/fund">delivery fund</Link> can
            help cover it. In an emergency, call <a href="tel:999">999</a> or{" "}
            <a href="tel:112">112</a>.
          </div>
        </div>
      </div>
    </div>
  );
}