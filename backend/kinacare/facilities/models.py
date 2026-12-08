from django.conf import settings
from django.db import models


class Facility(models.Model):
    name = models.CharField(max_length=150, unique=True)
    location = models.CharField(max_length=150)
    services = models.CharField(max_length=255, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "facilities"

    def __str__(self):
        return self.name


class FacilityStaff(models.Model):
    """Links a provider account to the one facility they work at."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="facility_staff",
        limit_choices_to={"role": "provider"},
    )
    facility = models.ForeignKey(
        Facility, on_delete=models.CASCADE, related_name="staff"
    )

    class Meta:
        verbose_name_plural = "facility staff"

    def __str__(self):
        return f"{self.user.username} @ {self.facility.name}"