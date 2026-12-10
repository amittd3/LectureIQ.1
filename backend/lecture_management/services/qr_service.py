from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe
from uuid import uuid4

from .database import lectures_collection, qr_sessions_collection


def _normalize_id(value):
    if value is None:
        return None

    normalized = str(value).strip()
    return normalized or None


def _hash_token(token):
    return sha256(token.encode("utf-8")).hexdigest()


def create_qr_session(lecture_id, teacher_id):
    lecture_id = _normalize_id(lecture_id)
    teacher_id = _normalize_id(teacher_id)

    if not lecture_id or not teacher_id:
        return None

    lecture = lectures_collection.find_one({
        "lecture_id": lecture_id,
        "status": "active",
    })

    if not lecture:
        return None

    conducting_teacher_id = _normalize_id(
        lecture.get("conducting_teacher_id")
    )
    if conducting_teacher_id != teacher_id:
        return None

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(seconds=15)
    raw_token = token_urlsafe(32)
    token_hash = _hash_token(raw_token)
    session_id = str(uuid4())

    qr_sessions_collection.update_many(
        {
            "lecture_id": lecture_id,
            "active": True,
        },
        {
            "$set": {
                "active": False,
                "invalidated_at": now,
                "invalidation_reason": "rotated",
            }
        }
    )

    qr_sessions_collection.insert_one({
        "session_id": session_id,
        "lecture_id": lecture_id,
        "teacher_id": conducting_teacher_id,
        "token_hash": token_hash,
        "created_at": now,
        "expires_at": expires_at,
        "invalidated_at": None,
        "invalidation_reason": None,
        "active": True,
    })

    return {
        "token": raw_token,
        "expires_at": expires_at,
        "lecture_id": lecture_id,
    }


def validate_qr_token(token, lecture_id):
    lecture_id = _normalize_id(lecture_id)

    if not isinstance(token, str) or not token.strip() or not lecture_id:
        return None

    lecture = lectures_collection.find_one({
        "lecture_id": lecture_id,
        "status": "active",
    })
    if not lecture:
        return None

    token_hash = _hash_token(token)
    session = qr_sessions_collection.find_one({
        "lecture_id": lecture_id,
        "token_hash": token_hash,
        "active": True,
    })

    if not session:
        return None

    expires_at = session.get("expires_at")
    if not isinstance(expires_at, datetime):
        return None

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)
    if expires_at <= now:
        qr_sessions_collection.update_one(
            {
                "session_id": session.get("session_id"),
                "active": True,
            },
            {
                "$set": {
                    "active": False,
                    "invalidated_at": now,
                    "invalidation_reason": "expired",
                }
            }
        )
        return None

    return {
        "session_id": session["session_id"],
        "lecture_id": session["lecture_id"],
        "teacher_id": session["teacher_id"],
        "created_at": session["created_at"],
        "expires_at": expires_at,
        "active": True,
    }
