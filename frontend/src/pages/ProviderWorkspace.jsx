import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import Alert from "../components/Alert";
import Field from "../components/Field";
import Loader from "../components/Loader";
import ProviderRow from "../components/ProviderRow";
import SelectField from "../components/SelectField";
import { useAuth } from "../context/AuthContext";
import { ACTIVE_STATUSES } from "../utils/constants";
import { todayISO } from "../utils/format";

const EMPTY_FILTERS = { status: "", date_from: "", date_to: "", sort: "date_asc" };

function buildQuery(filters) {
  const params = new URLSearchParams({ page_size: "100" });
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return `?${params.toString()}`;
}

function Tile({ label, value, note, tone, onClick }) {
  const body = (
    <>
      <span className="mc-tile-label">{label}</span>
      <strong className={tone}>{value}</strong>
      <span className="mc-tile-note">{note}</span>
    </>
  );
  return onClick ? (
    <button type="button" className="mc-tile" onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className="mc-tile">{body}</div>
  );
}

export default function ProviderWorkspace() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [list, setList] = useState({ results: [], count: 0 });
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = buildQuery({ ...filters, q: debouncedSearch });

  const loadList = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const data = await api.getAppointments(query);
      if (id !== requestId.current) return; // a newer request has started
      setList({ results: data.results, count: data.count });
      setError("");
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [query]);

  const loadAll = useCallback(async () => {
    try {
      const data = await api.getAppointments("?page_size=100");
      setAll(data.results);
    } catch {
      /* the tiles are a bonus; the list shows any error */
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleChanged = (message) => {
    setNotice(message);
    loadList();
    loadAll();
  };

  const updateFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const showOnly = (next) => {
    setSearch("");
    setDebouncedSearch("");
    setFilters({ ...EMPTY_FILTERS, ...next });
  };

  const clearFilters = () => showOnly({});

  // ---------- summary numbers (from the unfiltered list) ----------
  const today = todayISO();
  const active = all.filter((a) => ACTIVE_STATUSES.includes(a.status));
  const counts = {
    needs: all.filter((a) => a.status === "pending" || a.status === "reschedule_requested").length,
    confirmed: all.filter((a) => a.status === "confirmed").length,
    awaiting: active.filter((a) => a.proposal_status === "pending").length,
    today: active.filter((a) => a.appointment_date === today).length,
  };

  const hasFilters = Boolean(
    search || filters.status || filters.date_from || filters.date_to || filters.sort !== "date_asc"
  );

  if (loading) return <Loader label="Loading the queue" />;

  const facility = isAdmin ? "All facilities" : user.facility_name;

  return (
    <div className="container mc-section">
      <div className="mc-page-head">
        <p className="mc-eyebrow">Provider workspace · Clinic dashboard</p>
        <h1>Appointment queue{facility ? ` — ${facility}` : ""}</h1>
        <p className="mc-muted mb-0">
          Manage antenatal care visits, confirmations and follow-ups for mothers.
        </p>
      </div>

      {!isAdmin && !user.facility_name && (
        <Alert>
          Your account is not linked to a facility yet, so no appointments will appear. Ask an
          administrator to link it.
        </Alert>
      )}
      <Alert>{error}</Alert>
      <Alert kind="success">{notice}</Alert>

      <div className="mc-tiles">
        <Tile label="Need confirming" value={counts.needs} tone="t-berry"
          note="Pending mother requests" onClick={() => showOnly({ status: "pending" })} />
        <Tile label="Confirmed" value={counts.confirmed} tone="t-teal"
          note="Visits scheduled" onClick={() => showOnly({ status: "confirmed" })} />
        <Tile label="Awaiting her reply" value={counts.awaiting} tone="t-amber"
          note="Suggested new dates" />
        <Tile label="Today's visits" value={counts.today} tone="t-indigo"
          note="Mothers expected today"
          onClick={() => showOnly({ date_from: today, date_to: today })} />
      </div>

      <section className="mc-card mb-4" aria-label="Filters">
        <div className="row g-2">
          <div className="col-lg-4">
            <Field label="Search by name or phone" name="search" type="search"
              value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, username or phone" />
          </div>
          <div className="col-6 col-lg-2">
            <SelectField label="Status" name="status" value={filters.status} onChange={updateFilter}>
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="reschedule_requested">Reschedule requested</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No-show</option>
            </SelectField>
          </div>
          <div className="col-6 col-lg-2">
            <Field label="From" name="date_from" type="date" value={filters.date_from} onChange={updateFilter} />
          </div>
          <div className="col-6 col-lg-2">
            <Field label="To" name="date_to" type="date" value={filters.date_to} onChange={updateFilter} />
          </div>
          <div className="col-6 col-lg-2">
            <SelectField label="Sort" name="sort" value={filters.sort} onChange={updateFilter}>
              <option value="date_asc">Soonest first</option>
              <option value="date_desc">Latest first</option>
              <option value="newest">Newest requests</option>
              <option value="status">By status</option>
            </SelectField>
          </div>
        </div>
        {hasFilters && (
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </section>

      {list.results.length === 0 ? (
        <div className="mc-card text-center">
          {hasFilters ? (
            <>
              <h2 className="h4">No appointments match these filters</h2>
              <button className="mc-btn mc-btn-primary" onClick={clearFilters}>
                Clear filters
              </button>
            </>
          ) : (
            <>
              <h2 className="h4">No appointments yet</h2>
              <p className="mc-muted mb-0">Requests from mothers will appear here.</p>
            </>
          )}
        </div>
      ) : (
        <section className="mc-card mc-card-flush">
          <div className="mc-table-wrap">
            <table className="mc-table mc-queue">
              <thead>
                <tr>
                  <th scope="col">Mother</th>
                  <th scope="col">Stage</th>
                  <th scope="col">Date &amp; time</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.results.map((a) => (
                  <ProviderRow
                    key={a.id}
                    appointment={a}
                    showFacility={isAdmin}
                    onChanged={handleChanged}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="mc-queue-foot">
            Showing {list.results.length} of {list.count} appointments
            {list.count > 100 && " (the first 100, so narrow the filters to see the rest)"}
          </div>
        </section>
      )}
    </div>
  );
}