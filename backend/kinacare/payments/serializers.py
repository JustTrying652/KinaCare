from rest_framework import serializers

from .models import DeliveryFund, Transaction
from .services import normalize_phone


class FundSerializer(serializers.ModelSerializer):
    raised = serializers.SerializerMethodField()
    supporters = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()

    class Meta:
        model = DeliveryFund
        fields = ["id", "goal_amount", "token", "raised", "supporters", "progress"]
        read_only_fields = ["id", "token"]
        extra_kwargs = {"goal_amount": {"min_value": 500, "max_value": 5000000}}

    def get_raised(self, obj):
        return obj.raised()

    def get_supporters(self, obj):
        return obj.supporters()

    def get_progress(self, obj):
        return obj.progress()


class TransactionSerializer(serializers.ModelSerializer):
    message = serializers.CharField(read_only=True)

    class Meta:
        model = Transaction
        fields = ["id", "contributor_name", "amount", "status", "message",
                  "mpesa_receipt", "created_at"]


class PaymentStatusSerializer(serializers.ModelSerializer):
    message = serializers.CharField(read_only=True)

    class Meta:
        model = Transaction
        fields = ["status", "message", "amount", "mpesa_receipt"]


class ContributeSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, allow_blank=True, max_length=60)
    phone = serializers.CharField()
    amount = serializers.IntegerField(min_value=1, max_value=150000)

    def validate_phone(self, value):
        phone = normalize_phone(value)
        if phone is None:
            raise serializers.ValidationError("Enter a Safaricom number like 0712345678.")
        return phone