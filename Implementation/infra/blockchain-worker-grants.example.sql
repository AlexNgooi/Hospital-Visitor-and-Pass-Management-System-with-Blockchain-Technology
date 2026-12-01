-- Operator review only, after V13/V14 on the dedicated native schema.
-- First create hsaas_blockchain_worker@127.0.0.1 in a local DBA GUI with a private unique password.
-- Never use the application/root account for the worker. No database or account is created by this file.
GRANT SELECT ON hsaas_manual_native.blockchain_outbox TO 'hsaas_blockchain_worker'@'127.0.0.1';
GRANT SELECT ON hsaas_manual_native.blockchain_worker_evidence TO 'hsaas_blockchain_worker'@'127.0.0.1';
GRANT UPDATE (
    status, attempts, next_attempt_at, lease_token, lease_until,
    submitted_digest, confirmed_digest, signed_bytes, signed_signature,
    submission_failed, checkpoint, last_error, verification_status, verify_requested, checked_at
) ON hsaas_manual_native.blockchain_outbox TO 'hsaas_blockchain_worker'@'127.0.0.1';
