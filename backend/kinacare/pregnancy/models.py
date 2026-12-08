from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

from .rules import DUE_NOW_WINDOW_DAYS, OVERDUE_AFTER_DAYS


class PregnancyProfile(models.Model):
    mother = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="pregnancy",
    )
    last_menstrual_period = models.DateField(null=True, blank=True)
    due_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.mother.username} - due {self.due_date}"


class ANCContact(models.Model):
    profile = models.ForeignKey(
        PregnancyProfile, on_delete=models.CASCADE, related_name="contacts"
    )
    number = models.PositiveSmallIntegerField()
    target_week = models.PositiveSmallIntegerField()
    target_date = models.DateField()
    attended_on = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["number"]
        unique_together = [("profile", "number")]

    @property
    def status(self):
        if self.attended_on:
            return "attended"
        today = timezone.localdate()
        if today > self.target_date + timedelta(days=OVERDUE_AFTER_DAYS):
            return "overdue"
        if today >= self.target_date - timedelta(days=DUE_NOW_WINDOW_DAYS):
            return "due_now"
        return "upcoming"

    def __str__(self):
        return f"Contact {self.number} for {self.profile}"


class DangerCheck(models.Model):
    mother = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="danger_checks",
    )
    signs = models.JSONField(default=list)
    level = models.CharField(max_length=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.mother.username} - {self.level} - {self.created_at:%Y-%m-%d}"