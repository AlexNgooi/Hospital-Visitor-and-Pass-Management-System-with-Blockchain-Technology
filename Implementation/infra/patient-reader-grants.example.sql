-- Operator-only template. An existing separately owned patient database/view is required.
-- Replace the password locally, or use the already prepared private setup file outside Git.
-- Run with stop-on-error; do not reset or broaden an existing account's privileges.
USE hsaas_patient_dummy;
SELECT mrn,patient_name,ward_code,ward_name,floor,bed_number FROM penjaga_patient_lookup WHERE 1=0;
CREATE USER 'hsaas_patient_reader'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_A_UNIQUE_LOCAL_PASSWORD';
GRANT SELECT ON hsaas_patient_dummy.penjaga_patient_lookup TO 'hsaas_patient_reader'@'127.0.0.1';
