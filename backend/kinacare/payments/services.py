import logging
import re
from datetime import timedelta

from django.conf import settings
from django.core.cache import cache
from django.db import transaction as db_transaction
from django.utils import timezone

from . import daraja
from .models import Transaction

logger = logging.getLogger(__name__)
S = Transaction.Status

QUERY_AFTER = timedelta(seconds=25)   # give the callback a head start
GIVE_UP_AFTER = timedelta(minutes=3)  # the phone prompt itself expires within ~1-2 min

# Daraja result codes we treat specially. Anything else non-zero is a failure.
RESULT_STATUS = {1032: S.CANCELLED, 1037: S.TIMEOUT}


class PaymentError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.message = message
        self.status = status


def normalize_phone(raw):
    digits = re.sub(r"[\s\-+()]", "", raw or "")
    if re.fullmatch(r"0[17]\d{8}", digits):
        digits = "254" + digits[1:]
    elif re.fullmatch(r"[17]\d{8}", digits):
        digits = "254" + digits
    return digits if re.fullmatch(r"254[17]\d{8}", digits) else None


def callback_url():
    base = settings.MPESA_CALLBACK_BASE_URL.rstrip("/")
    return f"{base}/api/payments/callback/{settings.MPESA_CALLBACK_SECRET}/"


def start_contribution(fund, name, phone, amount):
    if not daraja.is_configured():
        raise PaymentError("M-Pesa is not set up on the server yet.", 503)

    tx = Transaction.objects.create(
        fund=fund, contributor_name=name[:60], phone=phone, amount=amount
    )
    try:
        data = daraja.stk_push(
            phone=phone,
            amount=amount,
            reference="MamaCare",
            description="Delivery fund",
            callback_url=callback_url(),
        )
    except daraja.DarajaError as exc:
        tx.status = S.FAILED
        tx.result_desc = str(exc)[:255]
        tx.completed_at = timezone.now()
        tx.save()
        raise PaymentError(str(exc)) from exc

    tx.merchant_request_id = data.get("MerchantRequestID", "")
    tx.checkout_request_id = data.get("CheckoutRequestID")
    tx.save(update_fields=["merchant_request_id", "checkout_request_id"])
    return tx


def _finalize(checkout_id, code, desc, via, receipt="", paid_amount=None):
    """Settle a pending payment exactly once, whichever of the callback or the
    status query gets here first."""
    with db_transaction.atomic():
        tx = Transaction.objects.select_for_update().filter(
            checkout_request_id=checkout_id
        ).first()
        if tx is None:
            logger.warning("Result for unknown CheckoutRequestID %s", checkout_id)
            return None
        if tx.status != S.PENDING:
            return tx  # already settled; Safaricom can deliver a callback twice

        tx.result_code = code
        tx.result_desc = (desc or "")[:255]
        tx.confirmed_via = via
        tx.completed_at = timezone.now()

        if code == 0:
            if paid_amount is not None and paid_amount != tx.amount:
                logger.error("Amount mismatch on %s: expected %s, got %s",
                             checkout_id, tx.amount, paid_amount)
                tx.status = S.FAILED
                tx.result_desc = "Amount mismatch. Needs manual review."
            else:
                tx.status = S.SUCCESS
                tx.mpesa_receipt = receipt[:32]
        else:
            tx.status = RESULT_STATUS.get(code, S.FAILED)

        tx.save()
        return tx


def apply_callback(payload):
    body = payload["Body"]["stkCallback"]
    items = body.get("CallbackMetadata", {}).get("Item", [])
    meta = {item.get("Name"): item.get("Value") for item in items}
    paid = meta.get("Amount")
    return _finalize(
        body["CheckoutRequestID"],
        int(body["ResultCode"]),
        body.get("ResultDesc", ""),
        Transaction.Via.CALLBACK,
        receipt=str(meta.get("MpesaReceiptNumber", "")),
        paid_amount=int(float(paid)) if paid is not None else None,
    )


def reconcile(tx):
    """If the callback has not arrived, ask Daraja directly (rate-limited)."""
    if tx.status != S.PENDING or not tx.checkout_request_id:
        return tx

    age = timezone.now() - tx.created_at
    if age < QUERY_AFTER:
        return tx

    # Daraja rate-limits status queries, so ask at most once per 10 seconds.
    if cache.add(f"mpesa-query-{tx.pk}", 1, timeout=10):
        try:
            data = daraja.stk_query(tx.checkout_request_id)
        except daraja.DarajaError:
            data = None  # not ready yet: stay pending
        if data and "ResultCode" in data:
            settled = _finalize(
                tx.checkout_request_id,
                int(data["ResultCode"]),
                data.get("ResultDesc", ""),
                Transaction.Via.QUERY,
            )
            if settled:
                return settled

    if age > GIVE_UP_AFTER:
        settled = _finalize(
            tx.checkout_request_id, 1037, "No response from the phone.",
            Transaction.Via.QUERY,
        )
        if settled:
            return settled

    tx.refresh_from_db()
    return tx