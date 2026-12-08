from django.urls import path

from .views import (
    CallbackView,
    ContributeView,
    ContributionStatusView,
    FundTransactionsView,
    FundView,
    PublicFundView,
)

urlpatterns = [
    path("fund/", FundView.as_view(), name="fund"),
    path("fund/transactions/", FundTransactionsView.as_view(), name="fund-transactions"),
    path("public/<str:token>/", PublicFundView.as_view(), name="public-fund"),
    path("public/<str:token>/contribute/", ContributeView.as_view(), name="contribute"),
    path("public/<str:token>/status/<str:checkout_id>/",
         ContributionStatusView.as_view(), name="contribution-status"),
    path("callback/<str:secret>/", CallbackView.as_view(), name="mpesa-callback"),
]