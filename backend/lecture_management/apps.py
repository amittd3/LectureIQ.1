from django.apps import AppConfig


class LectureManagementConfig(AppConfig):
    name = 'lecture_management'

    def ready(self):
        from .services.database import (
            attendance_collection,
            classrooms_collection,
            enrollments_collection,
            lectures_collection,
            substitute_requests_collection,
            timetables_collection,
            qr_sessions_collection,
        )

        try:
            classrooms_collection.create_index("classroom_id", unique=True)
            timetables_collection.create_index(
                [("teacher_id", 1), ("days", 1), ("start_time", 1)],
            )
            lectures_collection.create_index("lecture_id", unique=True)
            lectures_collection.create_index(
                [("timetable_id", 1), ("status", 1)],
            )
            enrollments_collection.create_index(
                [("student_id", 1), ("classroom_id", 1)],
                unique=True,
            )
            attendance_collection.create_index(
                [("student_id", 1), ("lecture_id", 1)],
                unique=True,
            )
            qr_sessions_collection.create_index("session_id", unique=True)
            qr_sessions_collection.create_index(
                [("lecture_id", 1), ("active", 1), ("expires_at", 1)],
            )
            substitute_requests_collection.create_index("request_id", unique=True)
        except Exception as error:
            # MongoDB remains optional for Django startup, but API operations
            # report database errors explicitly instead of silently succeeding.
            print(f"MongoDB index initialization unavailable: {type(error).__name__}")
