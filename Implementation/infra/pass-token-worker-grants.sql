-- Run as the local database administrator after V15 on the dedicated schema only.
GRANT SELECT, UPDATE (token_id, confirmed_count)
ON hsaas_manual_native.pass_tokens TO 'hsaas_blockchain_worker'@'127.0.0.1';
GRANT SELECT, UPDATE (status, digest, confirmed_at, signed_bytes, signature, attempts, next_attempt, lease_token, lease_until)
ON hsaas_manual_native.pass_activities TO 'hsaas_blockchain_worker'@'127.0.0.1';
