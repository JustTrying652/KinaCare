from django.urls import path

from .views import (
    ContactDetailView,
    ContactListView,
    DangerCheckView,
    DangerSignsView,
    ProfileView,
)

urlpatterns = [
    path("profile/", ProfileView.as_view(), name="pregnancy-profile"),
    path("contacts/", ContactListView.as_view(), name="anc-contacts"),
    path("contacts/<int:pk>/", ContactDetailView.as_view(), name="anc-contact"),
    path("danger-signs/", DangerSignsView.as_view(), name="danger-signs"),
    path("danger-check/", DangerCheckView.as_view(), name="danger-check"),
]