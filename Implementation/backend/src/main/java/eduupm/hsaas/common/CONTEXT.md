# common contract

2026-12-07 registration recovery: LocalAuditPort's audit INSERT uses seven placeholders for its seven columns/bindings. The extra placeholder caused audited business transactions, including public registration, to roll back before a receipt or staff queue row could be committed. The original-command UNKNOWN recovery remains unchanged. Source/package verification is separate from user-run database/browser acceptance; no migration or running-service switch is part of this correction.

2026-12-06 typed audit snapshot v2 adds only validated canonical inventory code, generated loan/registration references, finite category and before/after role. Five-argument call sites stay compatible; old JSON rows/commitments are never reserialized or backfilled. No generic metadata, person name, credential, patient or contact field is accepted by LocalAuditPort. The canonical chain protocol/Move schema stays unchanged; the current worker validates exact immutable JSON evidence.

- **2026-11-16 Inventory naming**: finite CARD_RENAMED denotes explicitly requested native maintenance. Its safe snapshot carries only card state/version, generated target and LOCAL origin; the maintenance actor is null, never an impersonated account. It does not enqueue external work or rewrite card lifecycle history.

- **2026-11-16 No pass**: finite local action REGISTRATION_NO_PASS records only the generated registration target, actor/time and VERIFIED/version snapshot. It joins the outer approval/disposition transaction and does not create a card event, notification or external work.

- **Inputs**: planning/04 C02/C06/C10/C11 and M00 API_BASELINE.md; new DTO schemas require coordinator agreement.
- **Responsibility**: safe error envelopes, versioned explicit request encoding, local audit, successful-command retention and minimal readiness/capabilities.
- **Outputs**: typed safe ports joined to the caller's transaction. No PII payload extension, external audit jobs or provider calls.
- **Verification**: backend Maven verify; encoding vectors, old HMAC versions, same-key concurrency and JDBC/JPA rollback are tested on temporary MySQL.
- **Review**: current authorization precedes replay. Recheck after domain locks; full rollback/retry on insertion races. Retention expiry never authorizes a second business command. Hashing secrets remain backend-only.

## 2026-11-30 explicitly authorized Blockchain capture

Older local-only/no-outbox statements above are superseded only for the finite Blockchain allowlist. LocalAuditPort calls BlockchainCapture in the same transaction; its assignment overload keeps one eventId for both views. Disabled mode still inserts no external work. No generic/PII snapshot extension, RPC or WhatsApp behavior is introduced. See blockchain/CONTEXT.md and MANUAL_BLOCKCHAIN.
