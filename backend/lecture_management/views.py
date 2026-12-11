import csv
import io
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from django.http import HttpResponse
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from .services.database import (
    alerts_collection,
    attendance_collection,
    classrooms_collection,
    enrollments_collection,
    lectures_collection,
    students_collection,
    substitute_requests_collection,
    timetables_collection,
)
from .services.attendance_service import mark_attendance
from .services.qr_service import create_qr_session, validate_qr_token
from .services.lecture_service import end_lecture


def json_safe(value):
    if isinstance(value, dict):
        return {key: json_safe(item) for key, item in value.items()}
    if isinstance(value, list):
        return [json_safe(item) for item in value]
    if isinstance(value, datetime):
        return value.isoformat()
    if hasattr(value, "__str__") and value.__class__.__name__ == "ObjectId":
        return str(value)
    return value


def require_role(request, *roles):
    return request.user.is_authenticated and request.user.role in roles


def serialize(document):
    if not document:
        return None
    document = dict(document)
    document.pop("_id", None)
    return json_safe(document)


def get_user_student_id(user):
    student = students_collection.find_one({
        "$or": [
            {"user_id": str(user.id)},
            {"email": user.email.lower()},
        ],
        "is_active": True,
    })
    return student["student_id"] if student else None


class ClassroomListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response([serialize(row) for row in classrooms_collection.find(
            {"is_active": True},
            {"qr_token": 0, "_id": 0},
        ).sort("room_name", 1)])

    def post(self, request):
        if not require_role(request, "admin", "teacher"):
            return Response({"detail": "Only administrators or teachers can create classrooms."}, status=403)
        room_name = str(request.data.get("room_name", "")).strip()
        building = str(request.data.get("building", "")).strip()
        try:
            capacity = int(request.data.get("capacity", 0))
        except (TypeError, ValueError):
            capacity = 0
        if not room_name or not building or capacity < 1:
            return Response({"detail": "Room name, building, and a positive capacity are required."}, status=400)
        existing = classrooms_collection.find_one({"room_name": room_name, "building": building, "is_active": True})
        if existing:
            return Response({"detail": "A classroom with that name already exists in this building."}, status=409)
        classroom = {
            "classroom_id": str(uuid4()),
            "room_name": room_name,
            "building": building,
            "capacity": capacity,
            "qr_token": str(uuid4()),
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
        }
        classrooms_collection.insert_one(classroom)
        return Response(serialize({key: value for key, value in classroom.items() if key != "qr_token"}), status=201)


class ClassroomDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, classroom_id):
        if not require_role(request, "admin"):
            return Response({"detail": "Administrator access required."}, status=403)
        changes = {}
        for field in ("room_name", "building", "capacity", "is_active"):
            if field in request.data:
                changes[field] = request.data[field]
        if "capacity" in changes:
            try:
                changes["capacity"] = int(changes["capacity"])
            except (TypeError, ValueError):
                return Response({"detail": "Capacity must be a positive integer."}, status=400)
            if changes["capacity"] < 1:
                return Response({"detail": "Capacity must be a positive integer."}, status=400)
        result = classrooms_collection.find_one_and_update(
            {"classroom_id": classroom_id},
            {"$set": changes},
            projection={"qr_token": 0, "_id": 0},
            return_document=True,
        )
        if not result:
            return Response({"detail": "Classroom not found."}, status=404)
        return Response(serialize(result))

    def delete(self, request, classroom_id):
        if not require_role(request, "admin"):
            return Response({"detail": "Administrator access required."}, status=403)
        result = classrooms_collection.update_one(
            {"classroom_id": classroom_id, "is_active": True},
            {"$set": {"is_active": False, "deactivated_at": datetime.now(timezone.utc)}},
        )
        if not result.modified_count:
            return Response({"detail": "Classroom not found or already inactive."}, status=404)
        return Response(status=204)


class ClassroomQRVerifyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not require_role(request, "teacher", "admin"):
            return Response({"detail": "Only teachers or administrators can verify classroom QR codes."}, status=403)
        qr_token = str(request.data.get("qr_token", "")).strip()
        timetable_id = str(request.data.get("timetable_id", "")).strip()
        if not qr_token or not timetable_id:
            return Response({"detail": "QR token and timetable ID are required."}, status=400)
        timetable = timetables_collection.find_one({"timetable_id": timetable_id, "is_active": True})
        if not timetable:
            return Response({"detail": "Scheduled lecture not found."}, status=404)
        if str(timetable["teacher_id"]) != str(request.user.id):
            return Response({"detail": "You are not authorized for this scheduled lecture."}, status=403)
        classroom = classrooms_collection.find_one({
            "classroom_id": timetable["classroom_id"],
            "qr_token": qr_token,
            "is_active": True,
        })
        if not classroom:
            return Response({"detail": "QR code does not match the scheduled classroom."}, status=400)
        return Response({
            "verified": True,
            "classroom": serialize({key: value for key, value in classroom.items() if key != "qr_token"}),
            "timetable": serialize(timetable),
        })


class TimetableListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = {"is_active": True}
        if request.user.role == "teacher":
            query["teacher_id"] = str(request.user.id)
        classroom_id = request.query_params.get("classroom_id")
        if classroom_id:
            query["classroom_id"] = classroom_id
        return Response([serialize(row) for row in timetables_collection.find(query, {"_id": 0}).sort("start_time", 1)])

    def post(self, request):
        if not require_role(request, "admin"):
            return Response({"detail": "Administrator access required."}, status=403)
        teacher_id = str(request.data.get("teacher_id", "")).strip()
        classroom_id = str(request.data.get("classroom_id", "")).strip()
        subject = str(request.data.get("subject", "")).strip()
        days = request.data.get("days", [])
        start_time = str(request.data.get("start_time", "")).strip()
        end_time = str(request.data.get("end_time", "")).strip()
        if not all((teacher_id, classroom_id, subject, start_time, end_time)) or not isinstance(days, list) or not days:
            return Response({"detail": "Teacher, classroom, subject, days, start time, and end time are required."}, status=400)
        if not User.objects.filter(id=teacher_id, role="teacher", is_active=True).exists():
            return Response({"detail": "Teacher not found."}, status=400)
        if not classrooms_collection.find_one({"classroom_id": classroom_id, "is_active": True}):
            return Response({"detail": "Classroom not found."}, status=400)
        for day in days:
            conflict = timetables_collection.find_one({
                "is_active": True,
                "teacher_id": teacher_id,
                "days": day,
                "start_time": {"$lt": end_time},
                "end_time": {"$gt": start_time},
            })
            if conflict:
                return Response({"detail": f"Scheduling conflict for {day}."}, status=409)
        timetable = {
            "timetable_id": str(uuid4()),
            "classroom_id": classroom_id,
            "teacher_id": teacher_id,
            "subject": subject,
            "start_time": start_time,
            "end_time": end_time,
            "days": days,
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
        }
        timetables_collection.insert_one(timetable)
        return Response(serialize(timetable), status=201)


class StudentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not require_role(request, "admin", "teacher"):
            student_id = get_user_student_id(request.user)
            if not student_id:
                return Response([], status=200)
            row = students_collection.find_one({"student_id": student_id, "is_active": True}, {"_id": 0})
            return Response([serialize(row)] if row else [])
        return Response([serialize(row) for row in students_collection.find({"is_active": True}, {"_id": 0}).sort("full_name", 1)])

    def post(self, request):
        if not require_role(request, "admin"):
            return Response({"detail": "Administrator access required."}, status=403)
        full_name = str(request.data.get("full_name", "")).strip()
        email = str(request.data.get("email", "")).strip().lower()
        roll_number = str(request.data.get("roll_number", "")).strip()
        department = str(request.data.get("department", "")).strip()
        if not all((full_name, email, roll_number)):
            return Response({"detail": "Full name, email, and roll number are required."}, status=400)
        if students_collection.find_one({"$or": [{"email": email}, {"roll_number": roll_number}], "is_active": True}):
            return Response({"detail": "A student with that email or roll number already exists."}, status=409)
        student = {
            "student_id": str(uuid4()),
            "full_name": full_name,
            "email": email,
            "roll_number": roll_number,
            "department": department,
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
        }
        students_collection.insert_one(student)
        return Response(serialize(student), status=201)


class EnrollmentView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = {"is_active": True}
        if request.user.role == "student":
            student_id = get_user_student_id(request.user)
            if not student_id:
                return Response([])
            query["student_id"] = student_id
        student_id = request.query_params.get("student_id")
        classroom_id = request.query_params.get("classroom_id")
        if student_id:
            query["student_id"] = student_id
        if classroom_id:
            query["classroom_id"] = classroom_id
        return Response([serialize(row) for row in enrollments_collection.find(query, {"_id": 0}).sort("enrolled_at", -1)])

    def post(self, request):
        if not require_role(request, "admin"):
            return Response({"detail": "Administrator access required."}, status=403)
        student_id = str(request.data.get("student_id", "")).strip()
        classroom_id = str(request.data.get("classroom_id", "")).strip()
        if not student_id or not classroom_id:
            return Response({"detail": "Student and classroom IDs are required."}, status=400)
        if not students_collection.find_one({"student_id": student_id, "is_active": True}) or not classrooms_collection.find_one({"classroom_id": classroom_id, "is_active": True}):
            return Response({"detail": "Student or classroom not found."}, status=404)
        existing = enrollments_collection.find_one({"student_id": student_id, "classroom_id": classroom_id, "is_active": True})
        if existing:
            return Response({"detail": "Student is already enrolled in this classroom."}, status=409)
        enrollment = {
            "enrollment_id": str(uuid4()),
            "student_id": student_id,
            "classroom_id": classroom_id,
            "is_active": True,
            "enrolled_at": datetime.now(timezone.utc),
        }
        enrollments_collection.insert_one(enrollment)
        return Response(serialize(enrollment), status=201)


class LectureListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = {}
        if request.user.role == "teacher":
            query["$or"] = [
                {"scheduled_teacher_id": str(request.user.id)},
                {"conducting_teacher_id": str(request.user.id)},
            ]
        elif request.user.role == "student":
            student_id = get_user_student_id(request.user)
            classroom_ids = [
                row["classroom_id"]
                for row in enrollments_collection.find(
                    {"student_id": student_id, "is_active": True},
                    {"classroom_id": 1, "_id": 0},
                )
            ] if student_id else []
            query["classroom_id"] = {"$in": classroom_ids}
        status_filter = request.query_params.get("status")
        if status_filter:
            query["status"] = status_filter
        return Response([
            serialize(row)
            for row in lectures_collection.find(query, {"_id": 0}).sort("start_time", -1).limit(200)
        ])


class LectureDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, lecture_id):
        lecture = lectures_collection.find_one({"lecture_id": lecture_id}, {"_id": 0})
        if not lecture:
            return Response({"detail": "Lecture not found."}, status=404)
        if request.user.role == "teacher" and str(request.user.id) not in (
            lecture.get("scheduled_teacher_id"),
            lecture.get("conducting_teacher_id"),
        ):
            return Response({"detail": "You are not authorized to view this lecture."}, status=403)
        if request.user.role == "student":
            student_id = get_user_student_id(request.user)
            if not student_id or not enrollments_collection.find_one({
                "student_id": student_id,
                "classroom_id": lecture["classroom_id"],
                "is_active": True,
            }):
                return Response({"detail": "You are not enrolled in this lecture."}, status=403)
        count = attendance_collection.count_documents({"lecture_id": lecture_id, "status": "present"})
        result = serialize(lecture)
        result["live_attendance_count"] = count
        return Response(result)


class LectureStartView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not require_role(request, "teacher"):
            return Response({"detail": "Teacher access required."}, status=403)
        timetable_id = str(request.data.get("timetable_id", "")).strip()
        qr_token = str(request.data.get("qr_token", "")).strip()
        if not timetable_id or not qr_token:
            return Response({"detail": "Timetable ID and permanent classroom QR token are required."}, status=400)
        timetable = timetables_collection.find_one({"timetable_id": timetable_id, "is_active": True})
        if not timetable:
            return Response({"detail": "Scheduled lecture not found."}, status=404)
        if timetable["teacher_id"] != str(request.user.id):
            return Response({"detail": "You are not authorized to conduct this scheduled lecture."}, status=403)
        classroom = classrooms_collection.find_one({
            "classroom_id": timetable["classroom_id"],
            "qr_token": qr_token,
            "is_active": True,
        })
        if not classroom:
            return Response({"detail": "Permanent QR does not match the assigned classroom."}, status=400)
        if lectures_collection.find_one({"timetable_id": timetable_id, "status": "active"}):
            return Response({"detail": "An active lecture already exists for this timetable."}, status=409)
        lecture = {
            "lecture_id": str(uuid4()),
            "timetable_id": timetable_id,
            "classroom_id": timetable["classroom_id"],
            "scheduled_teacher_id": timetable["teacher_id"],
            "conducting_teacher_id": str(request.user.id),
            "subject": timetable["subject"],
            "status": "active",
            "scheduled_start": timetable.get("start_time"),
            "scheduled_end": timetable.get("end_time"),
            "start_time": datetime.now(timezone.utc),
            "end_time": None,
            "actual_duration_minutes": None,
            "created_at": datetime.now(timezone.utc),
        }
        lectures_collection.insert_one(lecture)
        alerts_collection.update_many(
            {"timetable_id": timetable_id, "status": "open"},
            {"$set": {"status": "resolved", "resolved_at": datetime.now(timezone.utc), "resolution": "lecture_started"}},
        )
        return Response(serialize(lecture), status=201)


class LectureEndView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, lecture_id):
        if not require_role(request, "teacher", "admin"):
            return Response({"detail": "Teacher or administrator access required."}, status=403)
        lecture = lectures_collection.find_one({"lecture_id": lecture_id, "status": "active"})
        if not lecture:
            return Response({"detail": "Active lecture not found."}, status=404)
        if request.user.role == "teacher" and lecture["conducting_teacher_id"] != str(request.user.id):
            return Response({"detail": "You are not authorized to end this lecture."}, status=403)
        result = end_lecture(lecture_id, lecture["conducting_teacher_id"])
        if not result:
            return Response({"detail": "Lecture could not be ended."}, status=400)
        return Response(serialize(result))


class QRSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, lecture_id):
        if not require_role(request, "teacher", "admin"):
            return Response({"detail": "Only the conducting teacher or an administrator can view QR sessions."}, status=403)
        lecture = lectures_collection.find_one({"lecture_id": lecture_id, "status": "active"})
        if not lecture:
            return Response({"detail": "Active lecture not found."}, status=404)
        if request.user.role == "teacher" and lecture["conducting_teacher_id"] != str(request.user.id):
            return Response({"detail": "You are not authorized for this lecture."}, status=403)
        session = create_qr_session(lecture_id, lecture["conducting_teacher_id"])
        if not session:
            return Response({"detail": "Unable to generate a rotating attendance QR."}, status=400)
        return Response({
            "token": session["token"],
            "expires_at": json_safe(session["expires_at"]),
            "lecture_id": lecture_id,
            "rotation_seconds": 15,
        })


class AttendanceMarkView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not require_role(request, "student"):
            return Response({"detail": "Only students can mark their own attendance."}, status=403)
        student_id = get_user_student_id(request.user)
        lecture_id = str(request.data.get("lecture_id", "")).strip()
        token = str(request.data.get("token", "")).strip()
        if not student_id:
            return Response({"detail": "No student record is linked to this account."}, status=400)
        if not lecture_id or not token:
            return Response({"detail": "Lecture ID and QR token are required."}, status=400)
        if not validate_qr_token(token, lecture_id):
            return Response({"detail": "Invalid, expired, or previously invalidated QR token."}, status=400)
        attendance = mark_attendance(student_id, lecture_id)
        if not attendance:
            return Response({"detail": "Attendance could not be marked. Verify enrollment and duplicate status."}, status=409)
        return Response(serialize(attendance), status=201)


class AttendanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = {}
        lecture_id = request.query_params.get("lecture_id")
        student_id = request.query_params.get("student_id")
        if lecture_id:
            query["lecture_id"] = lecture_id
        if request.user.role == "student":
            linked_id = get_user_student_id(request.user)
            if not linked_id:
                return Response([])
            query["student_id"] = linked_id
        elif student_id:
            if not require_role(request, "admin", "teacher"):
                return Response({"detail": "Access denied."}, status=403)
            query["student_id"] = student_id
        rows = [serialize(row) for row in attendance_collection.find(query, {"_id": 0}).sort("marked_at", -1).limit(500)]
        return Response(rows)

    def patch(self, request):
        if not require_role(request, "admin"):
            return Response({"detail": "Only administrators can correct attendance."}, status=403)
        attendance_id = str(request.data.get("attendance_id", "")).strip()
        status_value = str(request.data.get("status", "")).strip().lower()
        reason = str(request.data.get("reason", "")).strip()
        if status_value not in ("present", "absent", "late"):
            return Response({"detail": "Status must be present, absent, or late."}, status=400)
        if not attendance_id or not reason:
            return Response({"detail": "Attendance ID and correction reason are required."}, status=400)
        attendance = attendance_collection.find_one({"attendance_id": attendance_id})
        if not attendance:
            return Response({"detail": "Attendance record not found."}, status=404)
        audit = {
            "audit_id": str(uuid4()),
            "action": "attendance_corrected",
            "attendance_id": attendance_id,
            "old_status": attendance.get("status"),
            "new_status": status_value,
            "reason": reason,
            "actor_id": str(request.user.id),
            "created_at": datetime.now(timezone.utc),
        }
        attendance_collection.update_one(
            {"attendance_id": attendance_id},
            {"$set": {"status": status_value, "corrected_at": datetime.now(timezone.utc), "corrected_by": str(request.user.id)}},
        )
        from .services.database import audit_logs_collection
        audit_logs_collection.insert_one(audit)
        return Response({"attendance_id": attendance_id, "status": status_value, "audit": serialize(audit)})


class AlertView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not require_role(request, "teacher", "admin"):
            return Response({"detail": "Only teachers and administrators can view lecture alerts."}, status=403)
        query = {}
        if request.user.role == "teacher":
            query["teacher_id"] = str(request.user.id)
        status_filter = request.query_params.get("status")
        if status_filter:
            query["status"] = status_filter
        return Response([serialize(row) for row in alerts_collection.find(query, {"_id": 0}).sort("scheduled_start", -1)])

    def post(self, request):
        if not require_role(request, "admin", "teacher"):
            return Response({"detail": "Teacher or administrator access required."}, status=403)
        now = datetime.now(timezone.utc)
        created = 0
        for timetable in timetables_collection.find({"is_active": True}):
            if request.user.role == "teacher" and timetable["teacher_id"] != str(request.user.id):
                continue
            scheduled = datetime.strptime(timetable["start_time"], "%H:%M").time()
            expected = datetime.combine(now.date(), scheduled, tzinfo=timezone.utc)
            if now < expected + timedelta(minutes=10):
                continue
            if lectures_collection.find_one({
                "timetable_id": timetable["timetable_id"],
                "status": {"$in": ["active", "completed"]},
                "start_time": {"$gte": datetime.combine(now.date(), datetime.min.time(), tzinfo=timezone.utc)},
            }):
                continue
            if alerts_collection.find_one({"timetable_id": timetable["timetable_id"], "status": "open"}):
                continue
            alerts_collection.insert_one({
                "alert_id": str(uuid4()),
                "timetable_id": timetable["timetable_id"],
                "teacher_id": timetable["teacher_id"],
                "subject": timetable["subject"],
                "classroom_id": timetable["classroom_id"],
                "scheduled_start": timetable["start_time"],
                "status": "open",
                "created_at": now,
            })
            created += 1
        return Response({"created": created})


class SubstituteRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not require_role(request, "teacher", "admin"):
            return Response({"detail": "Teacher or administrator access required."}, status=403)
        query = {}
        if request.user.role == "teacher":
            query["$or"] = [
                {"original_teacher_id": str(request.user.id)},
                {"substitute_teacher_id": str(request.user.id)},
            ]
        lecture_id = request.query_params.get("lecture_id")
        if lecture_id:
            query["lecture_id"] = lecture_id
        return Response([serialize(row) for row in substitute_requests_collection.find(query, {"_id": 0}).sort("created_at", -1)])

    def post(self, request):
        if not require_role(request, "teacher"):
            return Response({"detail": "Teacher access required."}, status=403)
        lecture_id = str(request.data.get("lecture_id", "")).strip()
        substitute_id = str(request.data.get("substitute_teacher_id", "")).strip()
        reason = str(request.data.get("reason", "")).strip()
        lecture = lectures_collection.find_one({"lecture_id": lecture_id})
        substitute = User.objects.filter(id=substitute_id, role="teacher", is_active=True).first()
        if not lecture or lecture["scheduled_teacher_id"] != str(request.user.id):
            return Response({"detail": "You can only request a substitute for your own lecture."}, status=403)
        if not substitute:
            return Response({"detail": "Eligible substitute teacher not found."}, status=400)
        timetable = timetables_collection.find_one({"timetable_id": lecture["timetable_id"], "is_active": True})
        conflict = timetables_collection.find_one({
            "teacher_id": substitute_id,
            "is_active": True,
            "days": {"$in": timetable.get("days", [])},
            "start_time": {"$lt": timetable["end_time"]},
            "end_time": {"$gt": timetable["start_time"]},
        })
        if conflict:
            return Response({"detail": "The substitute teacher has a timetable conflict."}, status=409)
        request_doc = {
            "request_id": str(uuid4()),
            "lecture_id": lecture_id,
            "timetable_id": lecture["timetable_id"],
            "original_teacher_id": str(request.user.id),
            "substitute_teacher_id": substitute_id,
            "reason": reason,
            "status": "pending",
            "history": [{
                "status": "pending",
                "actor_id": str(request.user.id),
                "created_at": datetime.now(timezone.utc),
            }],
            "created_at": datetime.now(timezone.utc),
        }
        substitute_requests_collection.insert_one(request_doc)
        return Response(serialize(request_doc), status=201)

    def patch(self, request, request_id):
        action = str(request.data.get("action", "")).strip().lower()

        if action == "authorize":
            if not require_role(request, "admin"):
                return Response({"detail": "Administrator authorization required."}, status=403)
            request_doc = substitute_requests_collection.find_one({
                "request_id": request_id,
                "status": "accepted_pending_authorization",
            })
            if not request_doc:
                return Response({"detail": "Accepted substitute request not found."}, status=404)
            now = datetime.now(timezone.utc)
            lectures_collection.update_one(
                {"lecture_id": request_doc["lecture_id"]},
                {"$set": {
                    "conducting_teacher_id": request_doc["substitute_teacher_id"],
                    "substitute_authorized": True,
                    "substitute_authorized_by": str(request.user.id),
                    "substitute_authorized_at": now,
                }},
            )
            history = request_doc.get("history", [])
            history.append({
                "status": "authorized",
                "actor_id": str(request.user.id),
                "created_at": now,
            })
            substitute_requests_collection.update_one(
                {"request_id": request_id},
                {"$set": {"status": "authorized", "history": history, "authorized_at": now}},
            )
            return Response({"request_id": request_id, "status": "authorized"})

        if not require_role(request, "teacher"):
            return Response({"detail": "Teacher access required."}, status=403)
        decision = str(request.data.get("decision", "")).strip().lower()
        if decision not in ("accepted", "declined"):
            return Response({"detail": "Decision must be accepted or declined."}, status=400)
        request_doc = substitute_requests_collection.find_one({"request_id": request_id, "status": "pending"})
        if not request_doc:
            return Response({"detail": "Pending substitute request not found."}, status=404)
        if request_doc["substitute_teacher_id"] != str(request.user.id):
            return Response({"detail": "This request was not assigned to you."}, status=403)
        now = datetime.now(timezone.utc)
        if decision == "accepted":
            final_status = "accepted_pending_authorization"
        else:
            final_status = "declined"
        history = request_doc.get("history", [])
        history.append({"status": final_status, "actor_id": str(request.user.id), "created_at": now})
        substitute_requests_collection.update_one(
            {"request_id": request_id},
            {"$set": {"status": final_status, "history": history, "decided_at": now}},
        )
        return Response({"request_id": request_id, "status": final_status})


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        role = request.user.role
        if role == "teacher":
            lecture_query = {"$or": [
                {"scheduled_teacher_id": str(request.user.id)},
                {"conducting_teacher_id": str(request.user.id)},
            ]}
            timetable_count = timetables_collection.count_documents({"teacher_id": str(request.user.id), "is_active": True})
            lecture_ids = [row["lecture_id"] for row in lectures_collection.find(lecture_query, {"lecture_id": 1, "_id": 0})]
            return Response({
                "role": role,
                "timetable_count": timetable_count,
                "active_lectures": lectures_collection.count_documents({**lecture_query, "status": "active"}),
                "completed_lectures": lectures_collection.count_documents({**lecture_query, "status": "completed"}),
                "attendance_records": attendance_collection.count_documents({"lecture_id": {"$in": lecture_ids}}),
                "open_alerts": alerts_collection.count_documents({"teacher_id": str(request.user.id), "status": "open"}),
                "pending_substitutes": substitute_requests_collection.count_documents({"substitute_teacher_id": str(request.user.id), "status": "pending"}),
            })
        if role == "student":
            student_id = get_user_student_id(request.user)
            enrollment_count = enrollments_collection.count_documents({"student_id": student_id, "is_active": True}) if student_id else 0
            records = list(attendance_collection.find({"student_id": student_id}, {"status": 1, "_id": 0})) if student_id else []
            present = sum(row.get("status") == "present" for row in records)
            return Response({
                "role": role,
                "enrollment_count": enrollment_count,
                "attendance_records": len(records),
                "attendance_percentage": round((present / len(records) * 100), 2) if records else 0,
            })
        return Response({
            "role": role,
            "teacher_count": User.objects.filter(role="teacher", is_active=True).count(),
            "student_count": User.objects.filter(role="student", is_active=True).count(),
            "classroom_count": classrooms_collection.count_documents({"is_active": True}),
            "active_lectures": lectures_collection.count_documents({"status": "active"}),
            "attendance_records": attendance_collection.count_documents({}),
            "open_alerts": alerts_collection.count_documents({"status": "open"}),
        })


class AnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        lecture_query = {}
        attendance_query = {}
        if request.user.role == "teacher":
            lecture_query["$or"] = [
                {"scheduled_teacher_id": str(request.user.id)},
                {"conducting_teacher_id": str(request.user.id)},
            ]
            lecture_ids = [row["lecture_id"] for row in lectures_collection.find(lecture_query, {"lecture_id": 1, "_id": 0})]
            attendance_query["lecture_id"] = {"$in": lecture_ids}
        elif request.user.role == "student":
            student_id = get_user_student_id(request.user)
            attendance_query["student_id"] = student_id
            lecture_ids = [
                row["lecture_id"]
                for row in lectures_collection.find(
                    {"classroom_id": {"$in": [
                        enrollment["classroom_id"]
                        for enrollment in enrollments_collection.find(
                            {"student_id": student_id, "is_active": True},
                            {"classroom_id": 1, "_id": 0},
                        )
                    ]}},
                    {"lecture_id": 1, "_id": 0},
                )
            ]
            attendance_query["lecture_id"] = {"$in": lecture_ids}

        lectures = list(lectures_collection.find(lecture_query, {"_id": 0}))
        attendance = list(attendance_collection.find(attendance_query, {"_id": 0}))
        present = sum(row.get("status") == "present" for row in attendance)
        total = len(attendance)
        overall = round((present / total * 100), 2) if total else 0

        subject_groups = {}
        for row in attendance:
            lecture = lectures_collection.find_one({"lecture_id": row["lecture_id"]}, {"subject": 1, "_id": 0})
            name = lecture["subject"] if lecture else "Unknown"
            group = subject_groups.setdefault(name, {"total": 0, "present": 0})
            group["total"] += 1
            if row.get("status") == "present":
                group["present"] += 1
        subject_wise = [
            {
                "subject": name,
                "attendance_percentage": round((values["present"] / values["total"] * 100), 2) if values["total"] else 0,
                "total": values["total"],
            }
            for name, values in sorted(subject_groups.items())
        ]

        health_scores = []
        anomalies = []
        durations = [
            row["actual_duration_minutes"]
            for row in lectures
            if isinstance(row.get("actual_duration_minutes"), (int, float))
        ]
        durations.sort()
        for lecture in lectures:
            if lecture.get("status") != "completed":
                continue
            lecture_attendance = [
                row for row in attendance if row["lecture_id"] == lecture["lecture_id"]
            ]
            lecture_present = sum(row.get("status") == "present" for row in lecture_attendance)
            attendance_pct = round((lecture_present / len(lecture_attendance) * 100), 2) if lecture_attendance else 0
            punctuality = 100
            scheduled_start = lecture.get("scheduled_start")
            actual_start = lecture.get("start_time")
            if isinstance(scheduled_start, str) and isinstance(actual_start, datetime):
                try:
                    scheduled_time = datetime.strptime(scheduled_start, "%H:%M").time()
                    actual_minutes = actual_start.hour * 60 + actual_start.minute
                    scheduled_minutes = scheduled_time.hour * 60 + scheduled_time.minute
                    delay = max(actual_minutes - scheduled_minutes, 0)
                    punctuality = max(0, 100 - delay * 5)
                except ValueError:
                    punctuality = 100
            duration_score = 100
            scheduled_end = lecture.get("scheduled_end")
            actual_duration = lecture.get("actual_duration_minutes")
            if isinstance(scheduled_start, str) and isinstance(scheduled_end, str) and isinstance(actual_duration, (int, float)):
                start = datetime.strptime(scheduled_start, "%H:%M")
                end = datetime.strptime(scheduled_end, "%H:%M")
                scheduled_duration = (end - start).total_seconds() / 60
                if scheduled_duration > 0:
                    ratio = actual_duration / scheduled_duration
                    duration_score = round(max(0, 100 - abs(1 - ratio) * 100), 2)
            health = round(punctuality * 0.35 + duration_score * 0.35 + min(attendance_pct, 100) * 0.30, 2)
            health_scores.append({
                "lecture_id": lecture["lecture_id"],
                "subject": lecture.get("subject"),
                "score": health,
                "components": {
                    "punctuality": punctuality,
                    "duration": duration_score,
                    "attendance": attendance_pct,
                },
                "explanation": "Weighted: 35% punctuality, 35% scheduled-duration comparison, and 30% attendance percentage.",
            })

            if durations and len(durations) >= 5 and isinstance(actual_duration, (int, float)):
                median = durations[len(durations) // 2]
                if actual_duration < median * 0.6:
                    anomalies.append({
                        "type": "lecture_duration",
                        "lecture_id": lecture["lecture_id"],
                        "reason": "Actual duration is unusually short compared with the historical median.",
                        "median_minutes": median,
                        "actual_minutes": actual_duration,
                    })
            if lecture_attendance and len(lecture_attendance) >= 5 and attendance_pct < 60:
                anomalies.append({
                    "type": "attendance",
                    "lecture_id": lecture["lecture_id"],
                    "reason": "Attendance percentage is unusually low relative to a sufficient lecture check-in sample.",
                    "attendance_percentage": attendance_pct,
                })

        if len(durations) < 5:
            anomaly_status = "insufficient historical duration data"
        else:
            anomaly_status = "analysis_available"

        return Response({
            "overall_attendance_percentage": overall,
            "completed_lectures": sum(row.get("status") == "completed" for row in lectures),
            "active_lectures": sum(row.get("status") == "active" for row in lectures),
            "delayed_lectures": alerts_collection.count_documents({
                "status": "open",
                **({"teacher_id": str(request.user.id)} if request.user.role == "teacher" else {}),
            }),
            "subject_wise": subject_wise,
            "lecture_health_scores": health_scores,
            "anomalies": anomalies,
            "anomaly_status": anomaly_status,
            "health_score_disclaimer": "This is an explainable operational summary, not an objective measure of teaching quality.",
        })


class ReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        format_name = str(request.query_params.get("format", "csv")).lower()
        lecture_id = request.query_params.get("lecture_id")
        query = {}
        if lecture_id:
            query["lecture_id"] = lecture_id
        if request.user.role == "teacher":
            lecture_ids = [
                row["lecture_id"]
                for row in lectures_collection.find({
                    "$or": [
                        {"scheduled_teacher_id": str(request.user.id)},
                        {"conducting_teacher_id": str(request.user.id)},
                    ]
                }, {"lecture_id": 1, "_id": 0})
            ]
            query["lecture_id"] = {"$in": lecture_ids}
        elif request.user.role == "student":
            student_id = get_user_student_id(request.user)
            query["student_id"] = student_id
        rows = list(attendance_collection.find(query, {"_id": 0}).sort("marked_at", -1).limit(5000))
        fieldnames = ["attendance_id", "lecture_id", "student_id", "classroom_id", "status", "marked_at", "source"]

        if format_name == "xlsx":
            try:
                from openpyxl import Workbook
            except ImportError:
                return Response({"detail": "Excel export requires the openpyxl dependency."}, status=501)
            workbook = Workbook()
            sheet = workbook.active
            sheet.title = "Attendance"
            sheet.append(fieldnames)
            for row in rows:
                sheet.append([json_safe(row.get(field, "")) for field in fieldnames])
            output = io.BytesIO()
            workbook.save(output)
            response = HttpResponse(
                output.getvalue(),
                content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
            response["Content-Disposition"] = 'attachment; filename="lectureiq-attendance.xlsx"'
            return response

        if format_name == "pdf":
            try:
                from reportlab.lib.pagesizes import A4
                from reportlab.pdfgen import canvas
            except ImportError:
                return Response({"detail": "PDF export requires the reportlab dependency."}, status=501)
            output = io.BytesIO()
            pdf = canvas.Canvas(output, pagesize=A4)
            pdf.setTitle("LectureIQ Attendance Report")
            pdf.drawString(40, 800, "LectureIQ Attendance Report")
            y = 770
            for row in rows[:40]:
                line = f"{row.get('marked_at', '')} | {row.get('student_id', '')} | {row.get('status', '')}"
                pdf.drawString(40, y, line[:120])
                y -= 18
                if y < 40:
                    pdf.showPage()
                    y = 800
            pdf.save()
            response = HttpResponse(output.getvalue(), content_type="application/pdf")
            response["Content-Disposition"] = 'attachment; filename="lectureiq-attendance.pdf"'
            return response

        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow({field: json_safe(row.get(field, "")) for field in fieldnames})
        response = HttpResponse(output.getvalue(), content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="lectureiq-attendance.csv"'
        return response
