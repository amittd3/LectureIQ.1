
from datetime import datetime, timezone as datetime_timezone

import jwt
from django.conf import settings
from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .authentication import JWTAuthentication
from .models import User, RefreshTokenSession
from .serializers import RegisterSerializer, UserSerializer
from .tokens import (
    ACCESS_TOKEN_LIFETIME,
    REFRESH_TOKEN_LIFETIME,
    authenticate_access_token,
    create_token,
    create_token_pair,
    decode_token,
    hash_token,
)


def save_refresh_session(user, refresh_token):
    payload = decode_token(refresh_token, "refresh")
    expires_at = datetime.fromtimestamp(
        payload["exp"],
        tz=datetime_timezone.utc,
    )

    RefreshTokenSession.objects.create(
        user=user,
        token_hash=hash_token(refresh_token),
        expires_at=expires_at,
    )


def issue_token_response(user):
    tokens = create_token_pair(user)
    save_refresh_session(user, tokens["refresh"])

    return {
        **tokens,
        "user": UserSerializer(user).data,
        "teacher": UserSerializer(user).data,
    }


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()
        response_data = issue_token_response(user)

        return Response(response_data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        password = request.data.get("password", "")

        if not email or not password:
            return Response(
                {"detail": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(
            request,
            email=email,
            password=password,
        )

        if user is None:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        response_data = issue_token_response(user)

        return Response(response_data, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class LogoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {"detail": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            decode_token(refresh_token, "refresh")
            session = RefreshTokenSession.objects.get(
                token_hash=hash_token(refresh_token),
                revoked_at__isnull=True,
            )
            session.revoked_at = timezone.now()
            session.save(update_fields=["revoked_at"])

        except (
            Exception,
        ):
            return Response(
                {"detail": "Invalid or already revoked refresh token."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        old_refresh = request.data.get("refresh")

        if not old_refresh:
            return Response(
                {"detail": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload = decode_token(old_refresh, "refresh")

            old_session = RefreshTokenSession.objects.get(
                token_hash=hash_token(old_refresh),
                revoked_at__isnull=True,
                expires_at__gt=timezone.now(),
            )

            user = User.objects.get(
                id=payload["user_id"],
                is_active=True,
            )

        except Exception:
            return Response(
                {"detail": "Invalid or expired refresh token."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        old_session.revoked_at = timezone.now()
        old_session.save(update_fields=["revoked_at"])

        response_data = issue_token_response(user)

        return Response(response_data, status=status.HTTP_200_OK)
