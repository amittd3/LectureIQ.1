# LectureIQ

LectureIQ is a React dashboard for lecture schedules, classroom QR scanning,
attendance, analytics, and reports.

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
- New lectures are stored locally on that device; they are not synced to other
  teachers or devices.
- Schedule Import can send CSV, XLSX, PDF, and image timetables to Google
  Gemini through a Vercel API function. Review extracted sessions and select a
  date range for weekly schedules before adding them. Imported lectures remain
  local to the current browser.
- Attendance can be searched and filtered by student, status, and lecture, then
  exported as CSV.
- Attendance Alerts flags students below 75%. Saved email addresses stay in the
  current browser; the email action opens a prefilled draft for the teacher to
  review and send.
- Reports can be downloaded as CSV or printed. Attendance and analytics use
  sample records until a school data service is connected.
- QR scanning reads the code, but verifying the classroom and recording
  attendance requires a backend.

## Publish on GitHub Pages

1. Push this project to a GitHub repository using the `main` branch.
2. In the repository, open **Settings → Pages** and set the source to
   **GitHub Actions**.
3. Push to `main` or run the **Deploy to GitHub Pages** workflow manually from
   the **Actions** tab.
4. Open the published URL shown in the workflow deployment.

The workflow builds the app with the repository-specific asset path. The app
uses hash-based routes so direct page navigation works on GitHub Pages.

### Configure AI schedule import

The AI key and analyzer access code must only be configured as Vercel
environment secrets; never add them to the frontend or commit them.

1. Deploy this repository to Vercel so the `api/analyze-schedule.js` function
   is available at `https://<your-vercel-domain>/api/analyze-schedule`.
2. In Vercel project settings, add `GEMINI_API_KEY` and a private
   `SCHEDULE_ACCESS_CODE` of at least 24 random characters as environment
   variables. Set `SITE_ORIGIN` to
   `https://amittd3.github.io` if using a different GitHub Pages domain.
3. In GitHub repository **Settings → Secrets and variables → Actions → Variables**,
   add `VITE_SCHEDULE_API_URL` with the full HTTPS API URL from step 1.
4. Run the **Deploy to GitHub Pages** workflow again. Teachers enter the
   analyzer access code in the schedule import panel; the Gemini API key stays
   on the Vercel server.

Uploaded schedules are sent to Google Gemini for analysis. Avoid uploading
files containing student personal data. The site’s demo sign-in does not
protect application data.

The current sign-in page is a frontend demo and does not provide real
authentication or protect application data.
