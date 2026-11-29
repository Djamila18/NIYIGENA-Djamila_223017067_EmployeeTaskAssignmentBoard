
from rest_framework.permissions import BasePermission


def get_user_role(request):
    """
    Read the trusted role from the verified Supabase JWT.
    """
    claims = request.auth

    if not isinstance(claims, dict):
        return None

    app_metadata = claims.get("app_metadata", {})

    if not isinstance(app_metadata, dict):
        return None

    return app_metadata.get("role")


class IsManager(BasePermission):
    message = "Only managers can perform this action."

    def has_permission(self, request, view):
        return get_user_role(request) == "manager"


class IsEmployee(BasePermission):
    message = "Only employees can perform this action."

    def has_permission(self, request, view):
        return get_user_role(request) == "employee"


class IsManagerOrEmployee(BasePermission):

    def has_permission(self, request, view):
        return get_user_role(request) in ["manager", "employee"]
