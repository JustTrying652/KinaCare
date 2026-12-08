import secrets

import requests
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from payments.models import Transaction


class Command(BaseCommand):
    help = (
        "Send a SIMULATED Daraja STK callback to this server's real callback "
        "endpoint. For sandbox demos and testing only."
    )

    def add_arguments(self, parser):
        parser.add_argument("checkout_request_id")
        parser.add_argument("--fail", action="store_true",
                            help="Simulate the customer cancelling the prompt.")
        parser.add_argument("--base-url", default="http://127.0.0.1:8000")

    def handle(self, *args, **options):
        if settings.MPESA_ENVIRONMENT == "production":
            raise CommandError("Refusing to simulate callbacks in production.")
        if not settings.MPESA_CALLBACK_SECRET:
            raise CommandError("MPESA_CALLBACK_SECRET is not set.")

        tx = Transaction.objects.filter(
            checkout_request_id=options["checkout_request_id"]
        ).first()
        if tx is None:
            raise CommandError("No transaction with that CheckoutRequestID.")

        callback = {
            "MerchantRequestID": tx.merchant_request_id,
            "CheckoutRequestID": tx.checkout_request_id,
        }
        if options["fail"]:
            callback.update({"ResultCode": 1032, "ResultDesc": "Request cancelled by user"})
        else:
            callback.update({
                "ResultCode": 0,
                "ResultDesc": "The service request is processed successfully.",
                "CallbackMetadata": {"Item": [
                    {"Name": "Amount", "Value": tx.amount},
                    {"Name": "MpesaReceiptNumber", "Value": "SIM" + secrets.token_hex(4).upper()},
                    {"Name": "TransactionDate", "Value": 20261208101530},
                    {"Name": "PhoneNumber", "Value": int(tx.phone)},
                ]},
            })

        url = f"{options['base_url'].rstrip('/')}/api/payments/callback/{settings.MPESA_CALLBACK_SECRET}/"
        response = requests.post(url, json={"Body": {"stkCallback": callback}}, timeout=10)

        tx.refresh_from_db()
        self.stdout.write(
            f"Simulated callback sent (HTTP {response.status_code}). "
            f"Transaction is now: {tx.status} {tx.mpesa_receipt}"
        )