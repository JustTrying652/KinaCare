import logging
import secrets

from django.conf import settings
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from accounts.permissions import IsMother

from . import services
from .models import DeliveryFund, Transaction
from .serializers import (
    ContributeSerializer,
    FundSerializer,
    PaymentStatusSerializer,
    TransactionSerializer,
)

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------- mother
class FundView(APIView):
    permission_classes = [IsMother]

    def _fund(self, request):
        return DeliveryFund.objects.filter(mother=request.user).first()

    def get(self, request):
        fund = self._fund(request)
        if fund is None:
            return Response({"detail": "No delivery fund yet."}, status=404)
        return Response(FundSerializer(fund).data)

    def post(self, request):
        if self._fund(request) is not None:
            return Response({"detail": "You already have a fund. Use PATCH to change the goal."}, status=400)
        serializer = FundSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        fund = serializer.save(mother=request.user)
        return Response(FundSerializer(fund).data, status=201)

    def patch(self, request):
        fund = self._fund(request)
        if fund is None:
            return Response({"detail": "No delivery fund yet."}, status=404)
        serializer = FundSerializer(fund, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class FundTransactionsView(generics.ListAPIView):
    serializer_class = TransactionSerializer
    permission_classes = [IsMother]
    pagination_class = None

    def get_queryset(self):
        return Transaction.objects.filter(fund__mother=self.request.user)[:50]


# ---------------------------------------------------------------- public (share link)
class PublicFundView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        fund = DeliveryFund.objects.select_related("mother").filter(token=token).first()
        if fund is None:
            return Response({"detail": "This fund link is not valid."}, status=404)
        recent = fund.transactions.filter(status="success").order_by("-completed_at")[:5]
        return Response({
            "mother_name": fund.mother.first_name or "A mother",
            "goal_amount": fund.goal_amount,
            "raised": fund.raised(),
            "supporters": fund.supporters(),
            "progress": fund.progress(),
            "recent": [
                {"name": t.contributor_name, "amount": t.amount, "when": t.completed_at}
                for t in recent
            ],
        })


class ContributeView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contribute"

    def post(self, request, token):
        fund = DeliveryFund.objects.filter(token=token).first()
        if fund is None:
            return Response({"detail": "This fund link is not valid."}, status=404)

        serializer = ContributeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        name = (data.get("name") or "").strip() or "A friend"

        try:
            tx = services.start_contribution(fund, name, data["phone"], data["amount"])
        except services.PaymentError as exc:
            return Response({"detail": exc.message}, status=exc.status)

        return Response(
            {
                "checkout_request_id": tx.checkout_request_id,
                "status": tx.status,
                "message": "Check your phone and enter your M-Pesa PIN.",
            },
            status=201,
        )


class ContributionStatusView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request, token, checkout_id):
        tx = Transaction.objects.filter(
            fund__token=token, checkout_request_id=checkout_id
        ).first()
        if tx is None:
            return Response({"detail": "Payment not found."}, status=404)
        tx = services.reconcile(tx)
        return Response(PaymentStatusSerializer(tx).data)


# ---------------------------------------------------------------- Safaricom
class CallbackView(APIView):
    """Daraja posts the STK Push result here. The secret in the URL keeps
    strangers from posting fake results."""

    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def post(self, request, secret):
        expected = settings.MPESA_CALLBACK_SECRET or ""
        if not expected or not secrets.compare_digest(secret.encode(), expected.encode()):
            return Response(status=404)

        try:
            services.apply_callback(request.data)
        except (KeyError, TypeError, ValueError):
            logger.warning("Malformed M-Pesa callback: %s", request.data)

        # Always acknowledge quickly, or Safaricom may keep retrying.
        return Response({"ResultCode": 0, "ResultDesc": "Accepted"})