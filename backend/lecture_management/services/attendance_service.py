
from datetime import datetime, timezone
import logging
from uuid import uuid4

from .database import attendance_collection, lectures_collection
from .student_service import get_student_by_id

logger = logging.getLogger(__name__)


def mark_attendance(student_id, lecture_id):
    # Verify that the student exists
    student = get_student_by_id(student_id)

    if not student:
        return None

    # Verify that the lecture is currently active
    lecture = lectures_collection.find_one({
        "lecture_id": lecture_id,
        "status": "active"
    })

    if not lecture:
        return None

    # Check whether attendance is already marked
    # Verify that the student is enrolled in this classroom
    from .database import enrollments_collection

    enrollment = enrollments_collection.find_one({
        "student_id": student_id,
        "classroom_id": lecture["classroom_id"],
        "is_active": True
    })

    if not enrollment:
        return None

    attendance = {
        "attendance_id": str(uuid4()),
        "student_id": student_id,
        "lecture_id": lecture_id,
        "classroom_id": lecture["classroom_id"],
        "status": "present",
        "marked_at": datetime.now(timezone.utc),
        "source": "qr_code"
    }

    try:
        result = attendance_collection.update_one(
            {
                "student_id": student_id,
                "lecture_id": lecture_id,
            },
            {
                "$setOnInsert": attendance,
            },
            upsert=True,
        )
    except Exception as error:
        logger.exception("Atomic attendance write failed: %s", type(error).__name__)
        return None

    if result.upserted_id is None:
        return None

    return attendance
