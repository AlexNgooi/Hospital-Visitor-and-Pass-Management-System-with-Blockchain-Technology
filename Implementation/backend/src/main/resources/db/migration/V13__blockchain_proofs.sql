-- Forward-only: no historical audit rows are queued. V14 is reserved for WhatsApp.
CREATE TABLE blockchain_identities (
 local_ref VARCHAR(128) PRIMARY KEY, public_token CHAR(36) NOT NULL UNIQUE
);
-- Canonical evidence and nonce stay private. Workers need no visitor/account table access.
CREATE TABLE blockchain_outbox (
 event_id CHAR(36) PRIMARY KEY, canonical_snapshot MEDIUMTEXT NOT NULL,
 nonce_hex CHAR(64) NOT NULL, payload_hash CHAR(64) NOT NULL, actor_token CHAR(36) NOT NULL,
 chain_identifier VARCHAR(64) NOT NULL, package_id CHAR(66) NOT NULL, registry_id CHAR(66) NOT NULL,
 status VARCHAR(24) NOT NULL DEFAULT 'PENDING', attempts INT NOT NULL DEFAULT 0,
 next_attempt_at DATETIME(6) NOT NULL, lease_token CHAR(36) NULL, lease_until DATETIME(6) NULL,
 submitted_digest VARCHAR(64) NULL, confirmed_digest VARCHAR(64) NULL,
 signed_bytes MEDIUMTEXT NULL, signed_signature TEXT NULL, submission_failed BOOLEAN NOT NULL DEFAULT FALSE,
 checkpoint VARCHAR(32) NULL, last_error VARCHAR(40) NULL,
 verification_status VARCHAR(24) NOT NULL DEFAULT 'NOT_CHECKED', verify_requested BOOLEAN NOT NULL DEFAULT FALSE,
 checked_at DATETIME(6) NULL, created_at DATETIME(6) NOT NULL,
 FOREIGN KEY(event_id) REFERENCES audit_events(event_id),
 CONSTRAINT blockchain_status CHECK(status IN ('PENDING','RETRY','SUBMITTING','UNKNOWN','CONFIRMED','FAILED','MISMATCH')),
 CONSTRAINT blockchain_verification CHECK(verification_status IN ('NOT_CHECKED','QUEUED','VERIFIED','LOCAL_MISMATCH','CHAIN_MISMATCH','RPC_UNAVAILABLE','MISSING_ON_CHAIN')),
 INDEX blockchain_work(next_attempt_at,lease_until,status), INDEX blockchain_verify(verify_requested,lease_until)
);
-- A worker SELECT grant on this view exposes only safe immutable audit/pass evidence.
-- Issue-time comparisons omit later return/closure state, so legitimate returns never invalidate issue proofs.
CREATE VIEW blockchain_worker_evidence AS
SELECT a.event_id,a.action audit_action,a.target_ref audit_target,CAST(a.actor_id AS CHAR) audit_actor,
 a.safe_snapshot audit_snapshot,DATE_FORMAT(a.occurred_at,'%Y-%m-%dT%H:%i:%s.%f') audit_time,
 e.assignment_id source_assignment,e.event_type source_event_type,CAST(e.actor_id AS CHAR) source_actor,
 p.pass_reference source_pass_reference,p.card_id source_card_id,CAST(p.registration_id AS CHAR) source_registration_id,
 DATE_FORMAT(p.issued_at,'%Y-%m-%dT%H:%i:%s.%f') source_issued_at,
 DATE_FORMAT(p.due_at,'%Y-%m-%dT%H:%i:%s.%f') source_due_at,CAST(p.issued_by AS CHAR) source_issued_by,
 CASE WHEN e.event_type='RETURNED' THEN DATE_FORMAT(p.returned_at,'%Y-%m-%dT%H:%i:%s.%f') END source_returned_at,
 CASE WHEN e.event_type='RETURNED' THEN CAST(p.returned_by AS CHAR) END source_returned_by,
 CASE WHEN e.event_type='RETURNED' THEN DATE_FORMAT(p.closed_at,'%Y-%m-%dT%H:%i:%s.%f') END source_closed_at,
 CASE WHEN e.event_type='RETURNED' THEN p.closure_reason END source_closure_reason,
 p.return_rule_key source_return_rule_key,CAST(p.return_rule_version AS CHAR) source_return_rule_version,
 p.operation_origin source_operation_origin,p.environment source_environment
FROM audit_events a LEFT JOIN lifecycle_events e ON e.commitment_event_id=a.event_id AND e.event_type IN ('ISSUED','RETURNED')
LEFT JOIN card_assignments p ON p.id=e.assignment_id;
