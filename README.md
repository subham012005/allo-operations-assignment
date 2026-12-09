# Allo Innoware recurring operations assignment

Submitted by Subham Sharma — subham2001sh@gmail.com

## Contents

- allo-web: application source, Google Apps Script, tests and setup documentation.
- demonstration-images: 12 genuine screenshots and evidence captions.
- SOURCE-MANIFEST.json: SHA-256 hashes of files read from the D: project. README.md and LIVE_SETUP.md in this package were refreshed to reflect the verified deployment.

## Live operating interface

[Google Sheet](https://docs.google.com/spreadsheets/d/1jwVTJva3biYDh3xdTQW3OeRVx2QmQddTfsEBEYZv7P4/edit)

Google Sheets is the primary interface. Employees enter proof in Pending column H; managers acknowledge alerts in Manager column F. The optional dashboard monitors live data read-only.

## Run locally

From allo-web, run npm ci, npm test, npm run build, then npm run dev -- --hostname 127.0.0.1. Open the URL printed by Next.js. With no private environment file, this submission runs in demo mode. For a separate live setup, follow README.md and configure your own Apps Script bridge and secret using .env.example.

## Verification and limits

All 14 local tests and the production build passed. Eight live acceptance scenarios were recorded on 7 December using controlled business times and real approved test emails. On 9 December, a real Sheet proof edit completed D1@2026-12-08, added a fifth history record, and created D1@2026-12-09; the dashboard reflected the change. Invalid secrets and dashboard mutations were rejected. Refreshing the dashboard did not send mail. The user subsequently confirmed live D: startup with 9 cycles, 5 completions and 6 alerts.

The Sheet uses dummy employees and the owner's approved test inbox. Owner demo identity is enabled; this is a prototype, with no production employee authentication or row-level confidentiality. WhatsApp/ticket proof is self-reported. Scheduling polls every five minutes and depends on Google execution and mail quotas. Existing triggers may continue sending approved owner test emails as cycles become overdue.

## Before sending

The owner must grant the required reviewer Editor access to the Sheet and verify access. No reviewer sharing or submission has been performed by the packaging process. Add any portfolio/contact details required by the assignment to the submission email. Localhost links cannot be accessed by reviewers. Secrets, private environment files, dependencies, builds, logs and backups are excluded.
