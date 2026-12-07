# 2026-11-16 combined modal flow

2026-12-07: the shared review modal renders one return-deadline selector for the entire physical issue batch and compact selected-pass rows with a minus beside each code. All selected passes receive the exact same UTC dueAt or null. Removal preserves the chosen deadline and returns keyboard focus to the picker; pending/UNKNOWN disables selection, date edits, paging and inventory refresh. Approval/No pass, audited comparison fields, category cardinality, immutable original-command recovery and per-pass returns are unchanged. Current browser/business acceptance is NOT_RUN.

The staff queue now displays the server's visitorDisplayName preview: twelve Unicode characters, with an ellipsis only when longer. CSS keeps this one line inside the table. The legacy maskedVisitorName remains a compatibility fallback; identifiers and reports retain their masking. Full names remain available through the audited modal comparison fields.

The standalone /staff/registrations route now shares the desktop viewport frame with Overview. Its heading, filters, pagination and footer retain their height while the table receives the remaining space and scrolls internally. No document overflow is hidden to conceal controls; small/zoomed windows keep the natural reflow fallback. Portal-based review dialogs retain their own scrolling and focus behavior.

The user approved a queue-only review page and a live Overview with QR plus the same queue. Opening a record automatically calls the existing audited/versioned review-fields POST. No Reveal/Hide control or verification checklist remains. The final Approve & issue pass action explicitly attests comparison and handover through one APPROVE_ISSUE command. Fields clear on close, access/version changes and conflicts; pending/UNKNOWN commands guard dismissal and expose original-handle retry inside the modal. This section supersedes the older presentation/approval-only instructions below. Browser/business/database acceptance is user-run / NOT_RUN.

# R01 authorized staff comparison — 2026-10-27

- Existing masked queue/detail and explicit manual evidence remain the default. Production ReviewPort adds reviewFields POST with expected version/current authority/CSRF; raw fields are parsed independently and never included in normal detail.
- Explicit Reveal/Hide controls show a bounded old/new schema field list, requested locations, synthetic patient snapshot and separate pass terms/time. No raw data in browser storage, idempotency commands, URL, logs or report state.
- Selection, authorization refresh/loss, changed version, stale queue, conflict and unmount fence pending requests and clear sensitive memory. Mock feedback never prechecks identity/MRN/ward confirmations. Necessary frontend build/lint only; all browser/business/test execution NOT_RUN.

# Counter review · M04

- Inputs: planning/03 S01/R04/Q06, planning/04 C03/C04/C08/C09/C11, UI v4 S04/S05, and the existing M01 shared extension contract.
- Responsibility: authorized masked queues/details, explicit synthetic staff verification, reason-required rejection, stale/version conflict handling, and exact-handle recovery for unknown commands.
- Outputs: a FeatureSlot for `/staff/registrations`, runtime schemas, an injected ReviewPort, and local feature CSS. Shared app/lib/main/generated/dependency files remain owned by M01/coordinator.
- Verification: module component/client tests plus frontend test typing, build and lint. Test fixtures are explicit and synthetic; no fixture port is bundled as a production fallback.
- Boundary: M03 owns the real root/read adapter. Candidate read DTOs require coordinated integration. Approval means VERIFIED, without assignment, Pass ID, due time, notification, or external patient verification.
- UNKNOWN recovery: an explicit retry's 4xx is not proof that the original write never committed. Preserve the original handle/key/body/version, block new commands and retain recovery after GET. Current access loss clears cached details and denies interaction; actor/counter changes unmount the workspace rather than carrying old handles into another scope.
