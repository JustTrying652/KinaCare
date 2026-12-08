from django.db.models import Q
from rest_framework import generics, permissions

from .models import Facility
from .serializers import FacilitySerializer


class FacilityListView(generics.ListAPIView):
    serializer_class = FacilitySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        queryset = Facility.objects.filter(is_active=True)
        term = self.request.query_params.get("search")
        if term:
            queryset = queryset.filter(
                Q(name__icontains=term)
                | Q(location__icontains=term)
                | Q(services__icontains=term)
            )
        return queryset