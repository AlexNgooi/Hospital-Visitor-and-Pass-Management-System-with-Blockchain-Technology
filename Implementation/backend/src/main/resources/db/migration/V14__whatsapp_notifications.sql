-- V13 is reserved for the independent blockchain increment. Never backfill historical sends.
ALTER TABLE registration_consents DROP CHECK registration_consent_purpose;
ALTER TABLE registration_consents ADD COLUMN revoked_at DATETIME(6) NULL,
 ADD CONSTRAINT registration_consent_purpose CHECK (
   (purpose IN ('PRIVACY_ACK','PASS_TERMS') AND granted=TRUE AND revoked_at IS NULL)
   OR purpose='WHATSAPP_PASS_DETAILS');

-- One combined details message per physical assignment, including multi-card issue batches.
CREATE TABLE notification_jobs (
 id CHAR(36) PRIMARY KEY,
 assignment_id CHAR(36) NOT NULL,
 registration_id BIGINT NOT NULL,
 kind VARCHAR(32) NOT NULL,
 consent_purpose VARCHAR(32) NOT NULL DEFAULT 'WHATSAPP_PASS_DETAILS',
 template_version VARCHAR(64) NOT NULL,
 dispatch_profile CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 payload JSON NOT NULL,
 environment VARCHAR(16) NOT NULL,
 status VARCHAR(16) NOT NULL,
 version BIGINT NOT NULL DEFAULT 0,
 lease_token CHAR(36) NULL,
 lease_expires_at DATETIME(6) NULL,
 provider_message_id CHAR(34) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
 safe_error VARCHAR(64) NULL,
 created_at DATETIME(6) NOT NULL,
 updated_at DATETIME(6) NOT NULL,
 submitted_at DATETIME(6) NULL,
 UNIQUE(assignment_id,kind),
 FOREIGN KEY(assignment_id) REFERENCES card_assignments(id),
 FOREIGN KEY(registration_id,consent_purpose) REFERENCES registration_consents(registration_id,purpose),
 CONSTRAINT notification_kind CHECK(kind='COMBINED_PASS_DETAILS'),
 CONSTRAINT notification_consent CHECK(consent_purpose='WHATSAPP_PASS_DETAILS'),
 CONSTRAINT notification_environment CHECK(environment IN ('synthetic','test')),
 CONSTRAINT notification_status CHECK(status IN ('QUEUED','SUBMITTING','ACCEPTED','SENT','DELIVERED','FAILED','UNKNOWN','CANCELLED')),
 CONSTRAINT notification_version CHECK(version BETWEEN 0 AND 9007199254740991),
 INDEX notification_claim(environment,status,created_at,id),
 INDEX notification_lease(status,lease_expires_at)
);
-- Twilio status callbacks have no guaranteed event ID. This digest deduplicates logical SID/status/error receipts.
CREATE TABLE notification_receipts (
 receipt_key CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 job_id CHAR(36) NOT NULL,
 verified_status VARCHAR(16) NOT NULL,
 received_at DATETIME(6) NOT NULL,
 CONSTRAINT notification_receipt_status CHECK(verified_status IN ('ACCEPTED','SENT','DELIVERED','FAILED')),
 FOREIGN KEY(job_id) REFERENCES notification_jobs(id)
);
-- Serializes all local workers at the Sandbox's maximum one submission per three seconds.
CREATE TABLE notification_dispatch_gate (
 id INTEGER PRIMARY KEY,
 next_submit_at DATETIME(6) NOT NULL,
 lease_token CHAR(36) NULL,
 CONSTRAINT notification_single_gate CHECK(id=1)
);
INSERT INTO notification_dispatch_gate(id,next_submit_at) VALUES(1,'1970-01-01 00:00:00');
-- Store keyed contact digests and first-received timestamps, never inbound bodies or raw phone numbers.
CREATE TABLE notification_inbound (
 provider_message_id CHAR(34) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 contact_digest BINARY(32) NOT NULL,
 received_at DATETIME(6) NOT NULL,
 INDEX notification_inbound_contact(contact_digest,received_at)
);
CREATE TABLE notification_sessions (
 contact_digest BINARY(32) PRIMARY KEY,
 last_inbound_at DATETIME(6) NOT NULL,
 blocked BOOLEAN NOT NULL DEFAULT FALSE
);
