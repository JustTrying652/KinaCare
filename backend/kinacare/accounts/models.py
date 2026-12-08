from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        MOTHER = "mother", "Mother"
        PROVIDER = "provider", "Healthcare provider"
        ADMIN = "admin", "Administrator"

    role = models.CharField(max_length=10, choices=Role.choices, default=Role.MOTHER)
    phone_number = models.CharField(
        max_length=12,
        blank=True,
        validators=[
            RegexValidator(
                r"^254\d{9}$", "Use the format 254712345678."
            )
        ],
    )

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = self.Role.ADMIN
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"