from rest_framework import generics, permissions
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsMother, IsProvider

from . import services
from .serializers import (
    AppointmentCreateSerializer,
    AppointmentDetailSerializer,
    AppointmentSerializer,
    CancelSerializer,
    ProposeSerializer,
    RescheduleSerializer,
    StatusSerializer,
)
from .services import AppointmentError


class AppointmentPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class AppointmentErrorMixin:
    """Turns AppointmentError into a clean JSON error response."""

    def handle_exception(self, exc):
        if isinstance(exc, AppointmentError):
            return Response({"detail": exc.message}, status=exc.status)
        return super().handle_exception(exc)


class AppointmentListCreateView(AppointmentErrorMixin, generics.ListCreateAPIView):
    pagination_class = AppointmentPagination

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsMother()]
        return [permissions.IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AppointmentCreateSerializer
        return AppointmentSerializer

    def get_queryset(self):
        user = self.request.user
        return services.search_appointments(
            services.visible_appointments(user), self.request.query_params, user
        )

    def create(self, request, *args, **kwargs):
        serializer = AppointmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        appointment = services.create_appointment(request.user, serializer.validated_data)
        return Response(AppointmentSerializer(appointment).data, status=201)


class AppointmentDetailView(AppointmentErrorMixin, APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        appointment = services.get_appointment_for(request.user, pk)
        return Response(AppointmentDetailSerializer(appointment).data)


class AppointmentActionView(AppointmentErrorMixin, APIView):
    """Base for the POST actions: find the appointment, validate input,
    run perform(), return the updated appointment."""

    input_serializer = None

    def post(self, request, pk):
        appointment = services.get_appointment_for(request.user, pk)
        data = {}
        if self.input_serializer is not None:
            serializer = self.input_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            data = serializer.validated_data
        extra = self.perform(appointment, request.user, data)
        body = dict(AppointmentSerializer(appointment).data)
        if extra:
            body.update(extra)
        return Response(body)

    def perform(self, appointment, user, data):
        raise NotImplementedError


class CancelView(AppointmentActionView):
    permission_classes = [permissions.IsAuthenticated]
    input_serializer = CancelSerializer

    def perform(self, appointment, user, data):
        services.cancel_appointment(appointment, user, data.get("reason", ""))


class RescheduleView(AppointmentActionView):
    permission_classes = [IsMother]
    input_serializer = RescheduleSerializer

    def perform(self, appointment, user, data):
        services.reschedule_appointment(appointment, user, data["date"])


class StatusView(AppointmentActionView):
    permission_classes = [IsProvider | IsAdminRole]
    input_serializer = StatusSerializer

    def perform(self, appointment, user, data):
        services.set_status(appointment, user, data["status"])


class ProposeView(AppointmentActionView):
    permission_classes = [IsProvider | IsAdminRole]
    input_serializer = ProposeSerializer

    def perform(self, appointment, user, data):
        services.propose_new_date(appointment, user, data["date"], data.get("time"))


class AcceptView(AppointmentActionView):
    permission_classes = [IsMother]

    def perform(self, appointment, user, data):
        services.accept_proposal(appointment, user)


class RejectView(AppointmentActionView):
    permission_classes = [IsMother]

    def perform(self, appointment, user, data):
        suggestions = services.reject_proposal(appointment, user)
        return {"suggested_dates": suggestions}