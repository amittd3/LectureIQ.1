from datetime import datetime, timezone
from uuid import uuid4

from .database import students_collection


def create_student(
    full_name,
    email,
    roll_number,
    department
):
    existing_student = students_collection.find_one({
        "$or": [
            {"email": email},
            {"roll_number": roll_number}
        ]
    })

    if existing_student:
        return None

    student = {
        "student_id": str(uuid4()),
        "full_name": full_name,
        "email": email.lower().strip(),
        "roll_number": roll_number.strip(),
        "department": department,
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
    }

    result = students_collection.insert_one(student)

    student["_id"] = str(result.inserted_id)

    return student


def get_student_by_id(student_id):
    student = students_collection.find_one(
        {
            "student_id": student_id,
            "is_active": True
        },
        {
            "_id": 0
        }
    )

    return student