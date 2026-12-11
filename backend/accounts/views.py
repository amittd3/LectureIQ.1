
from datetime import datetime, timezone as datetime_timezone
import logging

from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User, RefreshTokenSession
from .serializers import RegisterSerializer, UserSerializer
from .tokens import (
    create_token_pair,
    decode_token,
    hash_token,
)
from lecture_management.services.database import students_collection
from uuid import uuid4

logger = logging.getLogger(__name__)


def get_student_record_filter(record, email, roll_number):
    if record.get("_id") is not None:
        return {"_id": record["_id"]}
    if record.get("student_id") is not None:
        return {"student_id": record["student_id"]}
    return {"email": email, "roll_number": roll_number}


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
        if user.role == "student":
            try:
                roll_number = serializer.validated_data["roll_number"].strip()
                email = user.email.strip().lower()

                matching_record = students_collection.find_one({
                    "email": email,
                    "roll_number": roll_number,
                })

                if matching_record:
                    existing_user_id = matching_record.get("user_id")
                    if existing_user_id not in (None, ""):
                        if str(existing_user_id) != str(user.id):
                            user.delete()
                            return Response(
                                {"detail": "This student record is already linked to another account."},
                                status=status.HTTP_409_CONFLICT,
                            )
                    else:
                        record_filter = get_student_record_filter(
                            matching_record,
                            email,
                            roll_number,
                        )
                        result = students_collection.update_one(
                            {
                                **record_filter,
                                "$or": [
                                    {"user_id": {"$exists": False}},
                                    {"user_id": None},
                                    {"user_id": ""},
                                ],
                            },
                            {"$set": {"user_id": str(user.id)}},
                        )
                        update_succeeded = (
                            getattr(result, "matched_count", 1) > 0
                            or getattr(result, "modified_count", 1) > 0
                        )
                        if not update_succeeded:
                            latest_record = students_collection.find_one(
                                record_filter,
                            )
                            latest_user_id = latest_record.get("user_id") if latest_record else None
                            user.delete()
                            if latest_user_id not in (None, ""):
                                return Response(
                                    {"detail": "This student record is already linked to another account."},
                                    status=status.HTTP_409_CONFLICT,
                                )
                            return Response(
                                {"detail": "The student record could not be linked."},
                                status=status.HTTP_503_SERVICE_UNAVAILABLE,
                            )
                else:
                    email_match = students_collection.find_one({"email": email})
                    roll_match = students_collection.find_one({"roll_number": roll_number})

                    if email_match or roll_match:
                        if email_match and roll_match:
                            email_id = email_match.get("_id") or email_match.get("student_id")
                            roll_id = roll_match.get("_id") or roll_match.get("student_id")
                            same_record = email_id is not None and email_id == roll_id
                            if same_record:
                                existing_user_id = email_match.get("user_id")
                                if existing_user_id not in (None, ""):
                                    if str(existing_user_id) != str(user.id):
                                        user.delete()
                                        return Response(
                                            {"detail": "This student record is already linked to another account."},
                                            status=status.HTTP_409_CONFLICT,
                                        )
                                else:
                                    record_filter = get_student_record_filter(
                                        email_match,
                                        email,
                                        roll_number,
                                    )
                                    result = students_collection.update_one(
                                        {
                                            **record_filter,
                                            "$or": [
                                                {"user_id": {"$exists": False}},
                                                {"user_id": None},
                                                {"user_id": ""},
                                            ],
                                        },
                                        {"$set": {"user_id": str(user.id)}},
                                    )
                                    if getattr(result, "matched_count", 1) == 0:
                                        user.delete()
                                        return Response(
                                            {"detail": "The student record could not be linked."},
                                            status=status.HTTP_503_SERVICE_UNAVAILABLE,
                                        )
                                matching_record = email_match
                            else:
                                user.delete()
                                return Response(
                                    {
                                        "detail": "Email and roll number identify conflicting student records."
                                    },
                                    status=status.HTTP_409_CONFLICT,
                                )
                        else:
                            user.delete()
                            return Response(
                                {
                                    "detail": "The supplied email or roll number conflicts with an existing student record."
                                },
                                status=status.HTTP_409_CONFLICT,
                            )
                    else:
                        result = students_collection.insert_one({
                            "student_id": str(uuid4()),
                            "user_id": str(user.id),
                            "full_name": user.full_name,
                            "email": email,
                            "roll_number": roll_number,
                            "department": user.department,
                            "is_active": True,
                            "created_at": datetime.now(datetime_timezone.utc),
                        })
                        if not getattr(result, "acknowledged", True):
                            user.delete()
                            return Response(
                                {"detail": "The student record could not be created."},
                                status=status.HTTP_503_SERVICE_UNAVAILABLE,
                            )
            except Exception as error:
                logger.exception("Student MongoDB record could not be created: %s", type(error).__name__)
                user.delete()
                return Response(
                    {"detail": "Student registration could not be completed because the student database is unavailable."},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )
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
