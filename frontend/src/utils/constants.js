export const VISIT_TYPES = [
  { value: "antenatal", label: "Antenatal visit" },
  { value: "postnatal", label: "Postnatal visit" },
  { value: "consultation", label: "Maternal health consultation" },
  { value: "newborn", label: "Newborn care discussion" },
];

export const ACTIVE_STATUSES = ["pending", "confirmed", "reschedule_requested"];

export const STATUS_TONE = {
  pending: "amber",
  confirmed: "teal",
  reschedule_requested: "amber",
  completed: "teal",
  cancelled: "red",
  no_show: "red",
};