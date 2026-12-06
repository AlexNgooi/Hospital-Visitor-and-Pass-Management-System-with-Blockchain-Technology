# Readable System audit — 2026-12-06

Purpose: an administrator can identify who performed an action, when, which business record it affected, and what changed. Blockchain evidence is separate confirmation of the captured event; it does not replace readable business details.

## What is displayed

| Action | Human subject and detail |
|---|---|
| Pass added / disabled / restored / lost / overdue | Actual inventory code, visitor category, captured before/after status, recorded reason when available |
| Pass issued / returned | Inventory code, generated loan reference, related registration, saved destinations, issue/deadline time, separate issue/actual-return staff and time. LOST is not an actual return. |
| Visitor registration / review / rejection / No pass | Generated registration reference, category, saved destinations, captured state transition and labelled current review context. Explicitly opening details may show the root-owned visitor name. |
| Staff account create / edit / deactivate / role / password | Affected staff name/login, acting account, recorded role/status/name changes. Password events state that a replacement occurred; no old/new password or hash is shown. |
| Destination / visitor type / return rule changes | A readable object label and saved before/after values, including explicit null return deadlines |

The list does not reveal visitor names. **View details** performs a current-ADMIN, CSRF-protected POST; any name-only registration read is locally audited as REPORT_VIEWED. Changing selection, filters/page/tab, closing the panel, logout or authority loss clears personal detail memory. No automated name polling, browser persistence, phone, IC/Lesen, MRN, patient fields or raw form JSON is added.

## History and evidence must not be confused

- **Event snapshot**: immutable values recorded for that action. New v2 structural snapshots may freeze canonical inventory code, generated loan/registration reference, finite category and role values. This uses the existing snapshot_version/JSON columns; there is no migration.
- **Saved change history**: local administrator before/after data joined by exact entity/version/actor, rather than a guessed timestamp. New staff display-name history stays local and is not added to the blockchain snapshot.
- **Current reference / Current record context**: a present-day lookup, explicitly labelled. Old events that did not save a pass code are not rewritten; for example, the existing exec-23 event can be identified through its retained card ID while its original captured bytes/commitment remain intact. Later renaming must not be presented as the old event's original label.
- **Blockchain proof**: separate persisted status and verification result. Status, last check, explorer link and manual controls remain visible. Attempts/digest/checkpoint/commitment/deployment IDs are in Technical proof details. Current lookup context and linked local change history are not falsely claimed to be protected by the captured commitment.

Registration form events remain local unless already in the finite capture allowlist; this change does not broaden that allowlist, publish another Move package, backfill old events or create test transactions. Existing worker v1 canonical validation supports the additional safe JSON fields on future events; no worker/contract/signing configuration change is required.

## User-run checks — NOT_RUN until the user performs them

1. Locate the existing Pass added event: its Record column identifies exec-23 with current-reference basis, rather than only CARD:UUID.
2. Inspect new inventory code/category and exact before/after status, plus disabled/lost/restored reasons when present. New captured canonical codes remain identifiable after a later rename.
3. Inspect issue and actual return as different staff: loan/registration references, saved destinations and timestamps, separate issuedBy/returnedBy, null deadline and LOST handling. An issue detail must not borrow a later return as if it already happened at issue time.
4. Inspect registration submitted/approved/rejected/No pass: reference/category/visitor name on explicit selection, transition and clearly labelled current review context. ADMIN gains no issuance or patient/contact/identity access.
5. Inspect staff role/status/name/password changes and configuration history. Missing historical name values say Not recorded. Visitor self-registration is not attributed to a staff actor or generic System.
6. Verify failed reads, expired/demoted sessions, missing references, rapid selections, close/reopen, keyboard and narrow layouts. Personal names must not survive an authority change or appear in list reads.
7. Proof controls retain explicit request/reconciliation semantics. Current context and saved local changes are not commitment contents; the HTTP detail endpoint never signs or submits.

Implementation verification is limited to package with tests skipped, frontend build/lint/typecheck:test, API/route and diff checks. No SQL test, browser/role/business workflow, migration, seed or synthetic acceptance record is executed by the assistant.

## Prepared source and user-operated runtime switch

Source: `C:/Users/alexy/.codex/worktrees/readable-system-audit/FYP Dev`, branch `codex/readable-system-audit`. Source delivery initially left the running deployment checkout unchanged. After the user's explicit “启动” request on 2026-12-06, application code `a3c69b8` was started from this worktree using the original runtime-root and `--no-migrate`. No private configuration was copied and no new `.env` value is needed for this increment.

Startup readiness: launcher READY, backend `/api/health` HTTP 200, frontend `/login` HTTP 200, and served audit source contains the new human-subject components. The backend command explicitly disables Flyway. The independently managed Sui worker remained running. These checks are deployment readiness only; no audit detail POST, business mutation, SQL test, browser acceptance, WhatsApp send or chain transaction was performed for this switch.

Pre-switch backup completed at `C:/Users/alexy/Documents/FYP Dev/Implementation/tmp/manual-demo-native/backups/2026-12-06T10-59-54-816Z-f1431a`; database.sql, keys.json and complete.json presence was checked without displaying bundle contents. This bundle is private runtime data and must not be committed or copied into a source worktree.

For a later restart of the existing dedicated native runtime only (already upgraded to V13 and V14), stop the owned application and start this source as follows. It is already running after the authorized switch; do not run a second start. Keep the independently running Sui worker as-is and retain `--no-migrate`.

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/readable-system-audit/FYP Dev'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-config 'C:/Users/alexy/.codex/worktrees/readable-system-audit/FYP Dev/Implementation/infra/blockchain.testnet.json'
```

Wait for launcher READY, then reload `http://127.0.0.1:15417/admin/audit` (sign in if needed). Opening existing event details is enough to check human subjects; use the user-run cases above for new mutations. Existing enabled capture/worker will process future user-generated allowlisted events. This switch does not enable WhatsApp, republish Move or replay historical events.

To return to the prior deployment source, stop the same owned application first, change directory to `C:/Users/alexy/Documents/FYP Dev-deployment`, and run its `start` with the same runtime-root and `--no-migrate`, using its `Implementation/infra/blockchain.testnet.json`. Data and existing proof snapshots remain in place.
