# TeachMate AI Testing Guide

## Prerequisites

- Node.js and npm
- Python 3.14
- Django dependencies from `backend/requirements.txt`
- Chromium for Playwright
- SQLite is used for Django test accounts
- MongoDB is application data; backend tests mock Mongo operations and do not modify it

## Installation

```powershell
npm install
npm install --save-dev @playwright/test
npx playwright install chromium
python -m pip install -r backend\requirements.txt
```

## Start Services

```powershell
python backend\manage.py runserver 127.0.0.1:8000
npm run dev -- --host 127.0.0.1
```

Playwright can start or reuse both development servers automatically.

## Test Accounts

E2E student registration uses a timestamped `e2e-student-...@example.com` account.
It is isolated by a unique email and never uses credentials from `.env`.
Django user accounts are stored in SQLite, while student profile records are stored in the configured MongoDB database. E2E tests may create persistent test records in MongoDB.

Do not place JWT tokens, passwords, MongoDB credentials, or `.env` values in test files or reports.

## Commands

Run backend tests:

```powershell
npm run test:backend
```

Run browser tests:

```powershell
npm run test:e2e
```

Run all tests:

```powershell
npm run test:all
```

Run one Playwright module:

```powershell
npx playwright test tests/e2e/auth.spec.js
```

## Reports

The Playwright HTML report is written to `playwright-report/`.

```powershell
npx playwright show-report
```

Failure screenshots, traces, and videos are retained in `test-results/` and `playwright-report/`.

## Known Limitations

- Live MongoDB is not required for mocked backend unit tests.
- Camera and physical QR scanning require device access and a real secure-browser environment.
- No dedicated admin dashboard route or admin UI currently exists in React.
- Predictive analytics are not implemented.
- Substitute and alert workflows are backend-only until dedicated frontend controls exist.
- Browser tests cover implemented pages and authentication flows, not fabricated features.

