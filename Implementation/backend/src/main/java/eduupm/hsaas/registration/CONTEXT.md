# R01 current contract — 2026-10-27

2026-12-06 trial message consent: enabled tryout-demo exposes TRIAL_DEMO and whatsapp-trial-demo-v1 with an unchecked test-message checkbox. The root stores the exact validated policy version in the existing consent row and projects it for enqueue/dispatch matching; changing mode cannot repurpose another policy. Current v4 canonical bytes already bind the supplied version; absent opt-in retains original bytes. Only this mode permits the operator's own verified WhatsApp test phone, with all other data synthetic. The message is still triggered only by reviewed physical issue, not registration submission.

2026-12-06 audit readability: RegistrationReportingPort.auditReferences is a bounded ADMIN/transaction/environment/SYNTHETIC-scoped facet returning reference/category/status/timestamps/reviewer/rejection and saved destinations, without selecting form JSON. Visitor names still use reportNames only on an explicit locally audited detail POST. Submission snapshots freeze generated public reference and finite category, not personal fields. Form/request/replay versions stay unchanged.

2026-11-16 user name-display decision supersedes the masked-name presentation below: the authorized staff queue adds visitorDisplayName containing at most twelve Unicode characters plus an ellipsis. Existing maskedVisitorName and masked identifiers/detail, lifecycle and report projections retain their prior behavior. QueueItem diagnostics are redacted; no schema migration or public name endpoint is added.

Current staff pass-list/history exception: RegistrationLifecyclePort.passVisitors performs one bounded (at most 200 IDs) current-scope read and returns a twelve-character name preview, category and internal name-match boolean. Raw form JSON/full search names never leave this facet. Authorized staff history CSV contains the same preview, pass data and timestamps, with a separate local export audit; existing general/admin reporting projections remain unchanged.

- planning/16 and coordinator C-R02 authorize manual-registration-v2, V8, four current forms and separate Penjaga pass terms. Legacy synthetic-registration-v1 history and its retained successful request encoding remain readable; fresh submissions require v2.
- Sole registration persistence/port owner. Normalized registration_destinations is immutable after creation; lifecycle locks current authority -> category -> ascending numeric destination SHARE locks -> root/recheck -> caller cards/assignments. Only known legacy records may fall back to primary destination. Unknown schema or missing v2 relation fails safely.
- Lifecycle Access exposes active allowed catalogue choices and category cardinality without patient/form JSON. Inactive references never block existing return/lost operations by active filtering alone.
- Default queue/detail remains masked. Explicit current-counter staff review-fields POST requires CSRF/expected version and safe local audit before response; no PII in audit/idempotency/reports/public read.
- Current verification: necessary backend compile/package with tests skipped only; SQL, app, browser, business/concurrency/UAT NOT_RUN. Earlier M03 text below is historical and does not authorize test execution.

# M03 registration root contract

- Inputs: planning/03 R02–R05 and R06 submission; planning/04 C05/C09–C12; reviewed M00/M02 ports and LOCK_GRAPH.
- Responsibility: the sole persisted registration root implements the frozen write/review and masked read facets, versioned fields, privacy acknowledgement, random reference and atomic grant consumption. M04 owns staff review HTTP/orchestration, audit and idempotency through these facets; it creates no second root.
- Boundaries: root/create/read receipts are exact original READ_COMMITTED transaction resources, reject suspension/reuse/completion before SQL, and enforce current anonymous/public or staff authority as appropriate. Read scope uses the current account role and exact currently authorized counter; queue/detail expose only the frozen masked DTOs.
- Scope: the approved synthetic DEMO field/privacy contract is implemented. Mock MRN matching never approves a Penjaga registration. New/live hospital fields and clinical/privacy/retention policy remain deferred; notifications/blockchain remain disabled.
- Outputs: module source/tests and [M03 handoff](../../../../../../../docs/evidence/modules/M03/HANDOFF.md). Actual V5 is implemented under the approved shared-file exception and awaits final coordinator acceptance; V1–V4 stay immutable.
- Verification: explicit native test schemas and user-run actual application acceptance; see ../../../../../../LOCAL_TESTING.md and current runbooks. Never use application schema credentials for tests.
- Authorization: user replied “继续” in M03 on 2026-10-09 after the existing module permission request. Assistant directly implements/tests with English comments in the isolated codex/hsaas-m03-visitor-registration branch; coordinator reviews/merges.

## 2026-11-17 registration destinations (supersedes current v2-only statements)

Fresh forms use v3: Executive requires Ward, patient name and bed. Penjaga retains trusted MRN/mock/manual-fallback behavior and Ward-only selection; Vendor/Contractor retain company/multiple destinations without added verification. V1/v2 history and successful canonical replay bytes remain compatible. V11 captures registration destination code/name; old backfill reflects migration-time labels. RegistrationReportingPort supplies current-ADMIN, environment-scoped, name-only batches for explicit audited personal reports, excluding identity/contact/patient fields. New source does not run without coordinated V11. SQL/browser/business acceptance NOT_RUN; see docs/runbooks/MANUAL_DESTINATIONS.md from Implementation.

## 2026-11-30 WhatsApp root facet

RegistrationNotificationPort keeps the sole raw form/contact owner. It locks root then consent, returns only approved fields, and discovers exact consent-bearing root IDs for signed STOP. Optional sending consent is off by default, unavailable in disabled/new Tryout, policy-versioned and captured in the original creation/replay transaction. Absent property retains historical canonical bytes; present uses v4 encoding for current v3 form. Privacy/Penjaga terms stay distinct; patient/identity data never enters messaging. No historical grants/jobs.
