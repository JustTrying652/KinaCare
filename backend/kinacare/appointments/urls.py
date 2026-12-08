from django.urls import path

from .views import (
    AcceptView,
    AppointmentDetailView,
    AppointmentListCreateView,
    CancelView,
    ProposeView,
    RejectView,
    RescheduleView,
    StatusView,
)

urlpatterns = [
    path("", AppointmentListCreateView.as_view(), name="appointments"),
    path("<int:pk>/", AppointmentDetailView.as_view(), name="appointment-detail"),
    path("<int:pk>/cancel/", CancelView.as_view(), name="appointment-cancel"),
    path("<int:pk>/reschedule/", RescheduleView.as_view(), name="appointment-reschedule"),
    path("<int:pk>/status/", StatusView.as_view(), name="appointment-status"),
    path("<int:pk>/propose/", ProposeView.as_view(), name="appointment-propose"),
    path("<int:pk>/accept/", AcceptView.as_view(), name="appointment-accept"),
    path("<int:pk>/reject/", RejectView.as_view(), name="appointment-reject"),
]