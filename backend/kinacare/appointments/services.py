from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date

from facilities.models import FacilityStaff

from .models import Appointment, AppointmentEvent
from .rules import (
    ACTIVE_STATUSES,
    DAILY_CAPACITY,
    PROPOSABLE_STATUSES,
    SORTS,
    TRANSITIONS,
)

S = Appointment.Status


class AppointmentError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


# ---------------------------------------------------------------- helpers
def log_event(appointment, actor, event, detail=""):
    AppointmentEvent.objects.create(
        appointment=appointment, actor=actor, event=event, detail=detail[:255]
    )


def facility_load(facility, day, exclude_id=None):
    queryset = Appointment.objects.filter(
        facility=facility, appointment_date=day, status__in=ACTIVE_STATUSES
    )
    if exclude_id:
        queryset = queryset.exclude(pk=exclude_id)
    return queryset.count()


def suggest_free_dates(facility, after, count=3, horizon=14):
    start = max(after, timezone.localdate())
    found = []
    for offset in range(1, horizon + 1):
        day = start + timedelta(days=offset)
        if facility_load(facility, day) < DAILY_CAPACITY:
            found.append(day.isoformat())
            if len(found) == count:
                break
    return found


def visible_appointments(user):
    queryset = Appointment.objects.select_related(
        "facility", "mother", "mother__pregnancy", "anc_contact"
    )
    if user.role == "mother":
        return queryset.filter(mother=user)
    if user.role == "provider":
        staff = FacilityStaff.objects.filter(user=user).first()
        return queryset.filter(facility=staff.facility) if staff else queryset.none()
    if user.role == "admin":
        return queryset
    return queryset.none()


def get_appointment_for(user, pk):
    appointment = visible_appointments(user).filter(pk=pk).first()
    if appointment is None:
        raise AppointmentError("Appointment not found.", 404)
    return appointment


def _safe_date(value):
    try:
        return parse_date(value or "")
    except ValueError:
        return None


def search_appointments(queryset, params, user):
    status = params.get("status")
    if status in Appointment.Status.values:
        queryset = queryset.filter(status=status)

    if user.role == "admin" and params.get("facility"):
        queryset = queryset.filter(facility_id=params["facility"])

    date_from = _safe_date(params.get("date_from"))
    if date_from:
        queryset = queryset.filter(appointment_date__gte=date_from)
    date_to = _safe_date(params.get("date_to"))
    if date_to:
        queryset = queryset.filter(appointment_date__lte=date_to)

    term = params.get("q")
    if term and user.role != "mother":
        queryset = queryset.filter(
            Q(mother__first_name__icontains=term)
            | Q(mother__last_name__icontains=term)
            | Q(mother__username__icontains=term)
            | Q(mother__phone_number__icontains=term)
        )

    return queryset.order_by(*SORTS.get(params.get("sort"), SORTS["date_asc"]))


# ---------------------------------------------------------------- mother actions
@transaction.atomic
def create_appointment(mother, data):
    facility = data["facility"]
    day = data["appointment_date"]
    contact = data.get("anc_contact")

    if contact is not None:
        if contact.profile.mother_id != mother.id:
            raise AppointmentError("That antenatal contact does not belong to you.")
        if data["visit_type"] != Appointment.VisitType.ANTENATAL:
            raise AppointmentError("Only antenatal visits can be linked to an ANC contact.")
        if contact.attended_on is not None:
            raise AppointmentError("That antenatal contact is already marked as attended.")

    duplicate = Appointment.objects.filter(
        mother=mother,
        facility=facility,
        appointment_date=day,
        status__in=ACTIVE_STATUSES,
    ).exists()
    if duplicate:
        raise AppointmentError(
            "You already have an active request for this facility and date.", 409
        )
    if facility_load(facility, day) >= DAILY_CAPACITY:
        raise AppointmentError(
            "That facility is fully booked on this date. Please pick another day.", 409
        )

    appointment = Appointment.objects.create(
        mother=mother,
        facility=facility,
        anc_contact=contact,
        visit_type=data["visit_type"],
        appointment_date=day,
        appointment_time=data.get("appointment_time"),
        notes=data.get("notes", ""),
    )
    log_event(
        appointment,
        mother,
        "created",
        f"{appointment.get_visit_type_display()} on {day.isoformat()}",
    )
    return appointment


@transaction.atomic
def reschedule_appointment(appointment, actor, new_date):
    if appointment.status not in ACTIVE_STATUSES:
        raise AppointmentError(
            f"This appointment is already {appointment.get_status_display().lower()}, "
            "so it cannot be rescheduled.",
            409,
        )
    if new_date < timezone.localdate():
        raise AppointmentError("Please choose today or a future date.")
    if new_date == appointment.appointment_date:
        raise AppointmentError("That is already the appointment date.")
    if facility_load(appointment.facility, new_date, exclude_id=appointment.pk) >= DAILY_CAPACITY:
        raise AppointmentError("That facility is fully booked on this date.", 409)

    old_date = appointment.appointment_date
    appointment.appointment_date = new_date
    appointment.appointment_time = None
    appointment.status = S.PENDING
    appointment.proposal_status = Appointment.ProposalStatus.NONE
    appointment.proposed_date = None
    appointment.proposed_time = None
    appointment.save()
    log_event(appointment, actor, "rescheduled", f"{old_date} -> {new_date}")


@transaction.atomic
def accept_proposal(appointment, actor):
    if (
        appointment.proposal_status != Appointment.ProposalStatus.PENDING
        or appointment.proposed_date is None
    ):
        raise AppointmentError("There is no pending proposal to accept.")
    if facility_load(
        appointment.facility, appointment.proposed_date, exclude_id=appointment.pk
    ) >= DAILY_CAPACITY:
        raise AppointmentError(
            "That day has just filled up. Ask the provider to propose another date.", 409
        )

    old_date = appointment.appointment_date
    appointment.appointment_date = appointment.proposed_date
    appointment.appointment_time = appointment.proposed_time
    appointment.status = S.CONFIRMED
    appointment.proposal_status = Appointment.ProposalStatus.ACCEPTED
    appointment.save()
    log_event(
        appointment, actor, "proposal_accepted",
        f"{old_date} -> {appointment.appointment_date}",
    )


@transaction.atomic
def reject_proposal(appointment, actor):
    if (
        appointment.proposal_status != Appointment.ProposalStatus.PENDING
        or appointment.proposed_date is None
    ):
        raise AppointmentError("There is no pending proposal to reject.")

    appointment.status = S.CANCELLED
    appointment.proposal_status = Appointment.ProposalStatus.REJECTED
    appointment.save()
    log_event(
        appointment, actor, "proposal_rejected",
        f"Proposed {appointment.proposed_date} declined",
    )
    return suggest_free_dates(appointment.facility, appointment.proposed_date)


# ---------------------------------------------------------------- provider actions
@transaction.atomic
def set_status(appointment, actor, new_status):
    old_status = appointment.status
    if new_status == old_status:
        return
    if new_status not in TRANSITIONS[old_status]:
        labels = dict(Appointment.Status.choices)
        raise AppointmentError(
            f"Cannot change from {labels[old_status]} to {labels[new_status]}.", 409
        )

    appointment.status = new_status
    appointment.save()
    log_event(appointment, actor, "status", f"{old_status} -> {new_status}")

    # Completing an antenatal visit marks its ANC contact as attended.
    if new_status == S.COMPLETED and appointment.anc_contact_id:
        contact = appointment.anc_contact
        if contact.attended_on is None:
            contact.attended_on = min(appointment.appointment_date, timezone.localdate())
            contact.save(update_fields=["attended_on"])


@transaction.atomic
def propose_new_date(appointment, actor, new_date, new_time=None):
    if appointment.status not in PROPOSABLE_STATUSES:
        raise AppointmentError("This appointment can no longer be proposed.", 409)
    if new_date <= timezone.localdate():
        raise AppointmentError("The proposed date must be in the future.")
    if facility_load(appointment.facility, new_date, exclude_id=appointment.pk) >= DAILY_CAPACITY:
        raise AppointmentError("That facility is fully booked on that date.", 409)

    appointment.proposed_date = new_date
    appointment.proposed_time = new_time
    appointment.proposal_status = Appointment.ProposalStatus.PENDING
    appointment.save()
    log_event(appointment, actor, "proposed", f"{new_date} {new_time or ''}".strip())


# ---------------------------------------------------------------- either side
@transaction.atomic
def cancel_appointment(appointment, actor, reason=""):
    if appointment.status not in ACTIVE_STATUSES:
        raise AppointmentError(
            f"This appointment is already {appointment.get_status_display().lower()}, "
            "so it cannot be cancelled.",
            409,
        )
    if appointment.appointment_date < timezone.localdate():
        raise AppointmentError("Past appointments cannot be cancelled.", 409)

    old_status = appointment.status
    appointment.status = S.CANCELLED
    appointment.save()
    log_event(
        appointment, actor, "cancelled",
        f"{old_status} -> cancelled. {reason}".strip(),
    )