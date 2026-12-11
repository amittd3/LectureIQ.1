from config.mongodb import db


def get_collection(collection_name):
    """
    Return a MongoDB collection by name.
    """
    return db[collection_name]


# Main application collections
classrooms_collection = get_collection("classrooms")
timetables_collection = get_collection("timetables")
lectures_collection = get_collection("lectures")
students_collection = get_collection("students")
enrollments_collection = get_collection("enrollments")
attendance_collection = get_collection("attendance")
qr_sessions_collection = get_collection("qr_sessions")
substitute_requests_collection = get_collection("substitute_requests")
alerts_collection = get_collection("alerts")
audit_logs_collection = get_collection("audit_logs")


def initialize_mongodb_indexes():
    """
    Create application indexes once during Django startup.
    MongoDB availability failures are reported and do not block Django startup.
    """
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
        return True
    except Exception as error:
        return error
