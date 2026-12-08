from django.contrib import admin

from .models import Facility, FacilityStaff


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display = ("name", "location", "phone", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "location")


@admin.register(FacilityStaff)
class FacilityStaffAdmin(admin.ModelAdmin):
    list_display = ("user", "facility")