import time

from django.conf import settings
from django.core.management.base import BaseCommand

from payments import daraja
from payments.services import callback_url, normalize_phone


def mask(phone):
    return f"{phone[:5]}****{phone[-3:]}"


class Command(BaseCommand):
    help = "Check the M-Pesa settings and time each step of a sandbox STK Push."

    def add_arguments(self, parser):
        parser.add_argument(
            "--phone", default="254708374149",
            help="Number to prompt. Use your own Safaricom number to get a real prompt.",
        )
        parser.add_argument("--amount", type=int, default=1)
        parser.add_argument(
            "--wait", action="store_true",
            help="Wait 30 seconds, then ask Daraja what happened.",
        )

    def handle(self, *args, **options):
        if settings.MPESA_ENVIRONMENT == "production":
            self.stdout.write(self.style.ERROR("Refusing to run against production."))
            return

        phone = normalize_phone(options["phone"])
        if phone is None:
            self.stdout.write(self.style.ERROR("That is not a valid Safaricom number."))
            return

        if not daraja.is_configured():
            self.stdout.write(self.style.ERROR("Some M-Pesa settings are missing."))
            return

        shown = callback_url().replace(settings.MPESA_CALLBACK_SECRET, "<secret>")
        self.stdout.write(f"Environment: {settings.MPESA_ENVIRONMENT}, shortcode {settings.MPESA_SHORTCODE}")
        self.stdout.write(f"Callback URL: {shown}")
        self.stdout.write(f"Prompting: {mask(phone)}, amount {options['amount']}")

        started = time.monotonic()
        try:
            data = daraja.stk_push(
                phone=phone, amount=options["amount"], reference="MamaCare",
                description="Delivery fund", callback_url=callback_url(),
            )
        except daraja.DarajaError as exc:
            self.stdout.write(self.style.ERROR(
                f"STK Push failed after {time.monotonic() - started:.1f}s: {exc}"))
            return

        self.stdout.write(self.style.SUCCESS(
            f"STK Push accepted in {time.monotonic() - started:.1f}s"))
        for key in ("ResponseCode", "ResponseDescription", "CustomerMessage",
                    "MerchantRequestID", "CheckoutRequestID"):
            self.stdout.write(f"  {key}: {data.get(key)}")

        if options["wait"]:
            self.stdout.write("Waiting 30 seconds. Check your phone now...")
            time.sleep(30)
            try:
                result = daraja.stk_query(data["CheckoutRequestID"])
            except daraja.DarajaError as exc:
                self.stdout.write(f"Status query: not available yet ({exc})")
            else:
                self.stdout.write("Status query result:")
                for key in ("ResultCode", "ResultDesc"):
                    self.stdout.write(f"  {key}: {result.get(key)}")