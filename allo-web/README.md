# Allo Innoware — recurring operations prototype

Google Sheets is the primary operating interface. `Code.gs` creates the workbook, handles completion, records history, sends manager/leadership emails and installs automation triggers. The optional Next.js dashboard runs independently in local demo mode until you configure its private read-only bridge.

## Run the web dashboard

Install Node.js 20.9 or later (tested with Node 24.14.1 and npm 11.11.0). Open a terminal in this `allo-web` directory:

```sh
npm install
npm run dev
```

Open http://localhost:3000. If that port is occupied, use the URL Next.js prints, or run `npm run dev -- --port 3010`.

```sh
npm test
npm run build
```

The lockfile is included. `npm ci` can reproduce the tested dependency installation. Tests use only local data and do not send email. The dashboard stores its demo state in `.demo-state.json`. Use Reset demo to start again. Roles and the demo clock are simulated; local alerts are labelled SIMULATED. Keep this unauthenticated demo on your own machine.

## Set up real Google Sheets automation

1. Open https://script.google.com and create an Apps Script project. Replace Code.gs with the complete supplied `Code.gs` file.
2. Select `setup` from the function dropdown and click Run. Authorize Google Sheets access, sending email, and background execution. A self-authored script can show Google's unverified-app notice; inspect the source and scopes before approving.
3. The execution log prints the newly created Google Sheet URL. Open it. Running setup again reuses the same workbook ID saved in Script Properties and preserves task/history rows.
4. Review Settings and Tasks. All four dummy employees currently use the user-approved test inbox `subham2001sh@gmail.com`. Default MAIL_ENABLED is FALSE. No reviewer address is built into the sending logic.
5. For automatic processing, run `installTriggers`. This installs one five-minute time trigger for `runAutomation` and one spreadsheet edit trigger for `handleEdit`. Re-running it replaces only those two handlers and preserves unrelated triggers.
6. When ready for real test email, run `enableApprovedMail`, or set MAIL_ENABLED to TRUE. Both manager and leadership addresses must exactly equal APPROVED_RECIPIENT. Change recipient settings only after approving the new recipient.
7. Keep TEST_NOW blank for normal operation. Run `runAutomation` once after changing timing, task or working-day settings. `removeTriggers` stops this project's background handlers; MAIL_ENABLED FALSE stops new sends.

This script works as a standalone Apps Script project; no custom spreadsheet menu is required. To reuse it in a spreadsheet-bound script, the same setup function still creates/reuses the workbook identified in its BOOK_ID property. The supplied code does not automatically share files or submit the assignment.

## Operate the Sheet

- **Start Here:** short operating instructions and limitations.
- **Overview:** live manager summary formulas.
- **Tasks:** four sample tasks, assignees, recurrence, first due date, proof type, Active checkbox.
- **Pending:** filter Employee and Status. Enter a Ticket ID or WhatsApp proof once in green column H. The edit handler closes the cycle, records who/when/proof, and prepares the next cycle.
- **Manager:** all employees in one report. After receiving a manager alert, review it, contact the employee and tick green column F. The acknowledgement timestamp is separate from completion. The employee still resolves the task in Pending.
- **History:** one durable completion record per cycle, including next due date.
- **Alerts:** one reservation/send record per cycle and alert type.
- **Tests:** expected result, actual result, pass/fail, actual evidence timestamp.

Ticket IDs must contain 2–80 letters, digits, underscores or hyphens and start with a letter or digit. Daily proof can be a posted-message time/reference, screenshot URL or short confirmation. This records an employee claim; it does not independently verify WhatsApp or an external ticketing portal.

## Timing and recurrence

Defaults use Asia/Kolkata, Monday–Friday working days:

| Event | Rule |
|---|---|
| Employee deadline | Due date, 17:00 |
| Manager alert | Due date, 17:15 if incomplete |
| Manager review target | Due date, 19:00 |
| Leadership escalation | Next working day, 10:00 if still incomplete, including acknowledgement state |
| Duplicate suppression | Once per cycle per notification type |

The fifteen-minute grace period allows late same-day updates. Leadership receives the next working morning's unresolved items; an acknowledgement alone does not resolve work. Completion stops further alerts. The trigger polls every five minutes, so delivery occurs on the first successful execution at/after the threshold, with possible Google scheduling delays. The 19:00 target is reported for managerial context; missing acknowledgement on an already resolved task does not cause another email.

The 7/15/30-day recurrence is anchored to the previous due date. Daily tasks move to the next configured working day. Each task has at most one open cycle: late completion may prepare an already-overdue next cycle. Holidays require adjusting WORKING_DAYS or extending the calendar logic; no holiday calendar is included.

## Demonstrate all eight scenarios

On a **fresh test workbook**, before installing background triggers, run `runAcceptance` once. It uses real Sheets and the normal completion handler with a simulated business clock. It completes a 7-day task and a daily task; tests 17:14 versus 17:15; sends two real manager emails to the approved inbox; acknowledges and completes the 30-day task; tests 09:59 versus 10:00 next working day; sends one leadership email; and repeats automation twice to check duplicate prevention.

The suite deliberately enables email. It sends three messages with `[ALLO TEST]` subjects. It restores the previous TEST_NOW setting and refreshes statuses in `finally`. It refuses to overwrite a previously completed acceptance suite. Use another workbook/project for a new complete suite. Do not run against business data. For proof of the installed edit trigger, additionally type a valid proof directly into a due Pending row and check History and Apps Script Executions.

## Verification performed on 7 December 2026

- `npm install`: successful, zero reported dependency vulnerabilities at verification time.
- `npm test`: **14/14 passed**. Eight dashboard tests and six tests executing the actual final Apps Script source with an in-memory Google service adapter. The adapter exercises all eight acceptance scenarios, invalid/unauthorized/future proof rejection, duplicate completion repair, email allowlisting/failure handling, idempotent triggers and bridge authorization.
- `npm run build`: successful.
- `npm run dev`: started successfully; page and state API returned HTTP 200.
- Live Google Sheet suite: **8/8 passed**. Three actual MailApp sends were also visibly present in the approved Gmail inbox: two manager emails at 14:52 IST and one leadership email at 14:53 IST.
- See `verification-evidence.json` for captured test rows, history and receipt details. Business timestamps in Alerts/History were simulated; the Tests evidence timestamps and Gmail receipt times reflect actual execution.

The original eight-case suite invoked handleEdit with constructed events. On the follow-up setup, the exact final source was uploaded, setup completed, and both background triggers were installed. Real browser edits then recorded manager acknowledgement and completed P15 with proof LIVE-EDIT-15001, adding one history record and the next cycle for 22 December 2026. Both handleEdit trigger executions completed successfully. See LIVE_SETUP.md for current background verification and controls. Nothing was submitted or shared with reviewers.

## Identity, reliability and limits

OWNER_DEMO TRUE permits the owner to act for the four dummy roles; if Google omits editor identity it records an explicit OWNER DEMO label. With OWNER_DEMO FALSE, completion requires an exposed editor email matching the assignee, and acknowledgement requires the manager address. Some personal/cross-domain accounts do not expose this identity, so their input is rejected. This is a prototype, not production employee authentication.

LockService serializes processing. Cycle IDs are task/date pairs. History uses the same cycle ID; emails use cycle/type keys. A notification reservation is flushed before sending. Mail failures become REVIEW_REQUIRED and are not automatically retried, because transport failure can be ambiguous. Check the inbox and reservation before manually reconciling a failed send. Google quotas and outages can delay or prevent delivery.

System-managed cells and history have warning protections, which editable reviewers can override. Shared Sheets do not provide employee row-level confidentiality. Bulk/multi-cell completion edits are deliberately ignored; enter each proof into one cell. Changes to master assignee/frequency apply to new cycles rather than rewriting existing cycle snapshots. Script source, settings and data are accessible according to their Google sharing permissions.

## Optional live read-only dashboard

The local dashboard is usable without this. To connect it later, set a strong WEB_SECRET in Apps Script Project Settings → Script Properties, then deploy the supplied script as a web app executing as the owner. Choose access appropriate for your server request and review the exposure before deploying. Copy `.env.example` to `.env.local`, set ALLO_SCRIPT_URL and ALLO_SECRET, then restart Next.js.

The secret stays on the Next.js server. The bridge supports reads only, does not run automation on reads, and rejects completion/acknowledgement/reset actions. The dashboard disables those live actions and directs employees to Google Sheets. Its state updates on refresh. The owner’s bridge was deployed and verified on 9 December 2026. A fresh Sheet edit synchronized to the dashboard and created the next daily cycle. Invalid secrets and mutation requests were rejected. Private credentials are intentionally excluded from this submission. Reviewers can run demo mode immediately, or deploy their own bridge using these instructions. Keep the local monitor on loopback; it has no separate user authentication.
