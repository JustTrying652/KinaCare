from django.db import transaction
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsMother

from .models import ANCContact, DangerCheck, PregnancyProfile
from .rules import DANGER_SIGNS, evaluate_signs
from .serializers import (
    ANCContactSerializer,
    DangerCheckSerializer,
    PregnancyProfileSerializer,
)
from .services import sync_contacts


class ProfileView(APIView):
    permission_classes = [IsMother]

    def _get_profile(self, request):
        return PregnancyProfile.objects.filter(mother=request.user).first()

    def get(self, request):
        profile = self._get_profile(request)
        if profile is None:
            return Response({"detail": "No pregnancy profile yet."}, status=404)
        return Response(PregnancyProfileSerializer(profile).data)

    def post(self, request):
        if self._get_profile(request) is not None:
            return Response(
                {"detail": "Profile already exists. Use PATCH to update it."},
                status=400,
            )
        serializer = PregnancyProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            profile = serializer.save(mother=request.user)
            sync_contacts(profile)
        return Response(PregnancyProfileSerializer(profile).data, status=201)

    def patch(self, request):
        profile = self._get_profile(request)
        if profile is None:
            return Response({"detail": "No pregnancy profile yet."}, status=404)
        serializer = PregnancyProfileSerializer(
            profile, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            profile = serializer.save()
            sync_contacts(profile)
        return Response(PregnancyProfileSerializer(profile).data)


class ContactListView(generics.ListAPIView):
    serializer_class = ANCContactSerializer
    permission_classes = [IsMother]
    pagination_class = None

    def get_queryset(self):
        return ANCContact.objects.filter(profile__mother=self.request.user)


class ContactDetailView(generics.UpdateAPIView):
    serializer_class = ANCContactSerializer
    permission_classes = [IsMother]
    http_method_names = ["patch"]

    def get_queryset(self):
        return ANCContact.objects.filter(profile__mother=self.request.user)


class DangerSignsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # Codes and labels only. The severity levels stay on the server.
        return Response(
            [{"code": s["code"], "label": s["label"]} for s in DANGER_SIGNS]
        )


class DangerCheckView(APIView):
    permission_classes = [IsMother]

    def post(self, request):
        serializer = DangerCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = evaluate_signs(serializer.validated_data["signs"])
        DangerCheck.objects.create(
            mother=request.user,
            signs=[s["code"] for s in result["matched"]],
            level=result["level"],
        )
        return Response(result)