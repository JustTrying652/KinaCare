from .models import ANCContact
from .rules import ANC_TARGET_WEEKS, target_date


def sync_contacts(profile):
    """Create the 8 ANC contacts, or move the dates of ones not yet attended
    when the due date changes. Attended contacts are never touched."""
    existing = {c.number: c for c in profile.contacts.all()}

    for number, week in enumerate(ANC_TARGET_WEEKS, start=1):
        new_date = target_date(profile.due_date, week)
        contact = existing.get(number)

        if contact is None:
            ANCContact.objects.create(
                profile=profile,
                number=number,
                target_week=week,
                target_date=new_date,
            )
        elif contact.attended_on is None and contact.target_date != new_date:
            contact.target_date = new_date
            contact.save(update_fields=["target_date"])