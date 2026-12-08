from rest_framework.permissions import BasePermission


class HasRole(BasePermission):
    required_role = None

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == self.required_role
        )


class IsMother(HasRole):
    required_role = "mother"


class IsProvider(HasRole):
    required_role = "provider"


class IsAdminRole(HasRole):
    required_role = "admin"