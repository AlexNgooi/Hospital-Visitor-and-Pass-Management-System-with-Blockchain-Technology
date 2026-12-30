-- A pass and its ordered outbox share the domain transaction. Existing cards are imported separately.
CREATE TABLE pass_tokens (
 card_id CHAR(36) PRIMARY KEY,
 pass_key CHAR(36) NOT NULL UNIQUE,
 token_id CHAR(66) UNIQUE,
 chain_id VARCHAR(64) NOT NULL,
 package_id CHAR(66) NOT NULL,
 index_id CHAR(66) NOT NULL,
 next_sequence INT UNSIGNED NOT NULL DEFAULT 0,
 confirmed_count INT UNSIGNED NOT NULL DEFAULT 0,
 released BOOLEAN NOT NULL DEFAULT FALSE,
 FOREIGN KEY(card_id) REFERENCES cards(id)
);

CREATE TABLE pass_activities (
 event_id CHAR(36) PRIMARY KEY,
 card_id CHAR(36) NOT NULL,
 sequence_no INT UNSIGNED NOT NULL,
 event_key CHAR(36) NOT NULL UNIQUE,
 event_type VARCHAR(32) NOT NULL,
 occurred_at DATETIME(6) NOT NULL,
 origin ENUM('LIVE','LEGACY_LINK','BACKFILL') NOT NULL,
 legacy_check ENUM('RECEIPT_ONLY','TRANSACTION') NULL,
 legacy_reference VARCHAR(352) NOT NULL DEFAULT '',
 nonce_hex CHAR(64) NOT NULL,
 evidence_hash CHAR(64) NOT NULL,
 status ENUM('PENDING','RETRY','SUBMITTING','UNKNOWN','CONFIRMED','BLOCKED') NOT NULL DEFAULT 'PENDING',
 digest VARCHAR(64) NULL,
 confirmed_at DATETIME(6) NULL,
 signed_bytes MEDIUMTEXT NULL,
 signature TEXT NULL,
 attempts INT NOT NULL DEFAULT 0,
 next_attempt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 lease_token CHAR(36) NULL,
 lease_until DATETIME(6) NULL,
 UNIQUE(card_id,sequence_no),
 INDEX pass_work(status,next_attempt,lease_until),
 FOREIGN KEY(card_id) REFERENCES pass_tokens(card_id),
 FOREIGN KEY(event_id) REFERENCES audit_events(event_id)
);

-- One immutable deployment is selected explicitly. The worker must match it before claiming work.
CREATE TABLE pass_deployment (
 singleton TINYINT PRIMARY KEY CHECK(singleton=1),
 chain_id VARCHAR(64) NOT NULL,
 package_id CHAR(66) NOT NULL,
 index_id CHAR(66) NOT NULL
);

DELIMITER $$
CREATE PROCEDURE queue_pass_activity(
 IN source_card CHAR(36), IN source_id CHAR(36), IN activity_type VARCHAR(32),
 IN recorded DATETIME(6), IN activity_origin VARCHAR(16), IN old_check VARCHAR(16), IN old_ref VARCHAR(352)
)
BEGIN
 DECLARE seq INT;
 DECLARE secret CHAR(64);
 DECLARE public_event CHAR(36);
 DECLARE public_card CHAR(36);
 IF activity_type='CARD_REGISTERED' THEN
   INSERT INTO pass_tokens(card_id,pass_key,chain_id,package_id,index_id,released)
   SELECT source_card,UUID(),chain_id,package_id,index_id,activity_origin='LIVE' FROM pass_deployment WHERE singleton=1;
 END IF;
 SELECT next_sequence,pass_key INTO seq,public_card FROM pass_tokens WHERE card_id=source_card FOR UPDATE;
 IF public_card IS NOT NULL THEN
   IF (seq=0) <> (activity_type='CARD_REGISTERED') THEN
     SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid pass creation sequence';
   END IF;
   SET secret=HEX(RANDOM_BYTES(32));
   SET public_event=UUID();
   -- Freeze the original safe snapshot and reason, never the current card or loan state.
   INSERT INTO pass_activities(event_id,card_id,sequence_no,event_key,event_type,occurred_at,origin,
     legacy_check,legacy_reference,nonce_hex,evidence_hash)
   SELECT source_id,source_card,seq,public_event,activity_type,recorded,activity_origin,
     old_check,old_ref,secret,SHA2(CONCAT('HSAAS_PASS_V1|',public_card,'|',seq,'|',public_event,'|',
       activity_type,'|',DATE_FORMAT(recorded,'%Y-%m-%dT%H:%i:%s.%f'),'|',activity_origin,'|',old_ref,'|',
       source_id,'|',COALESCE(a.actor_id,'-'),'|',COALESCE(e.reason_code,'-'),'|',
       COALESCE(e.assignment_id,'-'),'|',CAST(a.safe_snapshot AS CHAR CHARACTER SET utf8mb4),'|',secret),256)
   FROM audit_events a LEFT JOIN lifecycle_events e ON e.commitment_event_id=a.event_id
   WHERE a.event_id=source_id AND a.action=activity_type AND a.target_ref=CONCAT('CARD:',source_card);
   IF ROW_COUNT()<>1 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Invalid activity source'; END IF;
   UPDATE pass_tokens SET next_sequence=seq+1 WHERE card_id=source_card;
 END IF;
END$$

DELIMITER ;
