# Reviewed OpenAPI generation input

2026-12-08: [card-recent-events.openapi.json](card-recent-events.openapi.json) adds the bounded ADMIN card summary used by Pass details. It exposes the latest Issued/Returned/Registered id/type/time only, across full card history, while existing history and Audit APIs remain unchanged. There is no migration or lifecycle mutation; generated foundation declarations are untouched.

2026-12-08: [patient-lookup.openapi.json](patient-lookup.openapi.json) documents the existing anonymous MRN endpoint with current bounded MRN metadata, configured local SQL lookup, minimal snapshot/proof, retained mock/SYNTHETIC wire compatibility and manual failure path. It supplements the frozen generated foundation input; there is no patient-list or clinical read API. Rollout and exact field/access limits: [patient database](../runbooks/MANUAL_PATIENT_DATABASE.md).
2026-12-07: the WhatsApp increment is removed from current main and available only in [the saved branch](https://github.com/AlexNgooi/Hospital-Visitor-and-Pass-Management-System-with-Blockchain-Technology/tree/codex/whatsapp-notification-archive). Frozen historical foundation OpenAPI/generated types remain unchanged and do not establish current routes. Registration legacy replay fields are inert; no active messaging API is published.

`openapi.json` is an exact input mirror of
`../evidence/modules/M00/openapi.json`, source commit
`42bc95c68df2bc392fbd2e3ad72096a53929975e`. It was synchronized on the M01
integration baseline `03fda7fe56d1de94e04083b8f58370ac9cf80c7f`.

M00's evidence copy remains authoritative for the implemented foundation routes.
This mirror lets `frontend/pnpm run api:generate` consume a stable reviewed input;
M01 does not edit the original spec. Future combined module specifications require
coordinator review. Generated frontend declarations are never hand-edited and do
not replace runtime response validation or prove unimplemented business APIs.

## 2026-10-27 manual-pass change scope

The R01–R03 changes use feature-local runtime response schemas and module-owned
contracts in `Implementation/docs/evidence/changes/Rxx/CONTRACT.md`. This shared
input mirror still covers only the reviewed foundation routes; it is not a
combined OpenAPI description of registration, manual inventory/lifecycle or
administration/reporting. New paths remain on the existing ADMIN or COUNTER_STAFF
security prefixes, with service-level current authority/counter checks and CSRF
for writes. No role broadening or hand-edit of generated declarations is needed.

Exact checkpoint/source review and dependency approval are tracked in
`planning/04_DATA_MODEL_AND_API_PLAN.md`. Consolidating a new generated
input requires a later reviewed combined specification; the old foundation input
must not be silently relabelled as complete coverage of the new application.

## 2026-11-16 administrator redesign increment

[admin-management.openapi.json](admin-management.openapi.json) documents the current authorized account/onboarding, current Me, filtered inventory and export increment. It supplements the frozen foundation mirror, which remains byte-for-byte historical and is not relabelled as current complete coverage. Frontend runtime contracts extend the minimal generated foundation projection with the first-login restriction; generated declarations are not hand-edited. Audit module/action behavior and user-run verification are in [MANUAL_ADMIN](../runbooks/MANUAL_ADMIN.md).

## 2026-11-17 destinations and personal report increment

The incremental admin OpenAPI now covers Ward/Other catalogue commands and audited tables/table-exports; compiled-exports becomes a pass-history compatibility endpoint. Fresh registration metadata is manual-registration-v3 and includes destination kind and Executive bed. Manual enroll submits cardCode/categoryCode; new pass selections submit cardId/expectedVersion/dueAt without destinationId. Legacy shape/HMAC replay is retained server-side. Assignment destination IDs may be null for registration-scoped loans while labels contain the complete captured set. Generated foundation artifacts remain historical and untouched. Full rules, V11 rollout and NOT_RUN cases: [MANUAL_DESTINATIONS](../runbooks/MANUAL_DESTINATIONS.md).

## Shared staff workspace

The current [administrator contract](admin-management.openapi.json) includes account-level staff access and the updated session response. The current [QR contract](registration-entry.openapi.json) retains category and environment scope. staffAccessEnabled replaces counterIds on login and me. Staff review and pass list filters no longer take a counter. The historical foundation mirror and its generated frontend declarations are retained for the unchanged CSRF and error shapes.

## 2026-11-30 administrator-set credentials

The incremental admin OpenAPI now describes password/confirmPassword creation, optional versioned password replacement, passwordRequired for legacy pending accounts, and CurrentMe without the first-login field. Staff-email readiness, initial-email resend and initial self-change routes are removed. The frozen foundation mirror/generated declarations and historical evidence remain unchanged. See MANUAL_ADMIN for current rollout and user-run checks.

## 2026-11-30 Blockchain increment

[blockchain.openapi.json](blockchain.openapi.json) owns the V13 ADMIN proof read/verify/retry contract and configured capability values. Frontend uses feature-local runtime schemas; frozen foundation/generated contracts remain unchanged. Writes enqueue database work only; native worker owns remote Testnet I/O. [MANUAL_BLOCKCHAIN](../runbooks/MANUAL_BLOCKCHAIN.md) records encoding, reconciliation, disabled defaults and NOT_RUN runtime checks.

## 2026-12-06 readable audit increment

[audit.openapi.json](audit.openapi.json) owns human record-context and the explicit ADMIN/CSRF name-only detail POST. Current lookups, immutable event snapshots and linked change history are distinct. No frozen generated declaration, migration or capture allowlist change. See [MANUAL_AUDIT](../runbooks/MANUAL_AUDIT.md).
