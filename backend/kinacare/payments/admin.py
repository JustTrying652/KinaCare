from django.contrib import admin

from .models import DeliveryFund, Transaction


@admin.register(DeliveryFund)
class DeliveryFundAdmin(admin.ModelAdmin):
    list_display = ("mother", "goal_amount", "created_at")


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ("created_at", "fund", "contributor_name", "amount",
                    "status", "mpesa_receipt", "confirmed_via")
    list_filter = ("status", "confirmed_via")
    search_fields = ("contributor_name", "mpesa_receipt", "checkout_request_id")
    readonly_fields = [f.name for f in Transaction._meta.fields]

    def has_add_permission(self, request):
        return False