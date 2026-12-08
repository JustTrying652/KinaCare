from django.core.management.base import BaseCommand

from facilities.models import Facility

DEMO_FACILITIES = [
    ("Meru Demo Maternal Clinic", "Meru Town",
     "Antenatal care, postnatal care", "0700 000 001"),
    ("Green Valley Community Health Centre", "Imenti",
     "Maternal health education, clinic visits", "0700 000 002"),
    ("Sunrise Family Health Centre", "North Imenti",
     "Antenatal appointments, newborn care", "0700 000 003"),
]


class Command(BaseCommand):
    help = "Create the demo maternity facilities (safe to run more than once)."

    def handle(self, *args, **options):
        created = 0
        for name, location, services, phone in DEMO_FACILITIES:
            _, was_created = Facility.objects.get_or_create(
                name=name,
                defaults={"location": location, "services": services, "phone": phone},
            )
            created += int(was_created)
        self.stdout.write(self.style.SUCCESS(f"{created} facilities created."))