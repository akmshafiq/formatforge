# FormatForge

FormatForge is a browser-first collection of free file, image, QR, text, and
calculation tools. Files are processed locally in the browser rather than
uploaded to an application server.

## Features

- **PDF:** merge PDFs, split page ranges, and convert images to PDF.
- **Images:** compress and resize images with previews.
- **QR and text:** create QR codes, count words, and check character limits.
- **Calculators:** calculate age, percentages, and BMI, or convert units.

## Technology

- React 19 and TypeScript
- Vite 8 and Tailwind CSS 4
- `pdf-lib`, `jspdf`, and `jszip` for document tools
- `qrcode` for QR generation

## Run locally

**Prerequisite:** Node.js 22.12 or newer.

```sh
npm ci --legacy-peer-deps
npm run dev
```

Open the local URL printed by Vite (by default, `http://localhost:3000`).
The currently shipped tools do not require API credentials.

Useful checks:

```sh
npm run lint
npm run build
```

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` builds and deploys on
pushes to `main` or `master`; it can also be started manually from the Actions
tab. In repository settings, choose **Pages → Build and deployment → Source →
GitHub Actions**.

Project repositories are served at
`https://<owner>.github.io/<repository>/`. For a user or organization site
repository named `<owner>.github.io`, the site is served at
`https://<owner>.github.io/`.
