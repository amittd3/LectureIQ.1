
import hashlib
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings
from rest_framework.exceptions import AuthenticationFailed

from .models import User


ACCESS_TOKEN_LIFETIME = timedelta(minutes=15)
REFRESH_TOKEN_LIFETIME = timedelta(days=7)


def hash_token(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_token(user, token_type, lifetime):
    now = datetime.now(timezone.utc)

    payload = {
        "user_id": user.id,
        "type": token_type,
        "iat": now,
        "exp": now + lifetime,
        "jti": str(uuid.uuid4()),
    }

    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")


def create_token_pair(user):
    access = create_token(user, "access", ACCESS_TOKEN_LIFETIME)
    refresh = create_token(user, "refresh", REFRESH_TOKEN_LIFETIME)

    return {
        "access": access,
        "refresh": refresh,
    }


def decode_token(token, expected_type):
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=["HS256"],
        )

        if payload.get("type") != expected_type:
            raise AuthenticationFailed("Invalid token type.")

        return payload

    except jwt.ExpiredSignatureError:
        raise AuthenticationFailed("Token has expired.")
    except jwt.InvalidTokenError:
        raise AuthenticationFailed("Invalid token.")


def authenticate_access_token(token):
    payload = decode_token(token, "access")

    try:
        user = User.objects.get(
            id=payload["user_id"],
            is_active=True,
        )
        return user
    except (User.DoesNotExist, KeyError):
        raise AuthenticationFailed("User not found or inactive.")
