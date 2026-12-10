# LectureIQ

LectureIQ is a React and Django application for lecture schedules, classroom
QR verification, rotating attendance QR workflows, analytics, and reports.

## Run locally

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```

## Teacher workspace

- The teacher can edit their display name, email, and role; profile changes are
  saved only in the current browser.
- The dashboard summarizes the lecture schedule saved in the current browser.
- API-backed dashboard, lecture, timetable, attendance, analytics, and report
  data is available when MongoDB and the Django API are configured.
- Lectures and timetable records are loaded from the Django and MongoDB APIs.
- Attendance can be searched and filtered by student, status, and lecture, then
  exported as CSV.
- Attendance Alerts lists students below 75% attendance. Saved email addresses
  stay in the current browser; the email action opens a prefilled draft for the
  teacher to review and send.
- Reports download real attendance data as CSV, PDF, or Excel.
- Permanent classroom QR verification and rotating lecture attendance QR
  workflows are implemented through backend APIs.

## Publish on GitHub Pages

1. Push this project to a GitHub repository using the `main` branch.
2. In the repository, open **Settings → Pages** and set the source to
   **GitHub Actions**.
3. Push to `main` or run the **Deploy to GitHub Pages** workflow manually from
   the **Actions** tab.
4. Open the published URL shown in the workflow deployment.

The workflow builds the app with the repository-specific asset path. The app
uses hash-based routes so direct page navigation works on GitHub Pages.

## Backend setup

The Django backend lives in `backend/`. Accounts and refresh sessions use
SQLite. Classroom, timetable, lecture, enrollment, attendance, QR, substitute,
alert, and audit records use MongoDB through PyMongo. No production or demo
records are created automatically.

Teacher registration accepts any valid email address, including Gmail, and
requires a full name, one of the configured institutions (OIST, OCT, OCM, OCP,
or OIPR), a department, and a password. Phone number is optional.
Each email address can register only once; returning teachers sign in with that
email and password.

From the project root, run these commands in PowerShell:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Generate a Django secret key and put it in `.env`:

```powershell
$secret = python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
(Get-Content .env -Raw).Replace("replace-with-a-generated-secret-key", $secret.Trim()) | Set-Content .env -NoNewline
```

`.env` is ignored by Git; do not commit it. Update `MONGODB_URI`,
`MONGODB_DATABASE`, `CORS_ALLOWED_ORIGINS`, and `VITE_API_BASE_URL` for your
environment.

Run database migrations, the authentication tests, and Django from the backend
folder:

```powershell
Set-Location backend
python manage.py check
python manage.py migrate
python manage.py test accounts
python manage.py runserver
```

The development server starts at `http://127.0.0.1:8000/`. Account endpoints:
`POST /api/auth/register/`, `POST /api/auth/login/`, `GET/PATCH /api/auth/me/`,
`POST /api/auth/logout/`, and `POST /api/auth/token/refresh/`.

Application endpoints include `/api/classrooms/`, `/api/timetables/`,
`/api/students/`, `/api/enrollments/`, `/api/lectures/`,
`/api/lectures/start/`, `/api/lectures/<lecture_id>/end/`,
`/api/qr/sessions/<lecture_id>/`, `/api/attendance/`,
`/api/attendance/mark/`, `/api/alerts/`, `/api/substitute-requests/`,
`/api/dashboard/`, `/api/analytics/`, and `/api/reports/`.

The demo teacher account is stored only in the local `backend/db.sqlite3`
database created in the development workspace. It is not available on Vercel.
To use sign-in locally, run Django at `http://127.0.0.1:8000` and open the Vite
site at `http://127.0.0.1:5173`. To enable sign-in on a deployed frontend,
deploy the Django API separately and set `VITE_API_BASE_URL` in the frontend
deployment to that API's public `/api` URL; configure the API's
`CORS_ALLOWED_ORIGINS` to include the deployed frontend origin.
