DAILY_CAPACITY = 20  # max active appointments per facility per day

ACTIVE_STATUSES = ("pending", "confirmed", "reschedule_requested")

# Which status can follow which (provider-driven changes).
TRANSITIONS = {
    "pending": {"confirmed", "reschedule_requested", "cancelled"},
    "confirmed": {"completed", "no_show", "reschedule_requested", "cancelled"},
    "reschedule_requested": {"pending", "confirmed", "cancelled"},
    "completed": set(),
    "cancelled": set(),
    "no_show": set(),
}

# A provider may propose a new date while the appointment is in these states.
PROPOSABLE_STATUSES = ("pending", "reschedule_requested", "confirmed")

SORTS = {
    "date_asc": ("appointment_date", "-id"),
    "date_desc": ("-appointment_date", "-id"),
    "newest": ("-id",),
    "status": ("status", "appointment_date"),
}