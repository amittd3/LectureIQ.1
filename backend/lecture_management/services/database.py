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
