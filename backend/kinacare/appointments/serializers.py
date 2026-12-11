from django.utils import timezone
from rest_framework import serializers

from facilities.models import Facility
from pregnancy.models import ANCContact
from pregnancy.rules import gestation_days
from .models import Appointment, AppointmentEvent


class AppointmentEventSerializer(serializers.ModelSerializer):
    actor = serializers.SerializerMethodField()

    class Meta:
        model = AppointmentEvent
        fields = ["id", "event", "detail", "actor", "created_at"]

    def get_actor(self, obj):
        return obj.actor.username if obj.actor else "system"


class AppointmentSerializer(serializers.ModelSerializer):
    facility_name = serializers.CharField(source="facility.name", read_only=True)
    facility_location = serializers.CharField(source="facility.location", read_only=True)
    facility_phone = serializers.CharField(source="facility.phone", read_only=True)
    mother_name = serializers.SerializerMethodField()
    mother_phone = serializers.CharField(source="mother.phone_number", read_only=True)
    visit_type_label = serializers.CharField(source="get_visit_type_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    anc_visit_number = serializers.SerializerMethodField()
    gestational_weeks = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            "id", "mother_name", "mother_phone",
            "facility", "facility_name", "facility_location", "facility_phone",
            "anc_contact", "anc_visit_number", "gestational_weeks",
            "visit_type", "visit_type_label",
            "appointment_date", "appointment_time", "notes",
            "status", "status_label",
            "proposed_date", "proposed_time", "proposal_status",
            "created_at", "updated_at",
        ]

    def get_mother_name(self, obj):
        return obj.mother.get_full_name() or obj.mother.username

    def get_anc_visit_number(self, obj):
        return obj.anc_contact.number if obj.anc_contact_id else None

    def get_gestational_weeks(self, obj):
        profile = getattr(obj.mother, "pregnancy", None)
        if profile is None:
            return None
        days = gestation_days(profile.due_date, timezone.localdate())
        return max(0, days) // 7


class AppointmentDetailSerializer(AppointmentSerializer):
    events = AppointmentEventSerializer(many=True, read_only=True)

    class Meta(AppointmentSerializer.Meta):
        fields = AppointmentSerializer.Meta.fields + ["events"]


class AppointmentCreateSerializer(serializers.Serializer):
    facility = serializers.PrimaryKeyRelatedField(
        queryset=Facility.objects.filter(is_active=True)
    )
    visit_type = serializers.ChoiceField(choices=Appointment.VisitType.choices)
    appointment_date = serializers.DateField()
    appointment_time = serializers.TimeField(required=False, allow_null=True)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=500)
    anc_contact = serializers.PrimaryKeyRelatedField(
        queryset=ANCContact.objects.all(), required=False, allow_null=True
    )

    def validate_appointment_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError("Please choose today or a future date.")
        return value


class CancelSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, max_length=200)


class RescheduleSerializer(serializers.Serializer):
    date = serializers.DateField()


class StatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Appointment.Status.choices)


class ProposeSerializer(serializers.Serializer):
    date = serializers.DateField()
    time = serializers.TimeField(required=False, allow_null=True)