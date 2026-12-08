from django.contrib import admin

from .models import Appointment, AppointmentEvent


class AppointmentEventInline(admin.TabularInline):
    model = AppointmentEvent
    extra = 0
    readonly_fields = ("event", "detail", "actor", "created_at")
    can_delete = False


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ("mother", "facility", "visit_type", "appointment_date", "status")
    list_filter = ("status", "facility", "visit_type")
    search_fields = ("mother__username", "mother__first_name", "mother__last_name")
    inlines = [AppointmentEventInline]