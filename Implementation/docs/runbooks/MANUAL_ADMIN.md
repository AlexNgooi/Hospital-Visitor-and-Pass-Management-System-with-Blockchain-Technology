# Administrator management — local handoff

2026-12-09 publication scope: the user explicitly requested local/GitHub main synchronization through `072559b`, including recent lifecycle summaries and hidden internal provenance facts. The existing worktree runtime continues without a restart; database provenance columns, historical audit/events and current user-run business acceptance boundaries are preserved. Earlier no-merge/no-push descriptions retain their original stage meaning.

## 2026-12-09 Pass details operational facts

Pass details now displays visible pass code, status and category in its facts panel. Enrollment method and Data source are hidden from this UI; database columns, API validation, source/environment guards, lifecycle actions and Recent events/Open Audit are retained. Frontend build/lint/type checks and native startup/served source passed; visual/business acceptance remains user-run / NOT_RUN. Exact running worktree and backup: [native runtime](MANUAL_NATIVE.md). No schema/data migration or new test execution.

## 2026-12-08 Pass recent events

Pass details replaces Local history with Recent events, showing the latest Issued, Returned and Registered card lifecycle event independently. Each entry contains the event label and MYT timestamp; missing types are omitted and the list is ordered newest first. The ADMIN recent-events API reads across the complete card history, not only its latest 100 rows. Actor/reason/assignment/proof detail remains outside this summary. Open Audit is the route to full history/details and is unavailable while a lifecycle command is pending/UNKNOWN. Existing full-history APIs, Audit records, staff pass history and all issue/return/enrollment writes remain unchanged. No migration or historical event rewrite.

Backend/frontend/worker builds and frontend lint/test-source typing passed; complete backup, no-migrate startup, served source and managed worker readiness were observed. Current worktree/backup/process records: [native runtime](MANUAL_NATIVE.md). Browser/business/SQL acceptance is NOT_RUN. Manually check a reused pass with many loans (at most three distinct types, latest Issued/Returned and original Registered), a newly registered pass (Registered only), and Open Audit navigation. Confirm pending/UNKNOWN commands still prevent navigation/dismissal and history read failures expose Retry recent events without fabricated entries. Source contract: [recent-events API](../api/card-recent-events.openapi.json).

## Current account flow - 2026-12-07

The temporary-password/personal-setup workflow now supersedes all administrator-set-password and email-onboarding instructions below. The account list exposes Edit; Reset password lives inside its modal. Current behavior, API, sole-admin maintenance and user-run acceptance are in [MANUAL_PASSWORDS](MANUAL_PASSWORDS.md). Earlier check/runtime sections remain historical.

## 2026-12-07 staff password eye controls

Implementation `889d165` has been started under the standing authorization after a complete native backup. Application/managed worker readiness and the served two-toggle/checkbox-free source were verified; no account/password command or browser/business acceptance was executed. Current runtime commands, backup and logs are recorded at the top of MANUAL_NATIVE.

Staff account create/edit now uses the same Eye/EyeOff icon style as login, placed inside Password/New password and Confirm password. Both eye buttons share one visibility state: clicking either shows/hides both fields and updates both icons together. Both fields start masked. The checkbox is removed; native non-submit buttons retain 44px targets, descriptive show/hide names, pressed state and input association, and are disabled while saving. The input reserves room for the icon. Submit clears both secrets and visibility; closing/reopening remounts an empty masked form. No password rules, API, backend, session revocation or login behavior change.

User-run checks (NOT_RUN during implementation): create/edit dialog eye alignment at normal/narrow widths; either keyboard-operated eye toggle affects both fields/icons together and does not submit; long text does not run under the icon; cancel/reopen and save clear/reset fields; existing password validation and edit confirmation behave as before. Do not enter real credentials into screenshots or logs.

2026-12-07 current scope: WhatsApp runtime is removed from main and saved separately on `codex/whatsapp-notification-archive`. Overview retains its four charts and fixes the topbar at the viewport top during document scrolling, below drawer/dialog layers. Menus, breadcrumb, account and Sign out remain visible while chart content scrolls naturally. Current runtime commands belong to MANUAL_NATIVE; user-run scrolling/focus/business acceptance is NOT_RUN.

## 2026-12-06 Overview chart redesign — source handoff

### Subsequent user-authorized opening and runtime switch

After the user's “打开” request, the dedicated application was backed up and switched to this worktree's UI implementation `bae9987`. The prior owned application was stopped through its launcher; the new launcher reached READY and backend health, frontend login and new chart source requests returned HTTP 200. Source readiness does not establish browser/business acceptance. The Overview browser tab was requested through Codex at `http://127.0.0.1:15417/admin` (sign in if needed).

The pre-switch backup is `C:/Users/alexy/Documents/FYP Dev/Implementation/tmp/manual-demo-native/backups/2026-12-06T11-40-19-021Z-6c0a8c`; database.sql, keys.json and complete.json presence were verified without displaying their contents. The original runtime-root and keys/data are reused, Flyway is explicitly disabled, WhatsApp stays disabled and the independent Sui worker remains running with the same PID/start time. No initialize, migration, reseed, restore, worker restart, business command, provider message or chain transaction was initiated. The source-handoff statements below describe the earlier implementation stage.

Current restart commands, only when explicitly requested (the application is already running):

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/admin-overview-charts/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-config 'C:/Users/alexy/.codex/worktrees/admin-overview-charts/FYP Dev/Implementation/infra/blockchain.testnet.json'
```

Ports remain web15417/backend18407/control15418. No private configuration was copied. The backend was packaged with tests skipped and its native classpath prepared before the switch. Rollback, if separately requested, uses the prior audit worktree command in MANUAL_AUDIT with the same runtime-root; do not start a second instance.

Branch: `codex/admin-overview-charts`, based on main `872c84ec5c8b683d2b057afcc93caea54e7e26ea`.
Worktree: `C:/Users/alexy/.codex/worktrees/admin-overview-charts/FYP Dev`.

This section supersedes the earlier Overview compact/internal-scroll and 60/40 chart instructions below. Overview keeps its header, applied filters/date range, details, refresh, CSV, PNG and period/current KPIs. All four chart cards have the same width and always stack: daily registration line, issue/actual-return lines, visitor-type donut, inventory donut. The document scrolls vertically. A donut's ring and semantic count/share table sit alongside each other on wider screens and stack at <=650px. Existing colors are retained; the reference screenshot is not bundled as a product asset.

Donuts display actual aggregate totals and all four category/status rows, including zeros. A zero total has a neutral empty ring, an explanatory message and “—” shares, without colored swatches. A single positive category is a complete 100% ring. Multiple positive shares have clear gaps; tiny nonzero shares display <0.1% or >99.9% rather than misleading zero/100%. Percentages otherwise round independently to one decimal place. Registration counts use the selected MYT submission period/category/destination. Stock is the existing category-only current snapshot, ignoring historical dates and destinations. Lost closure is never an actual return. No API, CSV, dependency, database or migration change is needed.

PNG export captures the same rendered snapshot into four equal-width vertical cards, with the donut centers and complete count/share legends. Aspect ratios are preserved; no external resources or renderer are introduced. Existing applied-filter scope, fresh-data/reference checks, duplicate-click guard, ADMIN/CSRF export audit and no automatic retry remain.

### User-run acceptance — all NOT_RUN

1. After an explicitly authorized source switch, open Admin Overview at 1480×667, 920×667, 1159×667 and narrow phone widths (including 320/375px), plus increased zoom. Confirm four equal-width cards in the specified order, natural page scrolling, visible footer, no horizontal page overflow or cut-off controls. Donut legends must stack below rings on narrow screens. Staff and other admin list scrolling should retain their prior behavior.
2. Check Filter Apply/Cancel and applied date/category/destination summary; View details must carry the applied values. Refresh/polling/stale feedback and all seven KPI meanings remain. Compare exact daily counts in View details with both line charts, including one-day ranges, 366-day ranges, zero-filled days and MYT midnight boundaries. Solid Issued and dashed Actually returned must stay distinguishable even when equal.
3. Using approved existing synthetic data, compare each category/status count and total with the API/details. Inspect zero total, some zero categories, one positive category, multiple positive categories and a tiny share. Zero rows remain; empty totals never display NaN, Infinity, colored slices or invented percentages. One positive category fills the whole ring at 100%; several positive shares have visible gaps. Counts/shares must be readable without color and tables must expose row/column labels.
4. Change the selected date range: registrations/issue/actual-return trends use their respective event dates; inventory stays the current snapshot. Change destination: registration/assignment aggregates follow their existing scope while inventory stays All destinations. Change visitor type: inventory still honors that category. LOST must affect closed-lost/inventory only, never Actually returned. A multi-pass registration counts once as a registration and once per actual pass operation.
5. Export charts from wide and narrow layouts and inspect the downloaded PNG: all four charts in vertical order, donut circles undistorted, complete legend rows/counts/shares/empty states, snapshot/scope/date/origin labels and current-stock caveat. During export, change filters or leave the page; stale/unauthorized data and uncertain outcomes must retain the existing guards and no automatic retry. Compare CSV output with its existing selected export type/scope; row grain, escaping, limits and audit remain unchanged.

No application, browser/business flow, test suite or SQL test was run for this UI increment. The running application from `readable-system-audit` implementation `a3c69b8`, its runtime-root `C:/Users/alexy/Documents/FYP Dev/Implementation`, ports web15417/backend18407/control15418 and independent Sui worker were left untouched. V13/V14 already installed in the dedicated manual-native database and the enabled Sui Testnet runtime are not reset by this source handoff; WhatsApp remains disabled. Switching the application to this branch requires a new explicit user instruction and the existing MANUAL_NATIVE backup/start procedure; no migration, worker restart, configuration/key copy, message or chain transaction is part of this redesign.

2026-12-06 System audit readability: see [MANUAL_AUDIT](MANUAL_AUDIT.md) for human Pass/registration/account labels, recorded changes, explicit name-only detail access and separate blockchain evidence. This source change requires no migration or historical rewrite; static checks do not replace user business/browser acceptance.

Date: 2026-11-16. Branch: `codex/admin-management-redesign`, based on main `ced2c6c`.
Worktree: `C:/Users/alexy/.codex/worktrees/admin-management-redesign/FYP Dev`.

## Current account flow (2026-11-30)

The `codex/admin-set-password` branch restores administrator-set passwords. New accounts require full name, login, role, password and password confirmation; no email, SMTP setup, generated temporary password or first-login change is used. Active staff can sign in immediately with the password supplied by the administrator. Passwords require at least 12 characters and at most 72 UTF-8 bytes, with no trimming or normalization. The form supports paste and show/hide, and clears credential inputs after submission and on dismissal. Passwords/hashes never appear in staff responses, audit snapshots or history.

Edit account accepts an optional replacement password with confirmation. Leave both fields empty to retain the current hash. A replacement uses the existing version/security-epoch transaction, revokes all old sessions and appends `PASSWORD_CHANGED` without storing the secret. For an existing account awaiting old email setup (`passwordRequired=true`), the administrator must set a replacement; its temporary credential is never silently promoted to a permanent password. Other existing account hashes are preserved. Last-ready-admin and Active/Inactive rules remain enforced.

No new migration is needed on an already V12 database. V10/V12 and their legacy columns remain immutable for compatibility; old email metadata/history is not rewritten or deleted. Build frontend/backend together and switch deliberately using [MANUAL_NATIVE](MANUAL_NATIVE.md). Existing source versions and historical checks below retain their original scope; this section supersedes their onboarding instructions. This change does not enable blockchain or WhatsApp.

## Before running this version

The source and build are separate from the currently running application. No application/database was started or restarted, no email was sent, and no migration was executed during implementation.

**V10 must be reviewed and applied through the approved migration procedure to the intended dedicated application schema before running this branch.** New account reads require these columns; `--no-migrate` cannot make an old schema compatible. Do not change `hsaas_db`, reuse test schemas or modify existing migrations. Current startup/backup/stop boundaries remain in [MANUAL_NATIVE.md](MANUAL_NATIVE.md). Do not replace a running main/worktree automatically.

## Delivered scope

- Four visible tasks: Overview, Staff management, Pass management, System audit. Visitor management is excluded; existing reference/return settings remain accessible from Pass management. `/admin/reports` and `/admin/settings` remain compatibility routes without separate navigation entries.
- Staff directory: full name, login, account type, active/inactive state, local search/type/status filters, edit and counter grants. Creation is hidden until Create account opens a centered Radix modal. No staff Reason or initial-password input. Role/status changes still require confirmation; audit reasons are automatic. Existing accounts retain passwords and use their login as a name fallback.
- A new staff account has a generated 192-bit temporary password, a stored password hash, a 24-hour expiry and a required first-login password change. A restricted session can only inspect identity, replace its temporary password or sign out. The server denies business APIs. A successful change increments security epoch/version, clears the restriction and invalidates the current session, requiring normal sign-in again. The final ready administrator remains protected; pending setup accounts cannot replace that protection.
- Overview uses real authorized aggregate queries and five-second polling. The selected MYT period applies separately to registration submission, pass issue, actual return and lost closure timestamps. Current open/overdue/no-deadline counts ignore historical dates. Inventory additionally ignores destination filters. SVG charts have labelled numeric table alternatives, filled calendar gaps and stable category colors.
- Export CSV compiles **all matching** registration/pass rows and summary metrics, not the first 50 previews. `Row type` separates `REGISTRATION`, `PASS` and `METRIC`; absent pass deadlines/returns stay blank. No visitor, IC, phone, MRN or patient data is selected. All CSV cells use existing formula neutralization. The combined 10,000-row/JSON byte bounds reject the complete export rather than silently truncating it. Read-committed aggregates/previews may converge on the next refresh during concurrent activity; no historical-as-of reconstruction is promised.
- Export charts captures the displayed snapshot, its filters, MYT date range, time and synthetic origin in a browser-only PNG. A deliberate CSRF POST records the export scope/snapshot before downloading. No pixels are uploaded, no external renderer is used and no uncertain export is replayed automatically.
- Inventory search/type/destination/status filters query the whole authorized stock. Summary counts honor search/type/destination and cover all statuses. Enrollment, lost/disable/restore confirmations, expected versions, history and UNKNOWN recovery remain in the existing lifecycle owner. Admin cannot issue or return passes.
- Audit supports dates, staff, event action and module filters, safe event details and a separate before/after configuration-history tab. No pass, pass rename, registration detail viewing, initial email request and password-change actions have labels/filter options. The event action filter applies only to events; the other filters also apply to configuration history. These remain local records, with blockchain disabled.

## Staff credentials

No staff-email environment variables or Gmail App Password are needed by this version. SMTP sender/dependency/configuration and the readiness/resend/initial-change endpoints have been removed. No private runtime configuration is read or changed by this source update. Existing `STAFF_EMAIL_REQUESTED` events remain readable as historical records.

If a save outcome is unknown, refresh and inspect the account before another deliberate command. Creation retains unique canonical login protection. Password replacement is guarded by the expected account version and current administrator authority; stale edits cannot replace a newer password. Share the chosen sign-in details directly with the intended staff member.

## User-run acceptance — NOT_RUN

1. After separately reviewing/applying V10 and starting this branch, confirm the four menu entries and that Visitor management is absent. Check the desktop sidebar and narrow-window navigation drawer.
2. Confirm that Staff creation is initially hidden, opens only from Create account, traps focus, closes with Cancel/X/Escape when idle and restores focus. Check inline invalid fields, duplicate login/email and the last ready admin protection. Inspect counter-grant changes and revoked sessions.
3. With no email configuration, create a synthetic staff account using matching administrator-set passwords. Verify mismatched, short and over-72-byte passwords are rejected. Cancel/reopen the dialog and verify passwords are empty. Confirm no email fields, email readiness request or outgoing email exists.
4. Sign in with the chosen password and immediately use the account role, without a password-setup screen. Edit without credential fields and verify the old password is preserved. Replace it and verify the old password/sessions fail, the new password works and System audit records the actor/time without the secret. Exercise stale/concurrent versions, self-reset and last ready admin protection. For a legacy pending-email account, verify old temporary login is blocked until Admin sets a replacement; then normal login works. Check inactive accounts remain blocked and removed mail/change endpoints cannot mutate accounts.
5. Compare Overview tables/charts/CSV/PNG using an approved synthetic dataset, zero-data and cross-midnight MYT cases. Test category/destination/date filters, multiple passes per registration, lost closures and no deadlines. Verify CSV has all matching rows, correct row types, 25 columns per row and no private visitor/patient fields. Test formula-looking labels and limit rejection.
6. Confirm all four PNG charts, scope/time labels and legends. Change filters during an export, simulate stale/unauthorized data and an uncertain download; no automatic retry or old-filter download may occur.
7. Search/filter inventory with records beyond the first 25; verify summary scope, enrollment naming, selected-card history and lost/disable/restore conflict/UNKNOWN behavior.
8. Find a No pass event under System audit; inspect actor/time/registration association. Check module/action/staff filters, before/after changes, pagination and absence of edit/delete actions or raw private payloads. Existing No pass decisions still create no assignment or return obligation.

## Static validation

- Frontend build and lint: PASS; pre-existing Vite chunk-size warning remains.
- Backend `-DskipTests package`: PASS, including test-source compilation; tests were skipped. Existing RegistrationStore deprecation notice remains.
- `typecheck:test`: FAIL in unchanged `tests/registration.test.tsx` lines 22/34/184 (legacy schema and missing patient fixture). This is not a passing test check.
- Browser, business, SMTP delivery, SQL/migration, concurrency and recovery acceptance: NOT_RUN. No test suite executed.

Current incremental wire descriptions: [admin-management.openapi.json](../api/admin-management.openapi.json). The foundation OpenAPI mirror and old evidence stay unchanged.

## 2026-11-16 user-authorized runtime switch

The user explicitly requested stopping the old version and starting this branch, then explicitly approved applying V10 to `hsaas_manual_native`. Read-only preflight found successful V1–V9 and no onboarding columns. The original private control stopped only its owned applications; the new launcher uses this worktree's JAR/Vite and the original runtime root in place. Private configuration/keys were not copied, MySQL was not restarted, `hsaas_db` was not accessed, and no initialize/seed/restore or email send was performed.

Startup at approximately 23:39 MYT used normal Flyway startup under this explicit migration approval. Read-only verification confirmed successful V10 plus all five onboarding columns. Launcher PID 19860 reached READY; backend `/api/health` and frontend `/login` returned HTTP 200. Served frontend source contains the current Staff modal, compiled/chart export paths and four-task admin shell. This proves migration/startup/source readiness, not browser or business acceptance. SMTP remains disabled/unconfigured. Previous implementation-stage NOT_RUN statements remain historical; browser/business/email/SQL test-suite/concurrency/recovery acceptance remains NOT_RUN.

Current entry: `http://127.0.0.1:15417/login` (backend18407/control15418).

From this worktree, stop this exact owned application group with:

```powershell
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
```

After stopping, this now-V10-compatible version can be resumed without further migrations:

```powershell
node Implementation/scripts/manual-demo.mjs start --no-migrate --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
```

Do not run start while the launcher is active. Existing sessions may need normal re-login. No main merge, push or deployment occurred.

## 2026-11-17 Overview layout feedback

The user requested smaller Overview elements at 1480×667 and 920×667, retaining the red/white design. The main dashboard now uses compact spacing, a single-line standard filter strip, side-by-side metric groups and four shorter charts. Desktop/tablet windows >=800×620 use the available viewport; the chart region is focusable and can scroll internally when custom dates or messages need extra room. Smaller/shorter/heavily zoomed viewports reflow naturally. No page content is hidden with a document-level overflow rule.

The previous bottom details disclosure is removed. Top-right **View details** opens `/admin/report-details?from=...&to=...` in a new tab, carrying only applied dates/category/destination IDs. It retains the ADMIN gate and rechecks authorization through the existing report API; independent refresh times are displayed. Invalid/duplicate/unknown query parameters and ranges >366 days are rejected before fetching. **Back to Overview** preserves filters and the matching preset. No extra sidebar task is added. The page contains summary metrics, exact daily values, masked registration previews and pass activity previews; existing full CSV/PNG exports remain on Overview.

Validation: frontend build/lint PASS; planning and diff checks PASS. The existing Vite chunk-size notice remains. No backend/database changes, migration, service restart, browser automation or business actions were performed. Browser/viewport/click/export acceptance is NOT_RUN. User checks: refresh Overview at both reported viewport sizes, inspect all four charts and focusable overflow, toggle custom dates, open View details after applying category/destination filters, inspect the new tab and Back link, and verify CSV/PNG exports and reduced-width/zoom behavior.

## 2026-11-17 navigation follow-up

The user requested restoring the earlier sidebar. ADMIN now uses the same on-demand navigation drawer at all widths: click the top-left menu to open it, close via X/Escape/outside click, or select a route. The persistent desktop sidebar and reserved left margin are removed. Four admin tasks, compact Overview and the separate filtered details page are retained. Frontend build/lint, planning/diff checks PASS; browser/focus/viewport acceptance NOT_RUN. No backend/database/service changes or restart.

## 2026-11-17 Filter button follow-up

The inline Overview filter bar is removed. Use **Filter**, beside **View details**, to open the modal. Choose This day/month/year/Customize plus visitor type/destination, then **Apply filters** to refresh and close. Custom ranges remain limited to 366 MYT days. Cancel/X/Escape/outside click discard unapplied values; reopening starts from the currently applied scope. A compact text summary shows that scope on the main page. CSV/PNG exports and the details link follow only applied filters. Focus starts on Time period and returns to the trigger after dismissal. Metadata failures retain a retry and block Apply.

Frontend build/lint and planning/diff checks PASS. Browser/modal/keyboard/viewport/export/business acceptance NOT_RUN; user checks include Apply vs Cancel, draft reset on reopening, custom-date validation, focus restoration and matching exported/detail scopes. No backend/database/service changes or restart.

## 2026-11-17 chart spacing follow-up

Both Overview chart rows now use 60% left / 40% right above the existing mobile breakpoint. Headings stay at the top; each SVG centers vertically in the remaining card space with a minimum 12px gap below its heading. SVG aspect ratios, compact sizing, mobile single-column reflow and keyboard-accessible internal overflow are retained. Frontend build/lint and planning/diff checks PASS. Browser/viewport appearance is NOT_RUN; user checks should include the reported 1159×667 window and narrow layout. No backend/database/process changes or restart.

## 2026-11-17 compact Staff, Pass and Audit pages

The remaining three admin tasks now match Overview's compact header/control/spacing system at >=800px wide and >=620px high; smaller/shorter/zoomed windows reflow naturally. Their Filter buttons open centered modals. Apply commits criteria; Cancel/X/Escape/outside click discard drafts. Staff search covers the whole loaded authorized directory and stays out of URLs/storage. Inventory filters retain whole-stock server queries and reset to page 1. Audit supports the existing independent business-event and configuration-history scopes and validates date ranges up to 366 MYT days.

Staff has Filter/Refresh/Create account controls, a scrollable directory and fixed count/protection footer. Inventory has Filter/Settings/Refresh/Add pass in its header, compact stock metrics, a scrollable table and visible pagination. Existing enrollment/card-action dialogs retain their exact confirmation/version/UNKNOWN handling. Audit lists have sticky headers/internal scrolling; selected safe details scroll independently beside the table at desktop/tablet widths, while smaller screens stack naturally. Existing audit tabs and Previous/Next/Refresh remain visible outside the table region. The shared filter modal handles first-field focus and safe focus return when a refresh temporarily disables its trigger.

Checks: frontend build/lint, planning and diff checks PASS; existing Vite chunk-size notice remains. No backend/database changes, migration, service restart or business commands. Browser/modal/focus/viewport/business acceptance NOT_RUN. User checks should include all three pages at 1480×667 and 920×667, enough rows to require scrolling, sticky headers/footer controls, Apply vs Cancel/reset-on-reopen, selected long audit records, inventory pagination reset, and existing create/edit/grant/enroll/lost/disable/restore/UNKNOWN flows. Overview and its filtered details/export behavior are retained.

## 2026-11-24 single Active/Inactive status

This increment supersedes the earlier counter-grant/staff-access controls above. Staff management has one Account status selector. Active COUNTER_STAFF can sign in and manage visitors and passes after password setup; Inactive cannot sign in or use existing sessions. ADMIN keeps its administrator permissions. Saving remains versioned, audited and revokes old sessions; the last ready administrator remains protected.

The separate staff-access endpoint is removed. The session's staffAccessEnabled field is derived from account status, role and completed password setup. The immutable V12 migration and its unused legacy column remain for compatibility; no new migration or account data rewrite is required. All currently active staff, including accounts whose old staff access was disabled, receive operational access under the new rule. Review account statuses before deliberately switching to the new release. Build frontend and backend together; an already running version does not change automatically.

User-run checks (NOT_RUN):

1. In Staff management, verify only Active/Inactive appears and the separate Enable/Disable staff access action is absent.
2. Deactivate a signed-in staff account. Verify old tabs cannot use QR, review, issue or return; fresh sign-in fails.
3. Reactivate the account. Verify fresh sign-in can manage visitors/passes, including a new staff account after password setup, without an extra access grant.
4. Verify pending password setup still restricts business APIs, ADMIN cannot handle visitors, the last ready admin cannot be deactivated/demoted, and concurrent stale account edits require reload.

No application/database/service was started or restarted, no email sent and no migration executed for this increment. Check results are recorded in planning/10_BASELINE_REVIEW.md.
