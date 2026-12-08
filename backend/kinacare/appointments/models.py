from django.conf import settings
from django.db import models


class Appointment(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        RESCHEDULE_REQUESTED = "reschedule_requested", "Reschedule requested"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        NO_SHOW = "no_show", "No-show"

    class VisitType(models.TextChoices):
        ANTENATAL = "antenatal", "Antenatal visit"
        POSTNATAL = "postnatal", "Postnatal visit"
        CONSULTATION = "consultation", "Maternal health consultation"
        NEWBORN = "newborn", "Newborn care discussion"

    class ProposalStatus(models.TextChoices):
        NONE = "none", "None"
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        REJECTED = "rejected", "Rejected"

    mother = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="appointments",
    )
    facility = models.ForeignKey(
        "facilities.Facility", on_delete=models.PROTECT, related_name="appointments"
    )
    anc_contact = models.ForeignKey(
        "pregnancy.ANCContact",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="appointments",
    )
    visit_type = models.CharField(max_length=20, choices=VisitType.choices)
    appointment_date = models.DateField()
    appointment_time = models.TimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    status = models.CharField(
        max_length=25, choices=Status.choices, default=Status.PENDING
    )
    proposed_date = models.DateField(null=True, blank=True)
    proposed_time = models.TimeField(null=True, blank=True)
    proposal_status = models.CharField(
        max_length=10, choices=ProposalStatus.choices, default=ProposalStatus.NONE
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["appointment_date", "-id"]
        indexes = [
            models.Index(fields=["facility", "appointment_date"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"{self.mother.username} @ {self.facility.name} on {self.appointment_date}"


class AppointmentEvent(models.Model):
    """Audit trail: who did what to an appointment, and when."""

    appointment = models.ForeignKey(
        Appointment, on_delete=models.CASCADE, related_name="events"
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL
    )
    event = models.CharField(max_length=30)
    detail = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"{self.event} ({self.appointment_id})"