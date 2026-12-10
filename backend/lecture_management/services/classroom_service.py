from datetime import datetime, timezone
from uuid import uuid4

from .database import classrooms_collection


def create_classroom(room_name, building, capacity):
    classroom = {
        "classroom_id": str(uuid4()),
        "room_name": room_name,
        "building": building,
        "capacity": capacity,
        "qr_token": str(uuid4()),
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
    }

    result = classrooms_collection.insert_one(classroom)

    classroom["_id"] = str(result.inserted_id)

    return classroom
def get_all_classrooms():
    classrooms = classrooms_collection.find(
        {"is_active": True},
        {"_id": 0, "qr_token": 0}
    )

    return list(classrooms)
def get_classroom_by_id(classroom_id):
    classroom = classrooms_collection.find_one(
        {
            "classroom_id": classroom_id,
            "is_active": True
        },
        {
            "_id": 0,
            "qr_token": 0
        }
    )

    return classroom