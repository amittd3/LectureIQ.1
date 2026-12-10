
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ("email",)
    list_display = (
        "email",
        "full_name",
        "role",
        "institution",
        "is_active",
        "is_staff",
    )
    search_fields = ("email", "full_name")
    list_filter = ("role", "institution", "is_active")

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal Information", {
            "fields": (
                "full_name",
                "role",
                "institution",
                "department",
                "phone_number",
            )
        }),
        ("Permissions", {
            "fields": (
                "is_active",
                "is_staff",
                "is_superuser",
                "groups",
                "user_permissions",
            )
        }),
        ("Important Dates", {"fields": ("last_login", "date_joined")}),
    )

    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": (
                "email",
                "full_name",
                "password",
                "password2",
                "role",
                "is_staff",
                "is_superuser",
            ),
        }),
    )

    readonly_fields = ("last_login", "date_joined")
