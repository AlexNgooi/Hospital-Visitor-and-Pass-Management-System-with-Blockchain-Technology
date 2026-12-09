# 最新版：本机运行与多页面操作

2026-12-09 Git publication scope: the user explicitly requested local/GitHub main synchronization through pass-details-cleanup checkpoint `072559b`, including Recent events/Open Audit and hidden method/source facts. Publication does not replace the already-running `07e8211` UI implementation, restart app/worker processes, migrate data or copy private files. Earlier no-merge/no-push wording retains its source-delivery-stage meaning. Current runtime remains the pass-details-cleanup worktree below.

## 2026-12-09 Pass details facts cleanup runtime

Implementation `07e8211` on `codex/pass-details-cleanup` is running from `C:/Users/alexy/.codex/worktrees/pass-details-cleanup/FYP Dev`, based on the recent-events branch. Pass details hides Enrollment method and Data source; its facts panel retains visible pass code, status and category. Recent events/Open Audit, lifecycle actions, API/source guards and persisted provenance remain unchanged. No database or backend-source change.

Frontend build/lint/test-source typing passed; unchanged backend package/classpath and worker build were prepared in the new worktree. Existing patient/worker configuration readiness passed. Complete backup `2026-12-08T16-04-59-905Z-4b421f` (2026-12-09 MYT) was verified before owned stop: nonempty 624989-byte SQL dump, matching original keys and complete marker/owner. Old launcher 30356 exited and ports/lock released. Restart reused original runtime-root, explicit patient and worker files and --no-migrate without private file copies/edits.

Observed launcher 38744 READY, backend 5968 health HTTP200/Flyway disabled, frontend 8188 Admin cards HTTP200 and served detail source with the two labels absent and Recent events retained; managed worker 24880 connected. Application schema remains successful V14. JAR SHA256 `10587976142c81ebbe0ceb42df319c1f356d34df065949943751374ca01e55e4`. Browser/business/SQL acceptance remains user-run / NOT_RUN. No migration, reseed, MySQL restart, manual proof transaction, main merge or push. Logs: original runtime tmp/manual-demo-native/pass-details-cleanup-launcher.stdout.log/.stderr.log and shared backend/frontend/worker logs.

Already running. For later stop/start, use the previous runtime command with this checkout path, preserving both explicit credential flags:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/pass-details-cleanup/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --patient-database-config 'C:/Users/alexy/AppData/Local/HSAAS/patient-dataset/patient-reader.native.env' --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Documentation-only recording does not restart the app. Earlier runtime entries below are historical.

## 2026-12-08 Pass recent events runtime

Implementation `b4b532c` on `codex/pass-recent-events` is running from `C:/Users/alexy/.codex/worktrees/pass-recent-events/FYP Dev`. Admin Pass details now shows Recent events: at most the latest Issued, Returned and Registered entry, newest first, with event name and MYT timestamp only. A dedicated ADMIN read selects each type across the complete card history, so Registered is not lost behind the old 100-event page. Open Audit leads to full history/details and is disabled during pending/UNKNOWN commands. Existing Audit, staff history and lifecycle writes are unchanged.

Backend skip-tests package/classpath, frontend build/lint/test-source typing, prepared unchanged worker build and source/API/planning/diff checks passed. Complete backup `2026-12-08T15-56-42-839Z-5e3f61` was verified before owned stop: 606329-byte SQL dump, nonempty complete marker with correct owner, and keys matching original persisted keys. Old launcher 31604 exited and app ports/lock released. The replacement reused original runtime-root and explicit patient/worker configurations with --no-migrate. No migration, dataset mutation, MySQL restart, secret copy/edit, main merge or push.

Observed launcher 30356 READY, backend 23564 health HTTP200 and JVM user.dir in this worktree, frontend 35752 Admin cards HTTP200 with served Recent events/summary-client/Audit link source, and managed worker 37720 connected. Backend explicitly disables Flyway; application schema remains successful V14. Packaged lifecycle controller/service/store bytes match compiled output. JAR SHA256: `eefe10c145ef84c87d83d30c39c832cd8769cb27e9ee583d5387e0bda6ff7162`. The new protected summary query, modal/link behavior and browser/business/SQL/fault/concurrency acceptance remain user-run / NOT_RUN; no test business record or manual proof transaction was created.

Already running at [Pass management](http://127.0.0.1:15417/admin/cards). Logs remain under original runtime-root: tmp/manual-demo-native/pass-recent-events-launcher.stdout.log/.stderr.log and shared backend/frontend/blockchain-worker logs. For a later deliberate restart:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/pass-recent-events/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --patient-database-config 'C:/Users/alexy/AppData/Local/HSAAS/patient-dataset/patient-reader.native.env' --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Documentation-only recording does not restart the app. Earlier runtime/publication entries below remain historical.

2026-12-08 Git publication scope: the user explicitly requested local/GitHub main synchronization of patient-database integration through `73f1b9f`. Publication does not replace the already-running `e1b912d` implementation, restart the app/worker, migrate either database or copy private files. Earlier no-merge/no-push statements retain their source-delivery-stage meaning. Current runtime remains the patient-dataset worktree described below; publication scope belongs to planning/10_BASELINE_REVIEW.md.

## 2026-12-08 Penjaga patient database runtime

Implementation `e1b912d` on `codex/patient-dataset-integration` is running from `C:/Users/alexy/.codex/worktrees/patient-dataset-integration/FYP Dev`. Penjaga MRNs query the operator-imported independent patient database through a separate view-only account/pool. MRN syntax no longer requires DEMO-MRN; name/Ward/bed come from SQL and the matching active HSAAS Ward. Latest main UI, grant/CSRF/proof and manual staff review remain. Setup, limits and user-run MRNs: [patient database](MANUAL_PATIENT_DATABASE.md).

The operator provisioned the reader, added WARD_3A/WARD_3B/WARD_4A and updated its private credential themselves. Read-only patient-check then passed: view-only grants, six view columns and active catalogue mappings. Backend skip-tests package/classpath, frontend build/lint/test-source typing, prepared unchanged worker build and syntax/API/planning/diff checks passed before switching.

Native backup `2026-12-08T15-25-15-908Z-9131dd` was verified complete before owned stop: nonempty 594369-byte database.sql, keys.json matching original persisted keys and correct complete.json owner. The old launcher exited and all three app ports/lock released. Restart reused original runtime-root, app/worker private files and both explicit integration files with --no-migrate. No migration, reseed, MySQL restart, private app/worker config/key copy/edit, main merge or push occurred. This application backup excludes the independent patient schema; the integration does not modify that dataset.

Observed: launcher 31604 READY; backend 15768 health HTTP200 and JVM user.dir in this worktree; frontend 1920 login HTTP200 and new served MRN rule/lookup copy; managed Sui worker 4780 connected. Patient View has 12 rows and one other reader connection (backend pool); no patient values were selected for readiness. App schema remains hsaas_manual_native V14 success and the backend explicitly disables Flyway. Packaged adapter bytes match compiled output. JAR SHA256: `3c35213a672ad91782e057ecf3ad1375fea3225d62e97a51e66d2eecf97729c3`.

Browser/QR/MRN submission/approval, SQL test suites, fault/concurrency and restore acceptance remain user-run / NOT_RUN. No test registration or manual proof transaction was created. Entry: [HSAAS login](http://127.0.0.1:15417/login). Logs remain under original runtime-root: tmp/manual-demo-native/patient-dataset-integration-launcher.stdout.log/.stderr.log and shared backend/frontend/blockchain-worker logs. Already running; later deliberate restart:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/patient-dataset-integration/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --patient-database-config 'C:/Users/alexy/AppData/Local/HSAAS/patient-dataset/patient-reader.native.env' --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Documentation-only recording does not restart the app. Earlier runtime entries below are historical.

## 2026-12-07 Admin row action icons

The live app uses `c66b8c4` on `codex/hsaas-admin-icon-actions` at `C:/Users/alexy/.codex/worktrees/hsaas-admin-icon-actions/FYP Dev`. Staff and Destination use gear-only Edit buttons. Pass Management matches Audit with an eye-only View details button. Native hover labels and row-specific accessible names identify the existing actions.

Verified complete backup `2026-12-07T15-30-47-159Z-d7a24b` before the owned stop. Launcher 23624 reached READY with the existing runtime root and worker configuration and `--no-migrate`. Health, the Admin routes, and the served icon buttons and hover labels were verified. The worker connected and schema V14 remains successful. Browser hover and business acceptance remain NOT_RUN. Use the start and stop commands below with the new checkout path. Logs are `tmp/manual-demo-native/hsaas-admin-icon-actions-launcher.stdout.log` and `.stderr.log`.

## 2026-12-07 Admin chart and audit detail polish

The live app uses `f5420c3` on `codex/hsaas-admin-detail-polish` at `C:/Users/alexy/.codex/worktrees/hsaas-admin-detail-polish/FYP Dev`. Overview uses larger trend plots, donut charts and legends with the same page scroll. Audit details use the Pass details modal styling and icon-only row buttons. Staff and Destination Edit buttons show a gear.

Verified complete backup `2026-12-07T15-23-36-192Z-7773df` before the owned stop. Launcher 12876 reached READY with the existing runtime root and worker configuration and `--no-migrate`. Health, Admin routes and served chart, audit, staff and destination source were verified. The worker connected and schema V14 remains successful. Browser and business acceptance remain NOT_RUN. Use the start and stop commands below with the new checkout path. Logs are `tmp/manual-demo-native/hsaas-admin-detail-polish-launcher.stdout.log` and `.stderr.log`.

## 2026-12-07 Admin Overview page scrolling

The live app uses `c83b603` on `codex/hsaas-admin-page-scroll` at `C:/Users/alexy/.codex/worktrees/hsaas-admin-page-scroll/FYP Dev`. Overview has a summary screen and four chart screens using native scroll snap below the sticky top bar. Short or narrow viewports use continuous document scrolling.

Verified complete backup `2026-12-07T15-09-14-611Z-37ca8d` before the owned stop. The replacement uses the existing runtime root and configured worker with `--no-migrate`. Launcher 25224 reached READY, backend health and Overview entry returned HTTP 200, the served snap CSS and four chart sections were verified, and the worker connected. Schema V14 remains successful. Browser scrolling and business acceptance remain NOT_RUN. Use the start and stop commands below with the new checkout path. Logs are `tmp/manual-demo-native/hsaas-admin-page-scroll-launcher.stdout.log` and `.stderr.log`.

## 2026-12-07 Mobile visitor registration

The live app uses `68eddab` on `codex/hsaas-mobile-registration` at `C:/Users/alexy/.codex/worktrees/hsaas-mobile-registration/FYP Dev`. The visitor form uses a compact branded header, single column on phones, 48px mobile fields and actions, short step labels, and a single page scroll through review and consent. MRN feedback stays by its controls, and IC accepts the device's numeric keyboard while licence and MRN use the full keyboard.

The native control verified complete backup `2026-12-07T14-54-21-376Z-e4ec8a` before the owned stop. The replacement uses the original runtime root and worker configuration with `--no-migrate`. Launcher 19980 reached READY, with backend health, registration entry HTTP 200, served registration styles and modules verified, and worker connected. Schema V14 remains successful. Phone QR, soft keyboard, browser and business acceptance remain NOT_RUN. Use the start and stop commands below with the new checkout path. Logs are `tmp/manual-demo-native/hsaas-mobile-registration-launcher.stdout.log` and `.stderr.log`.

## 2026-12-07 Warm sign-in background with hospital sign

The live app uses `270ac27` on `codex/hsaas-auth-warm-hsaas` at `C:/Users/alexy/.codex/worktrees/hsaas-auth-warm-hsaas/FYP Dev`. Both sign-in screens use the generated dusk image with the original composition, warm entrance lights, and the red HOSPITAL PENGAJAR UPM sign. Compact viewport sizing is retained.

The native control verified complete backup `2026-12-07T14-48-55-943Z-2982f5` before the owned stop. The replacement reuses the existing runtime root and configured worker with `--no-migrate`. Launcher 25724 reached READY, with health, login, served CSS and exact JPEG bytes verified. The worker connected and schema V14 remains successful. Browser visual and business acceptance remain NOT_RUN. Use the start and stop commands below with the new checkout path. Logs are `tmp/manual-demo-native/hsaas-auth-warm-hsaas-launcher.stdout.log` and `.stderr.log`.

## 2026-12-07 Daylight sign-in background

The live app uses `a3d7ba6` on `codex/hsaas-auth-daylight`, from `C:/Users/alexy/.codex/worktrees/hsaas-auth-daylight/FYP Dev`. The generated daylight image follows the user's reference and preserves the recognizable facade and red hospital sign. Both auth screens use it through the shared glass layout with the compact viewport sizing.

Verified complete backup `2026-12-07T14-43-28-073Z-969433` before the owned stop. The launcher reused the existing runtime root and worker configuration with `--no-migrate`. Launcher 3772 reached READY, backend health and login returned HTTP 200, the served CSS and new JPEG were verified, and the worker connected. The dedicated schema remains V14 successful. Browser visual and business acceptance remain NOT_RUN. Use the start and stop commands below with the new checkout path. Logs are `tmp/manual-demo-native/hsaas-auth-daylight-launcher.stdout.log` and `.stderr.log` under the existing runtime root.

## 2026-12-07 Compact sign-in runtime

The running app uses `75449ab` on `codex/hsaas-auth-fit`, from `C:/Users/alexy/.codex/worktrees/hsaas-auth-fit/FYP Dev`. Sign-in and first password setup size their shared glass card to the available viewport. Short windows use tighter spacing and the original asset's blank logo margins are cropped in CSS. Content can still reflow at high zoom or with the mobile keyboard open.

Verified complete backup `2026-12-07T14-35-22-073Z-6fd1f9` before the owned stop. The new launcher reused the existing runtime root and worker configuration with `--no-migrate`. Observed READY (32620), backend health and login HTTP 200, both refreshed auth modules and their CSS, the original photo, and a connected worker. Schema V14 remains successful. Browser and business acceptance remain NOT_RUN. The entry remains [HSAAS login](http://127.0.0.1:15417/login). Reuse the start and stop commands in the previous entry with this new checkout path. Launcher logs are `tmp/manual-demo-native/hsaas-auth-fit-launcher.stdout.log` and `.stderr.log` under the existing runtime root.

## 2026-12-07 HSAAS UI refresh runtime

The running app uses UI implementation `30587e4` on `codex/hsaas-ui-refresh`, from `C:/Users/alexy/.codex/worktrees/hsaas-ui-refresh/FYP Dev`. This integrates the login and visitor registration, counter staff, and administration UI branches. The frontend uses the original hospital photo and UPM logo. Sign-in errors appear at the top left, and visitor validation errors appear next to their fields.

Verified complete native backup `2026-12-07T14-26-02-125Z-c98ca6` before stopping the previous owned app and worker. The replacement reused the original runtime root and worker configuration with `--no-migrate`. Launcher READY, backend health and login HTTP 200, refreshed source and original asset bytes served, and managed worker connected. The dedicated schema remains V14 successful, with Flyway disabled. Launcher 20892, backend 11644, frontend 23508, worker 4052. Browser, business and SQL test acceptance remain NOT_RUN.

The local entry is [HSAAS login](http://127.0.0.1:15417/login). Logs are `tmp/manual-demo-native/hsaas-ui-refresh-launcher.stdout.log` and `.stderr.log` under the original runtime root. Later deliberate stop/start:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/hsaas-ui-refresh/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

The runtime entries below describe earlier switches.

2026-12-07 subsequent Git publication: the user explicitly requested local/GitHub main synchronization for the account-security work through `66bd4e2`. Git publication does not replace the already-running source/JAR or restart application/worker processes. The runtime below remains current; earlier no-merge/no-push statements describe their source-delivery stage. Publication scope belongs to planning/10_BASELINE_REVIEW.md.

## 2026-12-07 current account-error toast runtime

Implementation `f571810` on `codex/account-errors-toast` is running from `C:/Users/alexy/.codex/worktrees/account-errors-toast/FYP Dev`. Account create/edit/reset command errors now use the existing ToastNotice instead of an inline red error panel. Repeated failures receive a new revision; incorrect administrator-password feedback remains associated with the field and restores input focus. UNKNOWN recovery actions remain in the dialog. Backend rules and 24-hour temporary validity are unchanged.

Frontend build/lint/test-source typing, unchanged backend skip-tests package/classpath, prepared worker build and planning/diff checks passed. Native backup `2026-12-07T11-46-14-145Z-efcd01` was verified complete before owned stop. Old ports/lock released; restart reused original runtime-root/private files and explicit worker with --no-migrate. READY, backend health/login HTTP200, served shared-toast/revision/password-field source, 24-hour copy and connected worker were observed. Flyway disabled; schema remains V1-V14 successful. Launcher 21012, backend 20708, worker 35484. No account/password command, browser/business/SQL test, migration, MySQL restart or manual proof command was executed. No private config/key edits/copies, main merge or push. Business/focus/toast acceptance remains user-run / NOT_RUN.

Logs under original runtime-root: `tmp/manual-demo-native/account-errors-toast-launcher.stdout.log`, `.stderr.log`, shared backend/frontend and blockchain-worker logs. Already running; later stop/start:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/account-errors-toast/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Documentation-only recording does not restart the application. Earlier runtime entries below are historical.

## 2026-12-07 current 24-hour temporary-password runtime

Implementation `0070996` on `codex/temporary-password-24h` is running from `C:/Users/alexy/.codex/worktrees/temporary-password-24h/FYP Dev`. Newly generated temporary passwords now expire 24 hours after issuance across creation, reset, offline recovery and initial bootstrap. The UI displays 24-hour validity. Existing stored expiry timestamps are not rewritten; personal-password completion and explicit replacement still invalidate prior credentials immediately. Current behavior/manual acceptance: [MANUAL_PASSWORDS](MANUAL_PASSWORDS.md).

Frontend build/lint/test-source typing, backend skip-tests package/classpath, prepared unchanged worker build and planning/diff checks passed. The packaged TemporaryPasswords class matches the compiled output; bytecode uses Duration.ofDays(1). JAR SHA256: `d0719a96121211546c82ed1d4852c1cf2141bac6ecc11f2686cb8a7ac2b2d812`.

Complete native backup `2026-12-07T11-33-14-733Z-a1d92e` was verified before owned stop. Old ports/lock released; replacement uses the original runtime-root/private files, explicit configured worker and --no-migrate. Launcher READY, backend health/login HTTP200, served 24-hour copy with old 30-minute copy absent, one connected managed watch worker and schema V1-V14 success were observed. Launcher 30764, backend 34944, worker 10660. No configuration/key copy or edit, migration, MySQL restart, account/password write or manual proof command was performed. Tests, expiry/login/reset/browser/business acceptance remain user-run / NOT_RUN. No main merge or push.

Logs: original runtime-root `tmp/manual-demo-native/temporary-password-24h-launcher.stdout.log`, `.stderr.log`, shared backend/frontend and blockchain-worker logs. Already running; later stop/start:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/temporary-password-24h/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Documentation-only recording does not restart the app; earlier runtime entries retain their historical scope.

## 2026-12-07 current temporary-password runtime

Implementation `a7e1c9f` on `codex/temporary-password-setup` is running from `C:/Users/alexy/.codex/worktrees/temporary-password-setup/FYP Dev`. New ADMIN/COUNTER_STAFF accounts and explicit resets use generated 30-minute temporary credentials followed by required personal-password setup. Reset password is inside Edit. Existing ready accounts keep their credentials. Workflow, recovery and user-run checks: [MANUAL_PASSWORDS](MANUAL_PASSWORDS.md).

Native backup `2026-12-07T11-21-19-979Z-8ed3a7` completed; nonempty database.sql/keys.json/complete.json and the completion owner were verified. Owned stop released the previous app/worker, ports and launcher lock. The replacement reused the original runtime-root, unchanged private files and explicit worker configuration with --no-migrate. No private file was edited or copied across checkouts.

Observed: launcher READY; backend health/frontend login HTTP 200; served AccountDialog with Confirm reset/password-reset endpoint, forced PasswordSetupPage and directory Edit integration; one managed watch worker connected; backend explicitly has Flyway disabled. Schema diagnostics remain V1-V14 successful before/after startup. Launcher PID 33536, backend 29216, worker 24520. Packaged JAR SHA256: `A06C6B1E1AC74347E38CD04CB0EDE8CB8AEFF55C9B69E8A686931B6B7575DA55`.

Frontend build/lint/test-source typing, backend skip-tests package/classpath, unchanged worker build, recovery-helper syntax and planning/diff checks passed. Tests were skipped; account creation/reset/login, recovery, browser/business/SQL/concurrency acceptance remain user-run / NOT_RUN. No migration, initialization, MySQL restart, manual proof transaction, merge main or push. Source/startup readiness is not business acceptance.

Entry: `http://127.0.0.1:15417/admin/users`. Logs remain under the original runtime-root: `tmp/manual-demo-native/temporary-password-setup-launcher.stdout.log`, `.stderr.log`, `backend.log`, `frontend.log` and append-only `blockchain-worker.log`. Already running; later stop/start commands:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/temporary-password-setup/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Documentation-only handoff commits do not trigger another restart. Earlier runtime entries below remain historical.

## 2026-12-07 current visitor-lokasi-dropdown runtime

Implementation `4778193` on `codex/visitor-lokasi-dropdown` is now running from `C:/Users/alexy/.codex/worktrees/visitor-lokasi-dropdown/FYP Dev`. Vendor/Contractor registration Lokasi uses a native dropdown with visible removable selections, preserving ordered multi-location submission. Frontend build/lint/test-source typing passed; unchanged backend package/classpath and worker build were prepared in the new worktree. Under standing startup authorization, complete native backup `2026-12-07T10-15-16-597Z-bffd63` was verified by SQL/keys/complete marker presence, and the previous owned app/worker/lock exited before the new start. Original runtime-root, private files and explicit worker binding remain in place with --no-migrate; no private file edit or cross-checkout copy.

Observed: launcher READY, backend health/frontend login HTTP 200, one managed worker DB connection, served registration source using LocationSelect and its native select/selected-location list without location checkboxes. Schema remains hsaas_manual_native V14 success with Flyway disabled. No QR/grant generation, registration/business submission, manual proof command, migration, initialization, MySQL restart or contract publication was performed. Browser/keyboard/registration/business acceptance remains user-run / NOT_RUN; use a valid existing QR entry for manual registration checks.

Logs under the original runtime-root: `tmp/manual-demo-native/visitor-lokasi-dropdown-launcher.stdout.log`, `.stderr.log`, and shared `blockchain-worker.log`. App/worker are already running; later stop/start commands are:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/visitor-lokasi-dropdown/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Retain the explicit worker flag because the private native JSON path remains unchanged. Older runtime descriptions below are historical; documentation-only commits do not trigger another restart.

## 2026-12-07 current synchronized-password runtime

Implementation `d773a86` on `codex/staff-password-sync` is running from `C:/Users/alexy/.codex/worktrees/staff-password-sync/FYP Dev`. Both account-form eye buttons now show/hide both password fields and icons together. Frontend build/lint/test-source typing and prepared backend/worker builds passed. Under the standing startup authorization, complete native backup `2026-12-07T10-09-38-332Z-988221` was verified by SQL/keys/complete marker presence, then the previous owned app/worker/lock exited before startup with the original runtime-root, explicit worker configuration and --no-migrate. Private configuration/keys were not edited or copied across checkouts.

Observed: launcher READY, backend health/frontend login HTTP 200, one managed worker DB connection, and served source using one visibility state for both input types and both eye controls. Schema remains hsaas_manual_native V14 success with Flyway disabled. No account/password command, synthetic business event, manual Verify/Retry/replay, migration, initialization, MySQL restart or contract publication was performed. Browser/visual/keyboard/password/business acceptance remains user-run / NOT_RUN.

Current entry: `http://127.0.0.1:15417/admin/users`; logs under the original runtime-root are `tmp/manual-demo-native/staff-password-sync-launcher.stdout.log`, `.stderr.log` and shared `blockchain-worker.log`. Already running; later stop/start commands are:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/staff-password-sync/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

The native JSON worker path remains untouched; retain the explicit worker-file flag. Earlier independent-toggle runtime descriptions below are historical and superseded by this synchronized behavior. Documentation-only commits do not restart applications.

## 2026-12-07 current staff-password-eye runtime

Under the user's standing change-and-start authorization, implementation `889d165` is now running from `C:/Users/alexy/.codex/worktrees/staff-password-eye/FYP Dev` (`codex/staff-password-eye`). Frontend build/lint/test-source typing passed; unchanged backend package/classpath and worker build were prepared in this worktree. Complete native backup `2026-12-07T10-05-10-308Z-ea058c` was verified by SQL/keys/complete marker presence before stopping the previous owned app/worker and waiting for all old processes/lock to exit. Original runtime-root/private files remain in place without edits or cross-checkout copies.

Launcher READY, backend health/frontend login HTTP 200, one managed worker DB connection and served account source containing two independent eye toggles with the old checkbox absent were observed. Database remains hsaas_manual_native V14 success with Flyway disabled. No account/password mutation, synthetic business event, manual proof command, migration, initialization, MySQL restart or contract publication was performed. Browser/visual/password/business acceptance remains user-run / NOT_RUN.

Current entry: `http://127.0.0.1:15417/admin/users`. Logs under the original runtime-root are `tmp/manual-demo-native/staff-password-eye-launcher.stdout.log`, `.stderr.log`, and shared `blockchain-worker.log`. Current app/worker are already running; the commands below are for a later stop/restart only:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/staff-password-eye/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

The native JSON worker selection remains untouched, so retain the explicit worker-file flag. Older runtime entries below are historical. Documentation-only handoff changes do not trigger another restart.

## 2026-12-07 current shared-pass-deadline runtime and startup authorization

The user now authorizes starting the latest native application after each functional fix/change passes necessary source/build checks, without another startup prompt. Use the existing complete backup, owned application/worker stop, original runtime-root/private files and explicit --no-migrate workflow. Start the configured managed Sui worker alongside the app and verify readiness/served source. Failed preparation/backup leaves the old runtime in place. Documentation-only handoff commits do not cause another restart. This authorization does not include migrations, MySQL/unrelated service control, external deployment, business/browser tests, merge main, push or another integration.

Applied immediately to implementation `cf73613` on `codex/shared-pass-deadline`, worktree `C:/Users/alexy/.codex/worktrees/shared-pass-deadline/FYP Dev`. Backup `C:/Users/alexy/Documents/FYP Dev/Implementation/tmp/manual-demo-native/backups/2026-12-07T09-52-52-281Z-dc25d3` completed and SQL/keys/complete marker presence was verified without displaying contents. The previous Destination launcher/backend/frontend/worker exited and released the lock before the new startup. No private configuration/key was edited or copied across checkouts.

Observed: launcher READY; backend health/frontend login HTTP 200; one owned --watch worker DB connection; served issue source contains one datetime-local definition, the shared-deadline group and inline minus removal. The dedicated database remains successful V14, Flyway disabled. No registration/pass command, manual Verify/Retry/replay, initialization, migration or contract publication was performed. Startup/source readiness does not constitute browser/business/SQL/concurrency/replay/crash-recovery acceptance, which remains NOT_RUN.

Current staff entry: `http://127.0.0.1:15417/staff/registrations`. Logs under the original runtime-root are `tmp/manual-demo-native/shared-pass-deadline-launcher.stdout.log`, `.stderr.log` and the shared append-only `blockchain-worker.log`. The latest app/worker are already running. Exact later stop/start commands are:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/shared-pass-deadline/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Keep the explicit worker-file flag unless the user saves the optional native JSON path; that private file has not been changed. Older runtime entries below retain their historical scope.

## 2026-12-07 current destination automatic-audit runtime

The user's explicit “启动最新版本” request authorized switching to `codex/destination-auto-audit`, implementation `884f20b`, at `C:/Users/alexy/.codex/worktrees/destination-auto-audit/FYP Dev`. Before stopping the previous owned application/worker, a complete native backup was saved at `C:/Users/alexy/Documents/FYP Dev/Implementation/tmp/manual-demo-native/backups/2026-12-07T09-15-54-901Z-378a88`; database.sql/keys.json/complete.json presence was verified without displaying contents. The old launcher/backend/frontend/worker all exited and released their lock before the new start.

Current launcher reached READY, backend health/frontend login returned HTTP 200, and one owned --watch worker reported its DB connection. Served frontend source contains the reason-free destination form and all five requested action labels. The dedicated native schema remains successful V14 with Flyway disabled. Existing proof counts remain eleven CONFIRMED / VERIFIED; no test destination/business event or manual Verify/Retry/replay was created. Browser/business/SQL/crash-recovery acceptance remains user-run / NOT_RUN. Private files/keys stay in place without edits or copies across checkouts; no MySQL restart, migration, initialization or contract publication occurred.

Current entry: `http://127.0.0.1:15417/admin/destinations`. Logs under the original runtime-root are `tmp/manual-demo-native/destination-auto-audit-launcher.stdout.log`, `.stderr.log` and the shared append-only `blockchain-worker.log`. The app and worker are already running; the following commands are for a later deliberate stop/restart only:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/destination-auto-audit/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

The optional native JSON worker path remains untouched; keep the explicit worker-file flag on subsequent starts. Earlier startup selections below retain their historical scope.

## 2026-12-07 automatic Blockchain worker source

Implemented on `codex/audit-worker-autosync` in `C:/Users/alexy/.codex/worktrees/audit-worker-autosync/FYP Dev`. This section supersedes the separate-worker startup instructions below for this new source only. Initial source delivery did not switch the running application; the subsequent explicitly authorized startup is recorded next.

The user's subsequent “启动” request authorized the switch to implementation `95b137e`. Complete native backup `2026-12-07T08-15-16-397Z-0275ef` was saved before the old owned app was stopped; database.sql/keys.json/complete.json presence was verified without displaying contents. The new launcher reuses the original runtime-root and private files in place with `--no-migrate` and the explicit worker-file flag shown below. No private configuration was edited or copied across checkouts. Launcher READY, backend health/frontend login HTTP 200, managed worker DB connection and served automatic-refresh source were observed. The eight existing pending records were normally submitted/reconciled: all eleven captured records are now CONFIRMED / VERIFIED, with independent public Testnet transaction reads reporting eleven successes. No synthetic business record, manual Verify/Retry/replay, migration, initialization, MySQL restart or contract publication was performed. Browser/business acceptance and crash/shutdown recovery tests remain NOT_RUN.

Launcher stdout/stderr are `tmp/manual-demo-native/audit-worker-autosync-launcher.stdout.log` / `.stderr.log` under the original runtime-root; worker output appends to `blockchain-worker.log`. The managed worker is now owned by this application's stop control, replacing the earlier separately managed lifecycle. The launch used the CLI flag; the optional `blockchainWorkerConfig` property has not been added to the user's private JSON. Reuse the full command below on later restarts unless the user saves that optional path.

Normal start/resume can now start one owned Sui worker alongside the application. Select the existing absolute private env-file path using `--blockchain-worker-config`, or set `blockchainWorkerConfig` once in the existing runtime's ignored `infra/.env.native.json`. Example property value: `"C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env"`. Omission/null keeps Blockchain disabled unless public capture was explicitly requested; capture without a paired worker is rejected before applications start. No private file is copied, discovered or rewritten.

The private file must select `BLOCKCHAIN_MODE=testnet`, the native schema/port, a separate worker account and the existing public deployment. This native opt-in sets `HSAAS_SUI_WORKER_ENABLED=true` in the worker process only, even if the private template retains false. Public coordinates are taken from that same file for backend capture; its credentials reach only the worker. An additional `--blockchain-config` must agree exactly. Unknown env keys, application/root DB credentials and another DB binding are refused. Existing key validation stays inside the worker.

Prepare frontend/backend artifacts as described below. Also prepare the worker without running it:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/audit-worker-autosync/FYP Dev/Implementation/sui-worker'
pnpm.cmd install --frozen-lockfile --ignore-scripts
pnpm.cmd run build
```

For the existing migrated runtime, the following is the **current start command**, already running after the authorized switch. Do not start a second application or standalone worker. Before a later deliberate restart, use this launcher's backup/stop controls.

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/audit-worker-autosync/FYP Dev'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

With `blockchainWorkerConfig` saved in native JSON, the same start/resume command can omit both Blockchain flags. Stop through the same launcher's `stop --runtime-root ...`, or Ctrl+C. Backend, web and worker are owned together; MySQL/data/keys remain untouched. Initialize/restore never load the saved worker selection and reject explicit integration flags. Do not start a second manual worker against the same wallet.

The launcher reports worker connection separately from application READY, appends sanitized worker output to `tmp/manual-demo-native/blockchain-worker.log`, and retries worker exits after 5/10/20/40/60 seconds (capped at 60). A worker outage leaves business operations available and preserves the durable queue. Shutdown requests completion of the current job, forcing exit after 15 seconds if needed; saved submission evidence is reconciled on the next run using the existing worker protocol. It never enables automatic signed-transaction replay.

Audit proof details refresh using GET every five seconds while visible, pause in hidden tabs, refresh on return, and abort on closing/changing the selected record. Failed reads retain a stale result; lost authorization clears it and stops polling. Verify/Retry remain explicit actions. Business commands still finish after their local transaction, without waiting for Testnet.

Checks and remaining user-run acceptance are recorded in planning/10. The explicit startup/queue/public-transaction observations above do not imply full browser/business/crash-recovery acceptance.

## 2026-12-07 WhatsApp removal and sticky-header source

The user discontinued WhatsApp notification, requested its complete implementation saved to a new GitHub branch, main cleaned locally/remotely, and the cleaned version opened. The archive is `codex/whatsapp-notification-archive` at `84c6c24`; current main cleanup is prepared in `C:/Users/alexy/.codex/worktrees/remove-whatsapp-from-main/FYP Dev`. It preserves the registration audit INSERT fix `7a4f318`, Overview charts and the sticky topbar. Messaging navigation, opt-in, enqueue/worker/provider/callback code and configuration entry points are removed; there is no sending mode to enable.

Applied V14 SQL and existing tables/data are retained unchanged as migration/history compatibility. Retired v4 successful-command replay and inert NOT_ENABLED/null capability fields remain; new notification opt-ins are rejected. The native launcher keeps the existing restore-only guard for historical pending snapshots but does not query notification tables on normal startup. No database cleanup/migration, secret copy or worker lifecycle action is part of this removal. Sui capture uses the existing public coordinates.

The authorized switch is complete: implementation `fee2663` reached launcher READY; backend health and frontend login returned HTTP 200. Served source confirms the notification feature and form checkbox are absent and the sticky topbar is present. Capabilities report NOT_ENABLED for retired notifications and TESTNET_CONFIGURED for the retained Sui capture. This is startup/source readiness, not browser/business acceptance. A complete backup preceded stopping the old owned vendor-fix application: `C:/Users/alexy/Documents/FYP Dev/Implementation/tmp/manual-demo-native/backups/2026-12-07T07-14-35-557Z-bbe189`; file/marker presence was verified without displaying contents. Launcher output is `without-whatsapp-launcher.stdout.log` / `.stderr.log` under the existing runtime log directory. The independent Sui worker was neither started nor stopped.

Current restart command, only when explicitly requested; the application is already running:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/remove-whatsapp-from-main/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-config 'C:/Users/alexy/.codex/worktrees/remove-whatsapp-from-main/FYP Dev/Implementation/infra/blockchain.testnet.json'
```

Entry remains `http://127.0.0.1:15417/admin`; the same runtime-root, database and keys are reused. Never start a second instance. The mixed Blockchain/WhatsApp deployment instructions below are historical; current main has no WhatsApp option. Browser/business acceptance stays user-run / NOT_RUN.

## 2026-12-07 user-authorized vendor registration fix startup

The user's “启动新的” request authorized switching the owned application to `codex/vendor-registration-fix`, implementation `7a4f318`, at `C:/Users/alexy/.codex/worktrees/vendor-registration-fix/FYP Dev`. The shared audit INSERT now has seven placeholders for seven columns/bindings; the former mismatch rolled back audited registration submissions. Backend skip-tests packaging, frontend build and launcher preflight passed. The launcher reached READY at approximately 12:01 MYT, with backend health and frontend login both HTTP 200. Vendor submission, original-command recovery and staff queue acceptance remain user-run / NOT_RUN.

Before stopping the previous owned application, a complete backup was saved at `C:/Users/alexy/Documents/FYP Dev/Implementation/tmp/manual-demo-native/backups/2026-12-07T04-00-51-271Z-1fdc6b`; database.sql, keys.json and complete.json presence was verified without displaying contents. The existing runtime-root, native data and keys were reused in place. The dedicated schema reported successful V14 before and after the switch; Flyway was disabled. No initialization, restore, seed, MySQL/worker restart, private configuration copy, business command, message or chain transaction was initiated.

Current source/runtime command, only for an explicitly requested restart (already running):

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/vendor-registration-fix/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-config 'C:/Users/alexy/.codex/worktrees/vendor-registration-fix/FYP Dev/Implementation/infra/blockchain.testnet.json'
```

Entry remains `http://127.0.0.1:15417/login` (backend18407/control15418). Existing public Sui capture coordinates are retained; WhatsApp remains disabled and the independent worker is unmanaged by this switch. Launcher logs are `tmp/manual-demo-native/vendor-fix-launcher.stdout.log` and `.stderr.log` under the runtime-root. This startup supersedes the December 6 source selection while preserving the existing Overview UI. Startup readiness does not establish browser/business acceptance.

2026-11-10。用户已明确要求将最新UI及 `codex/no-docker-multi-page` 的本机运行/多页面/规划清理成果合并并推送main。本指南使用主项目checkout；Git更新不会自动重启应用或迁移数据库。

For an existing V11 native database, see the [shared staff workspace upgrade](MANUAL_COUNTER_REMOVAL.md) before starting this branch.

For the existing V12 runtime and combined Blockchain/WhatsApp source, use the [coordinated V13/V14 deployment handoff](MANUAL_INTEGRATIONS_DEPLOYMENT.md). Prepare and review first; the switch is an explicit user-run operation. The current integrated source needs both migrations even when integrations are disabled.

2026-12-01 current runtime: the user subsequently delegated this deployment. The existing dedicated runtime was backed up and upgraded to successful V13/V14; the running source is now `C:/Users/alexy/Documents/FYP Dev-deployment`, reusing the original runtime-root. Public Sui Testnet capture is configured; Sui worker and WhatsApp sending remain off pending private credentials/account capability. Use the current normal restart command in the deployment handoff; do not rerun the V12-only switch or initialize/seed. Deployment readiness HTTP 200 is not business acceptance.

2026-12-06 update: after the user's credential setup, the separate Sui worker is running with validated least-privilege credentials and a process-only enable flag. Both existing pending audit proofs reached CONFIRMED / VERIFIED; no test business records were created. WhatsApp remains disabled. Application stop does not stop this separately managed worker. Current private config path and safe restart/stop instructions are in the deployment handoff; no startup service was installed.

2026-12-06 readable audit runtime: after explicit “启动” authorization, the application was switched to `C:/Users/alexy/.codex/worktrees/readable-system-audit/FYP Dev` (`a3c69b8` implementation). Original runtime-root is reused, Flyway is explicitly disabled, and the independent worker remains running. The pre-switch backup and startup/source readiness results are recorded in [MANUAL_AUDIT](MANUAL_AUDIT.md). No business/browser acceptance was executed.

2026-12-06 subsequent Overview opening: the user's “打开” request authorized the application switch to `C:/Users/alexy/.codex/worktrees/admin-overview-charts/FYP Dev` (UI implementation `bae9987`). A complete native backup preceded the owned application restart, using the same runtime-root and `--no-migrate`; existing Sui public capture coordinates were retained and the independent worker was not restarted. Launcher READY, backend health/frontend login and new chart source HTTP 200 passed. Current restart commands and backup location now belong to [MANUAL_ADMIN](MANUAL_ADMIN.md), Overview chart redesign section. No migration, browser/business acceptance, message or chain transaction was initiated.

## 一次性准备

Java 21、Node/pnpm、本机 MySQL 8.0；全部日常运行与测试工具使用本机进程。由用户在 MySQL 管理工具中创建新的专用数据库 `hsaas_manual_native`，字符集 utf8mb4；创建同名账号 `hsaas_manual_native`，允许从 `127.0.0.1` 连接，并且只授予该库所需的建表、迁移及数据读写权限。使用独立密码，不以 root 运行应用，不连接原 `hsaas_db`。若库/账号已存在先核对，不删除已有资料来满足初始化条件。

在 `Implementation/infra/` 将 `.env.native.example.json` 复制为 `.env.native.json`，填入专用密码、端口（默认3306）和本机 mysql.exe/mysqldump.exe 路径。该私有文件被 Git 忽略，不提交或分享。

本checkout为 `C:/Users/alexy/Documents/FYP Dev`，main已纳入本轮源码；若从GitHub获取，先更新main，再核对本机私有配置与构建产物。

## 构建与首次启动

```powershell
# Prepare the locked frontend dependencies and current UI.
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev/Implementation/frontend'
pnpm.cmd install --frozen-lockfile
pnpm.cmd run build

# Package the backend and prepare the seed classpath without running tests.
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev/Implementation/backend'
.\mvnw.cmd -B -DskipTests package dependency:build-classpath '-Dmdep.outputFile=target/manual-demo-classpath.txt'

# Read-only preparation: verify the dedicated database, artifacts and application ports.
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev'
node Implementation/scripts/manual-demo.mjs check

# First launch only: migrate an empty dedicated schema and seed synthetic accounts/reference data.
node Implementation/scripts/manual-demo.mjs start --initialize
```

等 `READY manual demonstration: http://127.0.0.1:15417/login` 后打开该地址。web15417/backend18407/control15418；占用端口会拒绝启动，不停止旧服务。当前源码 Flyway 仅针对这个新的专用演示库执行 V1–V14，不执行 repair/baseline/clean。

以后启动：`node Implementation/scripts/manual-demo.mjs start`，`resume` 同义。普通重启不重新 seed、不删除数据。初始化中断可能留下已完成的 MySQL DDL；保留库、日志及 keys，核对失败阶段，不盲目重复初始化或清库。

启动器以 `tmp/manual-demo-native/launcher.lock` 防止并发启动。强制断电可能留下锁；先确认其中 PID 已退出、三个应用端口无人使用，再手动移除该锁文件。不要删除密钥或数据库来清理锁。

New demo seed accounts `demo_staff_a`, `demo_staff_b` and `demo_staff_other` all have access to the shared staff workspace. `demo_admin_a` and `demo_admin_b` are administrators. The public synthetic password is `Public-synthetic-demo_1`. The seed creates synthetic accounts, categories and destinations.

## 同时打开审核与二维码

1. 登录 Counter Staff，Overview 默认同屏展示 QR 和 Registration queue；顶部仅保留菜单与账号工具。
2. Open QR or Registration review in a new tab using the arrow in the navigation drawer. The new tab uses the signed-in staff session.
3. Overview 和独立 QR 页自动展示二维码；本轮源码已纳入用户明确要求的 main 发布。可以把两页拖成并排窗口，无需重复登录。
4. 导航菜单各入口右侧箭头可另开页面，包括审核、QR 和 ADMIN 工具；不再使用独立柜台工具栏。
5. 侧边栏默认隐藏，左上角菜单打开；点击关闭/遮罩或按 Escape 收起，焦点返回菜单按钮。

同一浏览器 profile 共享 staff session，退出会影响其他标签。不同角色和访客测试使用独立 profile 或私密窗口。普通同标签导航仍切换工具；使用新标签入口保留当前页面。隐藏后台 QR 标签时旧码会隐藏，恢复可见后重新验证；并排窗口可保持两页挂载。

## Scan 与 Copy link

QR 显示区有 **Copy link**，复制当前完整的 `/register#entry=...` 链接，访客立即粘贴到地址栏可进入同一登记表单。浏览器限制剪贴板时出现只读链接框，手动选中复制；该框仅在对应 QR 仍是当前有效码时显示。

链接与 QR 同一权限：30秒轮换、45秒过期、撤销同步生效，有效表单20分钟提交期限。不提供永久链接。复制内容必须保留 `#` 后全部内容；不把完整链接、QR 像素或私有密钥写入证据、日志或 Git。

当前 `127.0.0.1` 链接适合同电脑浏览器。手机扫码/跨设备访问仍需另外配置手机可达的 HTTPS 地址；Copy link 不改变网络前提。

## 停止、备份与恢复

在第二个 PowerShell 窗口切到本 checkout 根目录：

```powershell
# Save a private native database-and-key bundle while the launcher is running.
node Implementation/scripts/manual-demo.mjs backup

# Stop only owned application processes; native MySQL, data and keys remain.
node Implementation/scripts/manual-demo.mjs stop

# Resume the same persistent data without re-seeding.
node Implementation/scripts/manual-demo.mjs start
```

备份位于忽略目录 `Implementation/tmp/manual-demo-native/backups/`，有 database.sql、keys.json 与 complete.json。保留 `runtime-keys.json`；现有库缺密钥会拒绝生成替代密钥。

恢复需先停止应用，并由用户另行准备空的专用 schema，同时保留完整备份。`start --restore <备份完整目录>` 只接受本 native 备份根内的完整 bundle，非空库拒绝；不自动删除或覆盖现有数据。恢复保留业务历史，撤销旧登录、QR 与未完成扫描，需要重新登录。失败可能留下部分导入数据，启动器不会自动清库。

旧环境数据和旧格式bundle保持原样，不自动迁移或删除。旧bundle不能直接用新native恢复命令；迁移需另行核对备份、schema与匹配私有密钥。旧浏览器启动器已退役，SQL测试使用 [专用本机fixture](../../backend/LOCAL_TESTING.md)。

## 验证范围

本次仅做必要静态/构建检查：前端 build/lint、launcher syntax、后端 skip-tests package 和 seed 编译。真实启动、迁移、并排浏览器、剪贴板、业务与备份恢复均为用户手测（NOT_RUN）。业务检查沿用 MANUAL_R01_R03.md，不沿用旧 M00–M07 扫描发卡步骤。

## 2026-11-16：运行合并审核发卡的隔离分支

当前发布说明：用户后续已要求本机与 GitHub main 同步，来源分支至 `1866a6c` 纳入 main。以下记录的是先前经授权使用 worktree 启动的运行方式；Git 发布不会切换运行进程的工作目录或替换其 JAR。若更新运行版，仍需按用户安排构建并重启这组应用，不重启 MySQL、不复制私有运行文件。

用户本轮明确要求启动后，`codex/visitor-review-issue-dashboard` 已使用原主项目专用演示运行目录启动。应用源码/JAR/Vite 取自该 worktree，配置、密钥、日志与 control 留在原目录；没有复制私有文件，没有合并 main。此普通启动显式关闭 Flyway，未初始化、迁移或重新 seed 数据，也未重启 MySQL。

运行目录：`C:/Users/alexy/.codex/worktrees/visitor-review-issue-dashboard/FYP Dev`。

```powershell
# Use the existing dedicated runtime in place; never copy its private files.
node Implementation/scripts/manual-demo.mjs start --no-migrate --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
# Stop only owned application children; retain MySQL and persisted state.
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
```

运行中不要再次 start。`--runtime-root` 指向已核对的 Implementation 目录，数据库与账号的固定限制仍有效。`--no-migrate` 不能与 initialize/restore 同用。入口仍为 `http://127.0.0.1:15417/login`。仅启动健康和页面源码检查通过，浏览器/扫码/审批发卡/并发等业务验收仍 NOT_RUN。

Windows 更新后端时，运行中的 Java 可能锁住 JAR，导致 package 的重命名步骤失败。本轮已经实际遇到并处理：使用原控制端点停止已授权的这套应用后再打包，成功后以同一 runtime-root 和 --no-migrate 启动；不要通过删除密钥、改库或结束 MySQL 处理文件锁。

## 明确请求时的一次性库存改名

用户 2026-11-16 明确要求采用 exec-/penj-/vend-/cont-，并将原有 pass 各类别从 1 顺序整理。此次已在专用 hsaas_manual_native 中完成 9 张（exec-1 至 exec-6，其余各 1），原 card ID 与借还关联保留。这不是每次启动或新增时重新编号；以后操作员自选未使用的 1–9999，编号无需连续。既有 ADMIN 库存权限不变。

维护工具只在再次明确要求重排时使用。先在当前源码 worktree 执行 `node Implementation/scripts/rename-native-pass-codes.mjs --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'`；此步只读库存，打印数量与计划路径，并把原名称 hex、新名称及 version 存入该 runtime 的忽略目录 `tmp/manual-demo-native/pass-naming/`，不复制配置/密钥。核对计划后，加 `--apply '<该次打印的计划完整路径>'` 才会写入。

apply 在一个事务中锁库存、检查计划中的名称/版本/状态与总量、通过临时名字避开唯一键冲突，然后改为目标名字、增加版本并写本地 CARD_RENAMED 审计。未伪造经办管理员，maintenance actor 为 null。若库存已变或失败，停止并核对结果，不盲目重复；旧计划不能再次改写已经更新的版本。内部 ID、assignment、归还时间、来源与创建信息均不修改，不执行迁移或重启服务。对照文件含原库存标签，应留在私有 runtime，不提交 Git。

## Admin redesign branch prerequisite

The `codex/admin-management-redesign` worktree requires the new V10 staff-onboarding migration before use. It was not applied during implementation; starting it with `--no-migrate` against an older schema will not work. The historical redesign introduced opt-in SMTP; the current administrator-set-password flow removes that requirement. See [MANUAL_ADMIN.md](MANUAL_ADMIN.md) for this branch's exact prerequisites, configuration variables and user-run acceptance; do not automatically replace a running application or migrate the original `hsaas_db`.

## 2026-11-17 current admin worktree runtime

After explicit user authorization, V11 was applied to hsaas_manual_native and the latest codex/admin-management-redesign worktree started with the existing runtime-root in place. Entry remains http://127.0.0.1:15417/login. Existing registrations/cards/loans and original keys are retained; no initialize/reseed/restore or MySQL restart. The source worktree and runtime directory remain separate, with no private configuration copied. The launcher's mysqldump invocation was corrected to omit mysql-only connect-timeout; its post-switch backup completed. [Current migration, process and startup verification](MANUAL_DESTINATIONS.md) supersedes earlier branch-prerequisite NOT_RUN statements for this dedicated native runtime only. Browser/business acceptance remains NOT_RUN.

## 2026-11-30 current administrator-password runtime

After explicit user authorization, the application now runs administrator-set-password code b336dfa from C:/Users/alexy/Documents/FYP Dev-admin-set-password, not the main checkout. Runtime configuration/data/keys remain at C:/Users/alexy/Documents/FYP Dev/Implementation in place. Pre/post schema checks report V12; startup explicitly disables Flyway. No initialize/seed/restore or MySQL restart occurred. Notification and blockchain remain disabled.

Entry: http://127.0.0.1:15417/login. Startup/source readiness passed; real browser/login/create/reset/business checks remain user-run / NOT_RUN. Refresh an old browser page to load the new account form.

From the new source worktree, stop or resume only when needed; do not start a second running instance:

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-admin-set-password'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --no-migrate --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
```

This switch does not merge main or include the in-progress Blockchain/WhatsApp branches. Account acceptance steps are in [MANUAL_ADMIN](MANUAL_ADMIN.md#current-account-flow-2026-11-30).

## Blockchain source increment (2026-11-30)

This branch adds V13, not yet executed. Deliberately starting this backend with Flyway enabled applies V13 to the dedicated native database even when capture is disabled; review/backup first. Optional --blockchain-config C:/PRIVATE_DIRECTORY/blockchain-capture.json enables public-coordinate Testnet capture only. Omission preserves disabled mode; no worker or wallet is started/read by the launcher. See [MANUAL_BLOCKCHAIN](MANUAL_BLOCKCHAIN.md) for project signer, separate worker, least-privilege grants and manual acceptance. No application/database/service change was performed during source delivery.

## Optional WhatsApp integration — 2026-11-30 source increment

Normal startup remains notification-disabled. WhatsApp code/V14 and explicit `--whatsapp-config <absolute private file>` start/resume option are on codex/whatsapp-notifications. Baseline V12; Blockchain reserves V13, WhatsApp V14. Review final migration order before Flyway startup; no migration/launch was executed here. The option is rejected for initialize/restore, keeps secrets in the backend environment only, and with --no-migrate requires successful V14. Native restore marks nonfinal notification snapshot jobs UNKNOWN to prevent replay. No Sui change or automatic restart/send. Full instructions: [MANUAL_WHATSAPP](MANUAL_WHATSAPP.md).

## Integrated source rollout after local-main review

The reviewed combined source contains V13 (Blockchain) followed by V14 (WhatsApp). Both integrations remain disabled unless explicitly configured. Before switching from the current V12 account-password runtime, review and explicitly apply the two migrations in order using the dedicated native upgrade procedure. Merging local main does not apply them or restart the application.

The combined launcher rejects no-migrate startup unless successful V13 and V14 entries already exist, even with integrations disabled: historical proof and notification status pages require those tables/views. The optional blockchain and WhatsApp configuration files are independent; both may be selected on start/resume, and neither is allowed on initialize/restore or control/read-only commands. Public Blockchain coordinates and secret WhatsApp values reach only the backend child. The Sui worker remains separately managed.

Current live runtime remains the administrator-password worktree described above. The independent module source-delivery notes retain their historical scope. SQL/browser/business/live-provider acceptance remains NOT_RUN; see MANUAL_BLOCKCHAIN.md and MANUAL_WHATSAPP.md before enabling.
