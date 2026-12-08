from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from .models import ANCContact, PregnancyProfile
from .rules import DANGER_SIGNS, PREGNANCY_DAYS, gestation_days, trimester


class PregnancyProfileSerializer(serializers.ModelSerializer):
    gestational_weeks = serializers.SerializerMethodField()
    gestational_extra_days = serializers.SerializerMethodField()
    trimester = serializers.SerializerMethodField()
    days_to_due = serializers.SerializerMethodField()

    class Meta:
        model = PregnancyProfile
        fields = [
            "id", "last_menstrual_period", "due_date",
            "gestational_weeks", "gestational_extra_days",
            "trimester", "days_to_due",
        ]
        read_only_fields = ["id"]
        extra_kwargs = {"due_date": {"required": False}}

    def validate(self, attrs):
        lmp = attrs.get("last_menstrual_period")
        due = attrs.get("due_date")

        # If only the last menstrual period is given, work out the due date.
        if due is None and lmp is not None:
            due = lmp + timedelta(days=PREGNANCY_DAYS)
            attrs["due_date"] = due

        if due is None:
            if self.instance is None:
                raise serializers.ValidationError(
                    "Provide your due date or the first day of your last period."
                )
            return attrs

        days_left = (due - timezone.localdate()).days
        if days_left > PREGNANCY_DAYS or days_left < -14:
            raise serializers.ValidationError(
                "That date does not look right for a current pregnancy."
            )
        return attrs

    def _days(self, obj):
        return gestation_days(obj.due_date, timezone.localdate())

    def get_gestational_weeks(self, obj):
        return max(0, self._days(obj)) // 7

    def get_gestational_extra_days(self, obj):
        return max(0, self._days(obj)) % 7

    def get_trimester(self, obj):
        return trimester(self.get_gestational_weeks(obj))

    def get_days_to_due(self, obj):
        return (obj.due_date - timezone.localdate()).days


class ANCContactSerializer(serializers.ModelSerializer):
    status = serializers.CharField(read_only=True)

    class Meta:
        model = ANCContact
        fields = ["id", "number", "target_week", "target_date", "attended_on", "status"]
        read_only_fields = ["id", "number", "target_week", "target_date"]

    def validate_attended_on(self, value):
        if value and value > timezone.localdate():
            raise serializers.ValidationError(
                "The attendance date cannot be in the future."
            )
        return value


class DangerCheckSerializer(serializers.Serializer):
    signs = serializers.ListField(
        child=serializers.ChoiceField(choices=[s["code"] for s in DANGER_SIGNS]),
        allow_empty=True,
    )