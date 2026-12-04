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
