from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from contextlib import ExitStack
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from .services import database
from .services.attendance_service import mark_attendance
from .services.database import initialize_mongodb_indexes
from .services.qr_service import create_qr_session, validate_qr_token


class MongoIndexInitializationTests(SimpleTestCase):
    def test_all_application_indexes_are_initialized(self):
        collection_names = (
            "classrooms_collection",
            "timetables_collection",
            "lectures_collection",
            "enrollments_collection",
            "attendance_collection",
            "qr_sessions_collection",
            "substitute_requests_collection",
        )
        mocks = {name: MagicMock() for name in collection_names}

        with ExitStack() as stack:
            for name, mock_collection in mocks.items():
                stack.enter_context(
                    patch.object(database, name, mock_collection),
                )
            result = initialize_mongodb_indexes()

        self.assertTrue(result)
        for mock_collection in mocks.values():
            self.assertGreaterEqual(mock_collection.create_index.call_count, 1)

    def test_index_initialization_failure_is_returned(self):
        with patch(
            "lecture_management.services.database.classrooms_collection.create_index",
            side_effect=RuntimeError("Mongo unavailable"),
        ):
            result = initialize_mongodb_indexes()

        self.assertIsInstance(result, Exception)


class RotatingQrTests(SimpleTestCase):
    def test_invalid_qr_token_is_rejected(self):
        with patch(
            "lecture_management.services.qr_service.lectures_collection.find_one",
            return_value={"lecture_id": "lecture-1", "status": "active"},
        ), patch(
            "lecture_management.services.qr_service.qr_sessions_collection.find_one",
            return_value=None,
        ):
            result = validate_qr_token("not-a-real-token", "lecture-1")

        self.assertIsNone(result)
    def test_expired_qr_token_is_rejected_and_invalidated(self):
        expired = datetime.now(timezone.utc) - timedelta(seconds=1)
        session = {
            "session_id": "session-1",
            "lecture_id": "lecture-1",
            "teacher_id": "teacher-1",
            "token_hash": "hash",
            "created_at": datetime.now(timezone.utc),
            "expires_at": expired,
        }
        with patch(
            "lecture_management.services.qr_service.lectures_collection.find_one",
            return_value={"lecture_id": "lecture-1", "status": "active"},
        ), patch(
            "lecture_management.services.qr_service.qr_sessions_collection.find_one",
            return_value=session,
        ), patch(
            "lecture_management.services.qr_service.qr_sessions_collection.update_one",
        ) as update_one:
            result = validate_qr_token("expired-token", "lecture-1")

        self.assertIsNone(result)
        update_one.assert_called_once()

    def test_qr_generation_requires_conducting_teacher(self):
        with patch(
            "lecture_management.services.qr_service.lectures_collection.find_one",
            return_value={
                "lecture_id": "lecture-1",
                "status": "active",
                "conducting_teacher_id": "teacher-2",
            },
        ):
            result = create_qr_session("lecture-1", "teacher-1")

        self.assertIsNone(result)

class AttendanceServiceTests(SimpleTestCase):
    def test_attendance_requires_existing_student(self):
        with patch(
            "lecture_management.services.attendance_service.get_student_by_id",
            return_value=None,
        ):
            result = mark_attendance("missing-student", "lecture-1")

        self.assertIsNone(result)

    def test_attendance_requires_active_lecture(self):
        with patch(
            "lecture_management.services.attendance_service.get_student_by_id",
            return_value={"student_id": "student-1"},
        ), patch(
            "lecture_management.services.attendance_service.lectures_collection.find_one",
            return_value=None,
        ):
            result = mark_attendance("student-1", "lecture-1")

        self.assertIsNone(result)

    def test_attendance_requires_enrollment(self):
        with patch(
            "lecture_management.services.attendance_service.get_student_by_id",
            return_value={"student_id": "student-1"},
        ), patch(
            "lecture_management.services.attendance_service.lectures_collection.find_one",
            return_value={
                "lecture_id": "lecture-1",
                "status": "active",
                "classroom_id": "classroom-1",
            },
        ), patch(
            "lecture_management.services.database.enrollments_collection.find_one",
            return_value=None,
        ):
            result = mark_attendance("student-1", "lecture-1")

        self.assertIsNone(result)

    def test_duplicate_attendance_is_rejected(self):
        with patch(
            "lecture_management.services.attendance_service.get_student_by_id",
            return_value={"student_id": "student-1"},
        ), patch(
            "lecture_management.services.attendance_service.lectures_collection.find_one",
            return_value={
                "lecture_id": "lecture-1",
                "status": "active",
                "classroom_id": "classroom-1",
            },
        ), patch(
            "lecture_management.services.database.enrollments_collection.find_one",
            return_value={"student_id": "student-1", "classroom_id": "classroom-1"},
        ), patch(
            "lecture_management.services.attendance_service.attendance_collection.update_one",
            return_value=SimpleNamespace(upserted_id=None),
        ):
            result = mark_attendance("student-1", "lecture-1")

        self.assertIsNone(result)
