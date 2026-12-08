import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, fieldErrors } from "../api/client";
import Alert from "../components/Alert";
import Field from "../components/Field";
import Loader from "../components/Loader";
import SelectField from "../components/SelectField";
import { VISIT_TYPES } from "../utils/constants";
import { formatDate, todayISO } from "../utils/format";

const FIELDS = ["facility", "visit_type", "appointment_date", "appointment_time", "notes", "anc_contact"];

const suggestDate = (contact) =>
  contact && contact.target_date > todayISO() ? contact.target_date : todayISO();

export default function BookAppointment() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const preset = params.get("contact") ?? "";

  const [facilities, setFacilities] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState({
    facility: "",
    visit_type: "antenatal",
    appointment_date: "",
    appointment_time: "",
    notes: "",
    anc_contact: preset,
  });
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.getFacilities(), api.getContacts()])
      .then(([facilityList, contactList]) => {
        const open = contactList.filter((c) => c.status !== "attended");
        setFacilities(facilityList);
        setContacts(open);
        setForm((prev) => ({
          ...prev,
          facility: facilityList.length === 1 ? String(facilityList[0].id) : prev.facility,
          appointment_date:
            prev.appointment_date ||
            (preset ? suggestDate(open.find((c) => String(c.id) === preset)) : ""),
        }));
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [preset]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const chooseContact = (e) => {
    const value = e.target.value;
    const contact = contacts.find((c) => String(c.id) === value);
    setForm({
      ...form,
      anc_contact: value,
      appointment_date: contact ? suggestDate(contact) : form.appointment_date,
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setGeneral("");

    const payload = {
      facility: Number(form.facility),
      visit_type: form.visit_type,
      appointment_date: form.appointment_date,
      appointment_time: form.appointment_time || null,
      notes: form.notes.trim(),
      anc_contact:
        form.visit_type === "antenatal" && form.anc_contact ? Number(form.anc_contact) : null,
    };

    try {
      await api.createAppointment(payload);
      navigate("/appointments", {
        state: { notice: "Request sent. Your clinic will confirm it or suggest another time." },
      });
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      setGeneral(FIELDS.some((k) => fe[k]) ? "" : err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader label="Loading" />;

  return (
    <div className="container mc-section">
      <div className="mc-card mc-wide mx-auto">
        <p className="mc-eyebrow">New request</p>
        <h1 className="h2 mb-3">Book a visit</h1>

        <Alert>{loadError}</Alert>
        <Alert>{general}</Alert>

        <form onSubmit={submit} noValidate>
          <SelectField
            label="Facility"
            name="facility"
            value={form.facility}
            onChange={update}
            error={errors.facility}
            required
          >
            <option value="">Choose a facility</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} · {f.location}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Type of visit"
            name="visit_type"
            value={form.visit_type}
            onChange={update}
            error={errors.visit_type}
          >
            {VISIT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectField>

          {form.visit_type === "antenatal" && contacts.length > 0 && (
            <SelectField
              label="Which antenatal visit is this?"
              name="anc_contact"
              value={form.anc_contact}
              onChange={chooseContact}
              error={errors.anc_contact}
              hint="When the clinic completes this visit, it is ticked off in your journey automatically."
            >
              <option value="">Not sure / not one of the eight</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  Visit {c.number} · around week {c.target_week} ({formatDate(c.target_date)})
                </option>
              ))}
            </SelectField>
          )}

          <div className="row">
            <div className="col-sm-6">
              <Field
                label="Preferred date"
                name="appointment_date"
                type="date"
                value={form.appointment_date}
                onChange={update}
                min={todayISO()}
                error={errors.appointment_date}
                required
              />
            </div>
            <div className="col-sm-6">
              <Field
                label="Preferred time (optional)"
                name="appointment_time"
                type="time"
                value={form.appointment_time}
                onChange={update}
                error={errors.appointment_time}
              />
            </div>
          </div>

          <div className="mc-field">
            <label htmlFor="field-notes" className="mc-label">
              Anything the clinic should know? (optional)
            </label>
            <textarea
              id="field-notes"
              name="notes"
              className="mc-input"
              rows={3}
              maxLength={500}
              value={form.notes}
              onChange={update}
            />
            {errors.notes && <p className="mc-field-error">{errors.notes}</p>}
          </div>

          <div className="d-flex gap-2 flex-wrap">
            <button className="mc-btn mc-btn-primary" disabled={busy || !form.facility || !form.appointment_date}>
              {busy ? "Sending…" : "Send request"}
            </button>
            <Link to="/appointments" className="mc-btn mc-btn-ghost">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}