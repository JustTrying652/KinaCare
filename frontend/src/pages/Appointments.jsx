import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../api/client";
import Alert from "../components/Alert";
import AppointmentCard from "../components/AppointmentCard";
import Loader from "../components/Loader";
import { ACTIVE_STATUSES } from "../utils/constants";

function Group({ title, items, onChanged }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-4">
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
  const past = list.filter((a) => !isActive(a)).reverse();

  return (
    <div className="container mc-section">
      <div className="mc-wide mx-auto">
        <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
          <div>
            <p className="mc-eyebrow">Your visits</p>
            <h1 className="mb-0">Appointments</h1>
          </div>
          <Link to="/appointments/new" className="mc-btn mc-btn-primary">
            Book a visit
          </Link>
        </div>

        <Alert>{error}</Alert>
        <Alert kind="success">{notice}</Alert>

        {list.length === 0 && !error ? (
          <div className="mc-card text-center">
            <h2 className="h4">No appointments yet</h2>
            <p className="mc-muted">Request your next antenatal visit and your clinic will confirm it.</p>
            <Link to="/appointments/new" className="mc-btn mc-btn-primary">
              Book a visit
            </Link>
          </div>
        ) : (
          <>
            <Group title="Needs your answer" items={needsResponse} onChanged={handleChanged} />
            <Group title="Upcoming" items={upcoming} onChanged={handleChanged} />
            <Group title="Past and cancelled" items={past} onChanged={handleChanged} />
          </>
        )}
      </div>
    </div>
  );
}