from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


class UserSerializer(serializers.ModelSerializer):
    facility_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name",
            "last_name", "phone_number", "role", "facility_name",
        ]
        read_only_fields = ["id", "username", "role"]

    def get_facility_name(self, obj):
        staff = getattr(obj, "facility_staff", None)
        return staff.facility.name if staff else None

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name",
            "last_name", "phone_number", "password",
        ]
        extra_kwargs = {
            "email": {"required": True},
            "first_name": {"required": True},
        }

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

    def validate(self, attrs):
        candidate = User(
            **{k: v for k, v in attrs.items() if k != "password"}
        )
        validate_password(attrs["password"], candidate)
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        # Public sign-up only ever creates mothers.
        user = User(**validated_data, role=User.Role.MOTHER)
        user.set_password(password)
        user.save()
        return user


class MamaCareTokenSerializer(TokenObtainPairSerializer):
    """Login response also returns the user, so React knows the role."""

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data