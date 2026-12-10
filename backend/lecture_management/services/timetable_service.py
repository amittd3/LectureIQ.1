from datetime import datetime, timezone
from uuid import uuid4

from .database import timetables_collection


def create_timetable(
    classroom_id,
    teacher_id,
    subject,
    start_time,
    end_time,
    days
):
    timetable = {
        "timetable_id": str(uuid4()),
        "classroom_id": classroom_id,
        "teacher_id": str(teacher_id),
        "subject": subject,
        "start_time": start_time,
        "end_time": end_time,
        "days": days,
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
    }

    result = timetables_collection.insert_one(timetable)

    timetable["_id"] = str(result.inserted_id)

    return timetable
def get_teacher_timetables(teacher_id):
    timetables = timetables_collection.find(
        {
            "teacher_id": str(teacher_id),
            "is_active": True
        },
        {
            "_id": 0
        }
    )

    return list(timetables)