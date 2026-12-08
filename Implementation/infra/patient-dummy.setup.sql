-- Empty, standalone hospital dummy schema for manual execution.
-- Requires MySQL 8.0.16+ (enforced CHECK constraints).
-- Run once using an account allowed to create a database, tables and a DEFINER view.
-- Enable stop-on-error. Never use mysql --force. If the database exists, STOP and inspect it.
-- No patient data or database accounts are created by this script.
-- Store all DATETIME values in UTC.

CREATE DATABASE hsaas_patient_dummy
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_as_cs;

USE hsaas_patient_dummy;

-- One patient keeps the same MRN across admissions; text preserves leading zeroes.
CREATE TABLE patients (
  patient_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  mrn VARCHAR(25) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  identity_no VARCHAR(30) NULL,
  date_of_birth DATE NULL,
  gender VARCHAR(16) NULL,
  phone VARCHAR(20) NULL,
  address VARCHAR(255) NULL,
  PRIMARY KEY (patient_id),
  UNIQUE KEY uq_patients_mrn (mrn),
  CONSTRAINT chk_patients_mrn
    CHECK (REGEXP_LIKE(mrn, '^[A-Za-z0-9][A-Za-z0-9-]{0,24}$', 'c')
      AND NOT REGEXP_LIKE(mrn, '[^A-Za-z0-9-]', 'c')),
  CONSTRAINT chk_patients_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0)
) ENGINE=InnoDB;

-- Stable ward codes will be mapped to the HSAAS destination catalogue during later integration.
CREATE TABLE wards (
  ward_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ward_code VARCHAR(32) NOT NULL,
  ward_name VARCHAR(120) NOT NULL,
  floor VARCHAR(20) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (ward_id),
  UNIQUE KEY uq_wards_code (ward_code),
  CONSTRAINT chk_wards_code
    CHECK (CHAR_LENGTH(ward_code) > 0 AND NOT REGEXP_LIKE(ward_code, '[^A-Za-z0-9_-]', 'c')),
  CONSTRAINT chk_wards_name CHECK (CHAR_LENGTH(TRIM(ward_name)) > 0),
  CONSTRAINT chk_wards_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB;

-- Bed numbers are unique within a ward. Referenced beds cannot be deleted.
CREATE TABLE beds (
  bed_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ward_id BIGINT UNSIGNED NOT NULL,
  bed_number VARCHAR(32) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (bed_id),
  UNIQUE KEY uq_beds_ward_number (ward_id, bed_number),
  CONSTRAINT fk_beds_ward FOREIGN KEY (ward_id)
    REFERENCES wards (ward_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_beds_number CHECK (CHAR_LENGTH(TRIM(bed_number)) > 0),
  CONSTRAINT chk_beds_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB;

-- Each stay receives a new admission number; discharge closes that stay without deleting history.
-- NULL discharge means an open stay. Do not add a separate, potentially conflicting status flag.
CREATE TABLE admissions (
  admission_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admission_no VARCHAR(32) NOT NULL,
  patient_id BIGINT UNSIGNED NOT NULL,
  bed_id BIGINT UNSIGNED NOT NULL,
  admitted_at DATETIME(6) NOT NULL,
  discharged_at DATETIME(6) NULL,
  diagnosis VARCHAR(255) NULL,
  clinical_notes TEXT NULL,
  -- Computed nullable unique keys permit multiple closed stays and one open stay per patient/bed.
  -- Never supply these helper columns when inserting or updating an admission.
  open_patient_id BIGINT UNSIGNED GENERATED ALWAYS AS
    (CASE WHEN discharged_at IS NULL THEN patient_id ELSE NULL END) STORED,
  open_bed_id BIGINT UNSIGNED GENERATED ALWAYS AS
    (CASE WHEN discharged_at IS NULL THEN bed_id ELSE NULL END) STORED,
  PRIMARY KEY (admission_id),
  UNIQUE KEY uq_admissions_number (admission_no),
  UNIQUE KEY uq_admissions_open_patient (open_patient_id),
  UNIQUE KEY uq_admissions_open_bed (open_bed_id),
  KEY ix_admissions_patient_time (patient_id, admitted_at),
  KEY ix_admissions_bed_time (bed_id, admitted_at),
  CONSTRAINT fk_admissions_patient FOREIGN KEY (patient_id)
    REFERENCES patients (patient_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_admissions_bed FOREIGN KEY (bed_id)
    REFERENCES beds (bed_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_admissions_number CHECK (CHAR_LENGTH(TRIM(admission_no)) > 0),
  CONSTRAINT chk_admissions_dates CHECK (discharged_at IS NULL OR discharged_at >= admitted_at)
) ENGINE=InnoDB;

-- Future HSAAS access is limited to this view, excluding identity, contact and clinical data.
-- The executing operator becomes the view definer; retain that owner for view operation.
-- Later integration still requires provisioning a separate reader and granting SELECT on this view only.
CREATE ALGORITHM=MERGE SQL SECURITY DEFINER VIEW penjaga_patient_lookup AS
SELECT
  p.mrn,
  p.full_name AS patient_name,
  w.ward_code,
  w.ward_name,
  w.floor,
  b.bed_number
FROM admissions a
JOIN patients p ON p.patient_id = a.patient_id
JOIN beds b ON b.bed_id = a.bed_id
JOIN wards w ON w.ward_id = b.ward_id
WHERE a.discharged_at IS NULL
  AND a.admitted_at <= UTC_TIMESTAMP(6)
  AND b.is_active = TRUE
  AND w.is_active = TRUE;

-- No seed data, account provisioning, application migration or runtime switch belongs in this file.
-- Optional manual inspection after success (all counts should be zero):
-- SHOW FULL TABLES FROM hsaas_patient_dummy;
-- SELECT 'patients' AS table_name, COUNT(*) AS row_count FROM patients
-- UNION ALL SELECT 'wards', COUNT(*) FROM wards
-- UNION ALL SELECT 'beds', COUNT(*) FROM beds
-- UNION ALL SELECT 'admissions', COUNT(*) FROM admissions;
