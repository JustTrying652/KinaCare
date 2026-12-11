from datetime import time, timedelta
from io import StringIO

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from appointments.models import Appointment
from appointments.services import log_event
from facilities.models import Facility, FacilityStaff
from payments.models import DeliveryFund, Transaction
from pregnancy.models import PregnancyProfile
from pregnancy.rules import PREGNANCY_DAYS
from pregnancy.services import sync_contacts

DEMO_PASSWORD = "MamaCare-Demo-2026"
HOME_CLINIC = "Green Valley Community Health Centre"
OTHER_CLINIC = "Meru Demo Maternal Clinic"

PROVIDER = ("demo.nurse", "Faith", "Mwangi", "254700000010")

# key: (first name, last name, phone, weeks pregnant today)
MOTHERS = {
    "amina": ("Amina", "Wanjiru", "254700000001", 20),
    "jane": ("Jane", "Wanjiku", "254700000002", 34),
    "mercy": ("Mercy", "Achieng", "254700000003", 12),
    "grace": ("Grace", "Chebet", "254700000004", 27),
    "lucy": ("Lucy", "Njeri", "254700000005", 8),
}

S = Appointment.Status
ANTENATAL = Appointment.VisitType.ANTENATAL


def make_user(username, first, last, phone, role):
    user = User(
        username=username,
        first_name=first,
        last_name=last,
        email=f"{username}@example.com",
        phone_number=phone,
        role=role,
    )
    user.set_password(DEMO_PASSWORD)
    user.save()
    return user


def make_pregnancy(user, weeks, today):
    """Give the mother a due date that puts her `weeks` weeks (+3 days) along,
    build her 8 visits, and mark the earlier ones as attended."""
    due = today + timedelta(days=PREGNANCY_DAYS - weeks * 7 - 3)
    profile = PregnancyProfile.objects.create(mother=user, due_date=due)
    sync_contacts(profile)
    contacts = {c.number: c for c in profile.contacts.all()}
    for contact in contacts.values():
        if contact.target_week < weeks - 1:
            contact.attended_on = min(
                contact.target_date + timedelta(days=1), today - timedelta(days=1)
            )
            contact.save(update_fields=["attended_on"])
    return contacts


def make_appt(mother, facility, provider, *, visit_type, day, status, time_=None,
              contact=None, notes="", proposed=None):
    """proposed = (date, time) when the clinic has suggested a new slot."""
    appt = Appointment.objects.create(
        mother=mother,
        facility=facility,
        anc_contact=contact,
        visit_type=visit_type,
        appointment_date=day,
        appointment_time=time_,
        notes=notes,
        status=status,
        proposed_date=proposed[0] if proposed else None,
        proposed_time=proposed[1] if proposed else None,
        proposal_status=(
            Appointment.ProposalStatus.PENDING if proposed else Appointment.ProposalStatus.NONE
        ),
    )
    log_event(appt, mother, "created", f"{appt.get_visit_type_display()} on {day.isoformat()}")
    if status != S.PENDING:
        actor = mother if status == S.CANCELLED else provider
        log_event(appt, actor, "status", f"pending -> {status}")
    if proposed:
        log_event(appt, provider, "proposed", f"{proposed[0]} {proposed[1] or ''}".strip())
    return appt


class Command(BaseCommand):
    help = "Create demo accounts, appointments and a delivery fund (sample data only)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true",
                            help="Delete the existing demo accounts and rebuild everything.")
        parser.add_argument("--force", action="store_true",
                            help="Allow running when DEBUG is off.")

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            raise CommandError(
                "DEBUG is off. Demo accounts share a public password, so pass --force "
                "only if you really want them on this server."
            )

        usernames = [PROVIDER[0]] + [f"demo.{key}" for key in MOTHERS]
        existing = User.objects.filter(username__in=usernames)
        if existing.exists():
            if not options["reset"]:
                raise CommandError("Demo data already exists. Run with --reset to rebuild it.")
            existing.delete()

        call_command("seed_facilities", stdout=StringIO())

        with transaction.atomic():
            self.build()

        self.stdout.write(self.style.SUCCESS("Demo data created."))
        self.stdout.write(f"Password for every demo account: {DEMO_PASSWORD}")
        self.stdout.write("  Main demo mother : demo.amina")
        self.stdout.write("  Other mothers    : demo.jane, demo.mercy, demo.grace, demo.lucy")
        self.stdout.write(f"  Provider ({HOME_CLINIC}): {PROVIDER[0]}")

    def build(self):
        today = timezone.localdate()
        now = timezone.now()
        home = Facility.objects.get(name=HOME_CLINIC)
        other = Facility.objects.get(name=OTHER_CLINIC)

        provider = make_user(PROVIDER[0], PROVIDER[1], PROVIDER[2], PROVIDER[3], "provider")
        FacilityStaff.objects.create(user=provider, facility=home)

        users, contacts = {}, {}
        for key, (first, last, phone, weeks) in MOTHERS.items():
            users[key] = make_user(f"demo.{key}", first, last, phone, "mother")
            contacts[key] = make_pregnancy(users[key], weeks, today)

        def day(n):
            return today + timedelta(days=n)

        # Amina (week 20): the main demo mother
        c = contacts["amina"]
        make_appt(users["amina"], home, provider, visit_type=ANTENATAL,
                  day=c[1].attended_on, status=S.COMPLETED, time_=time(10, 0), contact=c[1],
                  notes="First antenatal visit: blood pressure checked.")
        make_appt(users["amina"], home, provider, visit_type=ANTENATAL,
                  day=day(3), status=S.CONFIRMED, time_=time(9, 30), contact=c[2])
        make_appt(users["amina"], home, provider, visit_type=ANTENATAL,
                  day=day(-20), status=S.CANCELLED, notes="Rescheduled by patient.")
        make_appt(users["amina"], home, provider, visit_type=ANTENATAL,
                  day=c[3].target_date, status=S.PENDING, contact=c[3])

        # Jane (week 34): has a confirmed visit today
        c = contacts["jane"]
        make_appt(users["jane"], home, provider, visit_type=ANTENATAL,
                  day=c[4].attended_on, status=S.COMPLETED, time_=time(11, 0), contact=c[4])
        make_appt(users["jane"], home, provider, visit_type=ANTENATAL,
                  day=day(0), status=S.CONFIRMED, time_=time(9, 30), contact=c[5])

        # Mercy (week 12): a new request waiting to be confirmed
        c = contacts["mercy"]
        make_appt(users["mercy"], home, provider, visit_type=ANTENATAL,
                  day=day(2), status=S.PENDING, time_=time(10, 0), contact=c[1],
                  notes="First visit. Please confirm.")

        # Grace (week 27): the clinic proposed a new date, waiting for her answer
        c = contacts["grace"]
        make_appt(users["grace"], home, provider, visit_type=ANTENATAL,
                  day=day(5), status=S.PENDING, contact=c[3],
                  proposed=(day(9), time(11, 15)))

        # Lucy (week 8): one no-show here, and a request at a different clinic
        c = contacts["lucy"]
        make_appt(users["lucy"], home, provider, visit_type=Appointment.VisitType.CONSULTATION,
                  day=day(-5), status=S.NO_SHOW, time_=time(14, 0))
        make_appt(users["lucy"], other, provider, visit_type=ANTENATAL,
                  day=day(4), status=S.PENDING, contact=c[1])

        # Amina's delivery fund (sample records, not real M-Pesa payments)
        fund = DeliveryFund.objects.create(mother=users["amina"], goal_amount=50000)
        samples = [
            ("Cousin Mary", 5000, "success"),
            ("Aunt Wambui", 3000, "success"),
            ("Chama member", 2000, "success"),
            ("Uncle Peter", 1500, "success"),
            ("Amina Wanjiru", 1000, "success"),
            ("A friend", 500, "cancelled"),
        ]
        for i, (name, amount, status) in enumerate(samples):
            ok = status == "success"
            tx = Transaction.objects.create(
                fund=fund,
                contributor_name=name,
                phone="254700000000",
                amount=amount,
                status=status,
                mpesa_receipt=f"DEMO{i + 1:04d}" if ok else "",
                result_code=0 if ok else 1032,
                result_desc="Sample data" if ok else "Request cancelled by user",
                completed_at=now - timedelta(days=i),
            )
            Transaction.objects.filter(pk=tx.pk).update(created_at=now - timedelta(days=i))