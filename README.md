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
- Attendance can be searched and filtered by student, status, and lecture, then
  exported as CSV.
- Attendance Alerts lists students below 75% attendance. Saved email addresses
  stay in the current browser; the email action opens a prefilled draft for the
  teacher to review and send.
- Reports contains downloadable and printable reports. Attendance and
  analytics use sample records until a school data service is connected.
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

The current sign-in page is a frontend demo and does not provide real
authentication or protect application data.
