# Blockchain boundary

2026-12-07 account reset adds PASSWORD_RESET to the existing finite USER evidence allowlist. Only structural account state/version is captured; no temporary/personal password, hash, expiry or confirmation input is selected. Existing worker/deployment behavior is unchanged; offline administrator recovery disables capture.

Input: planning/SUI_TESTNET.md, 02/04, current audit/lifecycle owners and V13.
Responsibility: finite audit capture and deployment-bound commitments in the existing domain transaction; ADMIN proof reads and asynchronous verify/retry controls. No RPC, signer, credentials, registration form or password/hash access.
Output: blockchain_outbox and private random actor mapping. One lifecycle event and system-audit view share the same event_id; disabled mode creates neither identity nor queue records. No historical backfill.
Verification: backend skip-tests package and source review only. SQL/rollback/concurrency/business acceptance is user-run / NOT_RUN. The native Node worker owns remote I/O after a short fenced lease.
Boundary: no WhatsApp work, migration execution, deployment, transaction signing/sending, main merge, push or service restart. Default remains disabled. Frozen historical evidence is unchanged.
