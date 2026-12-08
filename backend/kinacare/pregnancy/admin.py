from django.contrib import admin

from .models import ANCContact, DangerCheck, PregnancyProfile


class ANCContactInline(admin.TabularInline):
    model = ANCContact
    extra = 0


@admin.register(PregnancyProfile)
class PregnancyProfileAdmin(admin.ModelAdmin):
    list_display = ("mother", "due_date", "created_at")
    inlines = [ANCContactInline]


@admin.register(DangerCheck)
class DangerCheckAdmin(admin.ModelAdmin):
    list_display = ("mother", "level", "created_at")
    list_filter = ("level",)