from datetime import datetime, timezone
from uuid import uuid4

from .database import lectures_collection, timetables_collection


def start_lecture(timetable_id, teacher_id):
    timetable = timetables_collection.find_one({
        "timetable_id": timetable_id,
        "teacher_id": str(teacher_id),
        "is_active": True
    })

    if not timetable:
        return None

    active_lecture = lectures_collection.find_one({
        "timetable_id": timetable_id,
        "status": "active"
    })

    if active_lecture:
        return None

    lecture = {
        "lecture_id": str(uuid4()),
        "timetable_id": timetable_id,
        "classroom_id": timetable["classroom_id"],
        "scheduled_teacher_id": str(teacher_id),
        "conducting_teacher_id": str(teacher_id),
        "subject": timetable["subject"],
        "status": "active",
        "start_time": datetime.now(timezone.utc),
        "end_time": None,
        "actual_duration_minutes": None,
        "created_at": datetime.now(timezone.utc),
    }

    lectures_collection.insert_one(lecture)

    return lecture
from datetime import datetime, timezone

def end_lecture(lecture_id, teacher_id):
    lecture = lectures_collection.find_one({
        "lecture_id": lecture_id,
        "conducting_teacher_id": str(teacher_id),
        "status": "active"
    })

    if not lecture:
        return None

    end_time = datetime.now(timezone.utc)

    duration = round(
        (end_time - lecture["start_time"]).total_seconds() / 60,
        2
    )

    lectures_collection.update_one(
        {"lecture_id": lecture_id},
        {
            "$set": {
                "status": "completed",
                "end_time": end_time,
                "actual_duration_minutes": duration
            }
        }
    )

    lecture["status"] = "completed"
    lecture["end_time"] = end_time
    lecture["actual_duration_minutes"] = duration

    return lecture