# M06 administration boundary

2026-12-07 current account workflow supersedes administrator-entered create/edit passwords: CreateUser carries login/fullName/role and returns a one-time no-store temporary handover; UserChange only edits profile/role/status. Separate versioned reset requires ADMIN reauthentication and verified in-person identity. Directory/history/audit never contain secrets; PASSWORD_RESET is structural. See docs/runbooks/MANUAL_PASSWORDS.md from Implementation.

2026-12-07 destination create/edit use reason-free DTOs. The service compares normalized values against the version-checked locked destination and records every applicable finite action in current_value.destination_actions; unchanged edits do not update version/history/audit/outbox. One history row per entity/version/actor preserves detail joins. Existing reason_code constraints are satisfied by server-selected OPERATIONS_CHANGE or name-only REFERENCE_CORRECTION; no migration or historical rewrite. Audit event projections batch-match this local metadata by event/entity/version/actor as recordedActions, separately from immutable safe_snapshot/Blockchain evidence. Category/setting reason policy, authority, CSRF, locks and atomic capture remain. SQL/browser/business acceptance remains user-run / NOT_RUN.

2026-12-06 readable audit: AuditContextService composes bounded owner-projected card/loan/registration references with current staff/reference labels. POST audit-events/{UUID}/details revalidates ADMIN/CSRF, joins saved changes by entity/version/actor, and audits any root-owned visitor-name read before release. No phone/identity/patient/password/hash response, arbitrary entity serialization, historical rewrite, migration or expanded chain allowlist. Future local staff display-name history is explicitly selected; blockchain snapshots remain structural. See MANUAL_AUDIT.md and audit.openapi.json.

- Inputs: planning/03 A01-A04/D, planning/04 C12/C18-C20, planning/14 coordinator decisions; immutable M00 AccountChanges/SessionCapabilities and M05 V6 settings.
- Responsibility: ADMIN account/reference/settings commands and bounded local audit reads. The server session supplies all authority; ADMIN never implies COUNTER_STAFF.
- Outputs: /api/admin/users, categories/destinations/counters, settings, audit-events; V7 administration_history and report_exports. No deletes, password response, provider job or raw visitor payload.
- Transaction order: empty READ_COMMITTED outer transaction delegates account/permission changes to M00 first, then appends reason/history before the same commit. User changes preserve identity gate -> sorted principals -> capability; permissions preserve principals -> counter/permission -> capability. Counter edits use M00 counterActive then name in that same transaction. Other reference/settings writes are principal -> current binding/context -> reference/setting. No callback to QR/registration/assignment while holding references.
- Snapshot discovery is nonlocking and expected-version validation precedes history commit. History only records role/active, grant active, reference code/name/active or setting key/integer. No request/entity serialization or secrets.
- Verification: package with tests skipped, four focused reporting security/date checks, frontend build/lint. SQL/concurrency execution remains NOT_RUN until the user explicitly runs the dedicated native test fixtures; no application-schema fallback.
- Manual review: last active admin concurrency, old-session denial after role/grant/status mutation, version conflicts, reference history and unchanged old due_at.

## R03 manual pass increment (2026-10-27)

- Authority: planning/16 and current coordinator; owned settings/report work only. Account/RBAC/session/last-admin mutation paths remain unchanged.
- V9 is R02-owned. Existing return_hours_CATEGORY keys now expose Integer value: null explicitly defaults future issues to no deadline; otherwise 1..720. No extra setting row/mode/zero/sentinel or V10.
- PATCH settings requires exactly version/value/reason; value must be present even when null. Duplicate/unknown/missing JSON, trailing tokens and coerced scalars fail. Current authority -> setting lock -> version/key check -> update/history/audit remains atomic; old assignments are not recalculated.
- Settings history retains setting_key/value_int including explicit null. Exports append only the coordinator-approved safe current_value fields exportKind/rowCount/from/to/categoryId/destinationId; CSV bodies and visitor/patient data never enter history.
- Verification is source review/package with tests skipped; SQL, migration, business, concurrency, browser and UAT remain NOT_RUN. Compilation of old test sources is not executed testing.

## 2026-11-16 account and audit increment

User projections include fullName/email/passwordChangeRequired/onboardingDelivery, never credentials. Create generates a temporary password and stores only its hash in the V10 columns; SMTP occurs after commit and has explicit ACCEPTED/UNKNOWN states. Missing staff email configuration rejects before creation. Versioned initial-email recovery rotates credentials, revokes sessions and prevents immediate replacement of a pending send. Pending email correction expires the old secret. Staff reason fields are no longer user input; creation uses STAFF_ONBOARDING, edits/grants ACCESS_REVIEW. Profile values remain outside immutable security snapshots. Audit module filters are fixed predicates; No pass and new auth/email actions are readable. Settings/reference reason requirements are unchanged.

## 2026-11-24 single account status

Account active status is the only editable access switch. UserView and new administration_history snapshots omit staff_access_enabled; historical rows remain unchanged. The /users/{id}/staff-access endpoint and mutation port are removed. Existing versioned /users/{id} updates govern login and all role operations, with epoch revocation and last-ready-admin protection. V12 remains immutable; its old flag is unused and no new migration is required.

## 2026-11-30 administrator-set passwords (supersedes onboarding above)

Account creation takes fullName/login/role/password/confirmPassword and immediately stores a usable hash, without email. Edit may replace credentials; omission preserves the hash. UserView returns passwordRequired only for legacy pending accounts. SMTP/readiness/resend are removed. Secrets are redacted in request diagnostics and never enter response/history/audit. Refer to MANUAL_ADMIN and the incremental admin OpenAPI for user-run checks.
