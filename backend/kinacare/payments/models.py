import secrets

from django.conf import settings
from django.db import models
from django.db.models import Sum


def make_token():
    return secrets.token_urlsafe(12)


class DeliveryFund(models.Model):
    mother = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="delivery_fund",
    )
    goal_amount = models.PositiveIntegerField()  # KSh
    token = models.CharField(max_length=24, unique=True, default=make_token, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def raised(self):
        total = self.transactions.filter(status="success").aggregate(total=Sum("amount"))["total"]
        return total or 0

    def supporters(self):
        return self.transactions.filter(status="success").count()

    def progress(self):
        if not self.goal_amount:
            return 0
        return min(100, round(self.raised() * 100 / self.goal_amount))

    def __str__(self):
        return f"{self.mother.username}'s fund (KSh {self.goal_amount})"


class Transaction(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCESS = "success", "Success"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"
        TIMEOUT = "timeout", "Timed out"

    class Via(models.TextChoices):
        CALLBACK = "callback", "Callback"
        QUERY = "query", "Status query"

    fund = models.ForeignKey(DeliveryFund, on_delete=models.CASCADE, related_name="transactions")
    contributor_name = models.CharField(max_length=60, default="A friend")
    phone = models.CharField(max_length=12)
    amount = models.PositiveIntegerField()  # whole KSh
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)

    merchant_request_id = models.CharField(max_length=64, blank=True)
    checkout_request_id = models.CharField(max_length=64, unique=True, null=True, blank=True)
    mpesa_receipt = models.CharField(max_length=32, blank=True, db_index=True)
    result_code = models.IntegerField(null=True, blank=True)
    result_desc = models.CharField(max_length=255, blank=True)
    confirmed_via = models.CharField(max_length=10, choices=Via.choices, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def message(self):
        if self.status == self.Status.SUCCESS:
            return "Payment received. Thank you!"
        if self.status == self.Status.PENDING:
            return "Waiting for the M-Pesa PIN on your phone."
        if self.status == self.Status.CANCELLED:
            return "The payment was cancelled on the phone."
        if self.status == self.Status.TIMEOUT:
            return "The M-Pesa prompt timed out. Please try again."
        return self.result_desc or "The payment did not go through."

    def __str__(self):
        return f"{self.contributor_name} KSh {self.amount} ({self.status})"