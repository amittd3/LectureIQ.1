from datetime import datetime, timezone
from uuid import uuid4

from .database import enrollments_collection
from .student_service import get_student_by_id
from .database import classrooms_collection


def enroll_student(student_id, classroom_id):
    student = get_student_by_id(student_id)

    if not student:
        return None

    classroom = classrooms_collection.find_one({
        "classroom_id": classroom_id,
        "is_active": True
    })

    if not classroom:
        return None

    existing_enrollment = enrollments_collection.find_one({
        "student_id": student_id,
        "classroom_id": classroom_id,
        "is_active": True
    })

    if existing_enrollment:
        return None

    enrollment = {
        "enrollment_id": str(uuid4()),
        "student_id": student_id,
        "classroom_id": classroom_id,
        "is_active": True,
        "enrolled_at": datetime.now(timezone.utc),
    }

    result = enrollments_collection.insert_one(enrollment)
    enrollment["_id"] = str(result.inserted_id)

    return enrollment