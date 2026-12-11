from rest_framework.test import APITestCase
from types import SimpleNamespace
from unittest.mock import patch

from .models import User


class AuthenticationApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="teacher@example.com",
            password="StrongPassword123!",
            full_name="Test Teacher",
            role="teacher",
            department="Computer Science",
        )

    def test_login_accepts_real_teacher_account(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "teacher@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_profile_patch_cannot_change_role(self):
        login = self.client.post(
            "/api/auth/login/",
            {"email": "teacher@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}",
        )
        response = self.client.patch(
            "/api/auth/me/",
            {"full_name": "Updated Name", "role": "admin"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.full_name, "Updated Name")
        self.assertEqual(self.user.role, "teacher")

    def test_invalid_login_is_rejected(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "missing@example.com", "password": "WrongPassword123!"},
            format="json",
        )
        self.assertEqual(response.status_code, 401)
        self.assertIn("Invalid email or password", str(response.data))

    def test_student_registration_and_profile(self):
        with patch(
            "accounts.views.students_collection.find_one",
            return_value=None,
        ), patch(
            "accounts.views.students_collection.insert_one",
            return_value=SimpleNamespace(acknowledged=True),
        ):
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Test Student",
                    "email": "student-test@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "  CS-2026-001  ",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 201)
        student = User.objects.get(email="student-test@example.com")
        self.assertEqual(student.role, "student")

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}",
        )
        profile = self.client.get("/api/auth/me/")
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["role"], "student")

    def test_teacher_registration_does_not_touch_mongodb(self):
        with patch(
            "accounts.views.students_collection.find_one",
            side_effect=AssertionError("MongoDB should not be used"),
        ) as find_one, patch(
            "accounts.views.students_collection.insert_one",
            side_effect=AssertionError("MongoDB should not be used"),
        ) as insert_one:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "New Teacher",
                    "email": "new-teacher@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "teacher",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(email="new-teacher@example.com", role="teacher").exists())
        find_one.assert_not_called()
        insert_one.assert_not_called()

    def test_student_registration_creates_mongodb_record_with_roll_number(self):
        with patch(
            "accounts.views.students_collection.find_one",
            return_value=None,
        ), patch(
            "accounts.views.students_collection.insert_one",
            return_value=SimpleNamespace(acknowledged=True),
        ) as insert_one:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Mongo Student",
                    "email": "  Mongo.Student@example.com  ",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "  CS-2026-002  ",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 201)
        student_document = insert_one.call_args.args[0]
        self.assertEqual(student_document["email"], "mongo.student@example.com")
        self.assertEqual(student_document["roll_number"], "CS-2026-002")
        self.assertEqual(student_document["user_id"], str(User.objects.get(email="mongo.student@example.com").id))
        self.assertIn("student_id", student_document)

    def test_student_registration_links_existing_unlinked_record(self):
        existing = {
            "student_id": "existing-student",
            "email": "linked@example.com",
            "roll_number": "ROLL-100",
        }
        with patch(
            "accounts.views.students_collection.find_one",
            return_value=existing,
        ), patch(
            "accounts.views.students_collection.update_one",
            return_value=SimpleNamespace(matched_count=1, modified_count=1),
        ) as update_one:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Linked Student",
                    "email": "linked@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "ROLL-100",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 201)
        update_one.assert_called_once()
        update_filter = update_one.call_args.args[0]
        self.assertIn("student_id", update_filter)
        self.assertEqual(update_one.call_args.args[1], {"$set": {"user_id": str(User.objects.get(email="linked@example.com").id)}})

    def test_student_registration_rejected_when_record_belongs_to_another_user(self):
        existing = {
            "student_id": "existing-student",
            "email": "claimed@example.com",
            "roll_number": "ROLL-200",
            "user_id": "999",
        }
        with patch(
            "accounts.views.students_collection.find_one",
            return_value=existing,
        ), patch(
            "accounts.views.students_collection.update_one",
        ) as update_one:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Claimed Student",
                    "email": "claimed@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "ROLL-200",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 409)
        self.assertIn("another account", str(response.data))
        self.assertFalse(User.objects.filter(email="claimed@example.com").exists())
        update_one.assert_not_called()

    def test_student_registration_rejected_for_conflicting_email_and_roll_records(self):
        email_record = {"_id": "email-record", "email": "conflict@example.com", "roll_number": "ROLL-A"}
        roll_record = {"_id": "roll-record", "email": "someone-else@example.com", "roll_number": "ROLL-B"}
        with patch(
            "accounts.views.students_collection.find_one",
            side_effect=[None, email_record, roll_record],
        ):
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Conflict Student",
                    "email": "conflict@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "ROLL-B",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 409)
        self.assertIn("conflicting", str(response.data))
        self.assertFalse(User.objects.filter(email="conflict@example.com").exists())

    def test_student_registration_mongodb_failure_deletes_user(self):
        with patch(
            "accounts.views.students_collection.find_one",
            side_effect=RuntimeError("internal database credential details"),
        ):
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Failed Student",
                    "email": "failed@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "ROLL-FAIL",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 503)
        self.assertNotIn("credential", str(response.data).lower())
        self.assertFalse(User.objects.filter(email="failed@example.com").exists())

    def test_student_registration_requires_roll_number(self):
        with patch(
            "accounts.views.students_collection.find_one",
        ) as find_one:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "full_name": "Missing Roll",
                    "email": "missing-roll@example.com",
                    "institution": "OIST",
                    "department": "Computer Science",
                    "role": "student",
                    "roll_number": "   ",
                    "password": "StrongPassword123!",
                    "password_confirm": "StrongPassword123!",
                },
                format="json",
            )

        self.assertEqual(response.status_code, 400)
        self.assertIn("roll_number", response.data)
        self.assertFalse(User.objects.filter(email="missing-roll@example.com").exists())
        find_one.assert_not_called()

    def test_refresh_and_logout(self):
        login = self.client.post(
            "/api/auth/login/",
            {"email": "teacher@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        refresh = login.data["refresh"]

        refresh_response = self.client.post(
            "/api/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(refresh_response.status_code, 200)
        self.assertIn("access", refresh_response.data)

        logout_response = self.client.post(
            "/api/auth/logout/",
            {"refresh": refresh_response.data["refresh"]},
            format="json",
        )
        self.assertEqual(logout_response.status_code, 204)
