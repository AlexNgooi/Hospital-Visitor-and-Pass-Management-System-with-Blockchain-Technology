-- Operator-run synthetic data for patient-dummy.setup.sql; no application connection is changed.
-- Run this COMPLETE file in ONE MySQL Workbench connection, with stop-on-error enabled.
-- All four base tables must be empty; otherwise all four INSERT statements are skipped.
-- If execution fails before COMMIT, run ROLLBACK in the SAME connection and inspect the error.
-- Never use mysql --force or run selected INSERT statements independently.
-- All patient names, identity/contact details, addresses and clinical descriptions are fictional.
-- Cohort: 40 patients; 12 currently admitted, 28 discharged-only; 4 current patients have an earlier stay.

USE hsaas_patient_dummy;
START TRANSACTION;

-- Relative UTC times keep the sample usable on the actual date of manual import.
SET @patient_seed_now = UTC_TIMESTAMP(6);
SET @patient_seed_empty = (
  NOT EXISTS (SELECT 1 FROM patients)
  AND NOT EXISTS (SELECT 1 FROM wards)
  AND NOT EXISTS (SELECT 1 FROM beds)
  AND NOT EXISTS (SELECT 1 FROM admissions)
);

-- Standalone ward codes require explicit HSAAS catalogue mapping during later integration.
INSERT INTO wards (ward_id, ward_code, ward_name, floor, is_active)
SELECT ward_id, ward_code, ward_name, floor, TRUE
FROM (
  SELECT 1 AS ward_id, 'WARD_3A' AS ward_code, 'Wad Perubatan 3A' AS ward_name, '3' AS floor
  UNION ALL SELECT 2, 'WARD_3B', 'Wad Pembedahan 3B', '3'
  UNION ALL SELECT 3, 'WARD_4A', 'Wad Ortopedik 4A', '4'
) AS seed_wards
WHERE @patient_seed_empty = 1;

INSERT INTO beds (bed_id, ward_id, bed_number, is_active)
SELECT bed_id, ward_id, bed_number, TRUE
FROM (
  SELECT 1 AS bed_id, 1 AS ward_id, '3A-01' AS bed_number
  UNION ALL SELECT 2, 1, '3A-02'
  UNION ALL SELECT 3, 1, '3A-03'
  UNION ALL SELECT 4, 1, '3A-04'
  UNION ALL SELECT 5, 2, '3B-01'
  UNION ALL SELECT 6, 2, '3B-02'
  UNION ALL SELECT 7, 2, '3B-03'
  UNION ALL SELECT 8, 2, '3B-04'
  UNION ALL SELECT 9, 3, '4A-01'
  UNION ALL SELECT 10, 3, '4A-02'
  UNION ALL SELECT 11, 3, '4A-03'
  UNION ALL SELECT 12, 3, '4A-04'
) AS seed_beds
WHERE @patient_seed_empty = 1;

-- Generated identity/contact/address values are fictional; provenance remains in these comments.
-- MRN 001040 deliberately retains its leading zeroes.
INSERT INTO patients (patient_id, mrn, full_name, identity_no, date_of_birth, gender, phone, address)
SELECT patient_id, mrn, full_name,
  identity_no, date_of_birth, gender, phone, address
FROM (
  SELECT 1 AS patient_id, '100001' AS mrn, 'Aiman Hakimi bin Rahman' AS full_name, '750612142237' AS identity_no, '1975-06-12' AS date_of_birth, 'MALE' AS gender, '+601132480073' AS phone, 'No. 11, Jalan Meranti 2, Taman Seri Murni, 43300 Seri Kembangan, Selangor' AS address
  UNION ALL SELECT 2, '100002', 'Lim Mei Lin', '821123072374', '1982-11-23', 'FEMALE', '+601132480146', 'No. 14, Jalan Melur 3, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 3, '100003', 'Arun Kumar a/l Rajan', '890407012511', '1989-04-07', 'MALE', '+601132480219', 'No. 17, Jalan Anggerik 4, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 4, '100004', 'Nur Aina binti Abdullah', '960918042648', '1996-09-18', 'FEMALE', '+601132480292', 'No. 20, Jalan Kenanga 5, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 5, '100005', 'Tan Wei Jun', '030202102785', '2003-02-02', 'MALE', '+601132480365', 'No. 23, Jalan Cempaka 6, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 6, '100006', 'Kavitha a/p Subramaniam', '740713142922', '1974-07-13', 'FEMALE', '+601132480438', 'No. 26, Jalan Meranti 7, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 7, '100007', 'Farid bin Ismail', '811224073059', '1981-12-24', 'MALE', '+601132480511', 'No. 29, Jalan Melur 8, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 8, '100008', 'Siti Aisyah binti Hassan', '880508013196', '1988-05-08', 'FEMALE', '+601132480584', 'No. 32, Jalan Anggerik 1, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 9, '100009', 'Daniel Wong Kai Ming', '951019043333', '1995-10-19', 'MALE', '+601132480657', 'No. 35, Jalan Kenanga 2, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 10, '100010', 'Priya a/p Krishnan', '020303103470', '2002-03-03', 'FEMALE', '+601132480730', 'No. 38, Jalan Cempaka 3, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 11, '100011', 'Muhammad Hakim bin Zainal', '730814143607', '1973-08-14', 'MALE', '+601132480803', 'No. 41, Jalan Meranti 4, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 12, '100012', 'Lee Jia Yi', '800125073744', '1980-01-25', 'FEMALE', '+601132480876', 'No. 44, Jalan Melur 5, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 13, '100013', 'Ravi Chandran a/l Maniam', '870609013881', '1987-06-09', 'MALE', '+601132480949', 'No. 47, Jalan Anggerik 6, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 14, '100014', 'Nadia binti Yusof', '941120044018', '1994-11-20', 'FEMALE', '+601132481022', 'No. 50, Jalan Kenanga 7, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 15, '100015', 'Chong Jun Hao', '010404104155', '2001-04-04', 'MALE', '+601132481095', 'No. 53, Jalan Cempaka 8, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 16, '100016', 'Devi a/p Muthusamy', '720915144292', '1972-09-15', 'FEMALE', '+601132481168', 'No. 56, Jalan Meranti 1, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 17, '100017', 'Azlan bin Osman', '790226074429', '1979-02-26', 'MALE', '+601132481241', 'No. 59, Jalan Melur 2, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 18, '100018', 'Ng Hui Min', '860710014566', '1986-07-10', 'FEMALE', '+601132481314', 'No. 62, Jalan Anggerik 3, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 19, '100019', 'Kumar a/l Selvaraj', '931221044703', '1993-12-21', 'MALE', '+601132481387', 'No. 65, Jalan Kenanga 4, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 20, '100020', 'Amira binti Roslan', '000505104840', '2000-05-05', 'FEMALE', '+601132481460', 'No. 68, Jalan Cempaka 5, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 21, '100021', 'Ahmad Firdaus bin Hamid', '711016144977', '1971-10-16', 'MALE', '+601132481533', 'No. 71, Jalan Meranti 6, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 22, '100022', 'Teoh Xin Yi', '780327075114', '1978-03-27', 'FEMALE', '+601132481606', 'No. 74, Jalan Melur 7, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 23, '100023', 'Suresh a/l Ganesan', '850811015251', '1985-08-11', 'MALE', '+601132481679', 'No. 77, Jalan Anggerik 8, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 24, '100024', 'Hana binti Faizal', '920122045388', '1992-01-22', 'FEMALE', '+601132481752', 'No. 80, Jalan Kenanga 1, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 25, '100025', 'Goh Zhi Wei', '990606105525', '1999-06-06', 'MALE', '+601132481825', 'No. 83, Jalan Cempaka 2, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 26, '100026', 'Latha a/p Narayanan', '701117145662', '1970-11-17', 'FEMALE', '+601132481898', 'No. 86, Jalan Meranti 3, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 27, '100027', 'Imran bin Khalid', '770401075799', '1977-04-01', 'MALE', '+601132481971', 'No. 89, Jalan Melur 4, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 28, '100028', 'Yap Pei Shan', '840912015936', '1984-09-12', 'FEMALE', '+601132482044', 'No. 92, Jalan Anggerik 5, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 29, '100029', 'Vijay a/l Ramasamy', '910223046073', '1991-02-23', 'MALE', '+601132482117', 'No. 95, Jalan Kenanga 6, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 30, '100030', 'Alya binti Shahril', '980707106210', '1998-07-07', 'FEMALE', '+601132482190', 'No. 98, Jalan Cempaka 7, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 31, '100031', 'Syafiq bin Jamal', '691218146347', '1969-12-18', 'MALE', '+601132482263', 'No. 101, Jalan Meranti 8, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 32, '100032', 'Chew Wen Jie', '760502076485', '1976-05-02', 'MALE', '+601132482336', 'No. 104, Jalan Melur 1, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 33, '100033', 'Anita a/p Mohan', '831013016620', '1983-10-13', 'FEMALE', '+601132482409', 'No. 107, Jalan Anggerik 2, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 34, '100034', 'Irfan bin Mustapha', '900324046759', '1990-03-24', 'MALE', '+601132482482', 'No. 110, Jalan Kenanga 3, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 35, '100035', 'Low Li Ting', '970808106894', '1997-08-08', 'FEMALE', '+601132482555', 'No. 113, Jalan Cempaka 4, Taman Sentosa, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 36, '100036', 'Rani a/p Balakrishnan', '680119147032', '1968-01-19', 'FEMALE', '+601132482628', 'No. 116, Jalan Meranti 5, Taman Seri Murni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 37, '100037', 'Fahmi bin Sulaiman', '750603077169', '1975-06-03', 'MALE', '+601132482701', 'No. 119, Jalan Melur 6, Taman Bukit Hijau, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 38, '100038', 'Ong Yu Xuan', '821114017306', '1982-11-14', 'FEMALE', '+601132482774', 'No. 122, Jalan Anggerik 7, Taman Harmoni, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 39, '100039', 'Deepa a/p Nadarajan', '890425047442', '1989-04-25', 'FEMALE', '+601132482847', 'No. 125, Jalan Kenanga 8, Taman Putra Jaya, 43300 Seri Kembangan, Selangor'
  UNION ALL SELECT 40, '001040', 'Sara binti Azmi', '960909107580', '1996-09-09', 'FEMALE', '+601132482920', 'No. 128, Jalan Cempaka 1, Taman Sentosa, 43300 Seri Kembangan, Selangor'
) AS seed_patients
WHERE @patient_seed_empty = 1;

-- Closed historical stays are inserted first; current stays use distinct patients and beds.
-- Every admission has its own number. MRNs belong to patients and do not change on readmission.
-- Generated open_patient_id/open_bed_id are never written explicitly.
INSERT INTO admissions
  (admission_id, admission_no, patient_id, bed_id, admitted_at, discharged_at, diagnosis, clinical_notes)
SELECT admission_id, admission_no, patient_id, bed_id, admitted_at, discharged_at, diagnosis, clinical_notes
FROM (
  SELECT 1 AS admission_id, 'ADM-0001' AS admission_no, 1 AS patient_id, 5 AS bed_id, @patient_seed_now - INTERVAL 4560 HOUR AS admitted_at, @patient_seed_now - INTERVAL 4440 HOUR AS discharged_at, 'Acute appendicitis' AS diagnosis, 'Discharged in stable condition. Outpatient follow-up arranged.' AS clinical_notes
  UNION ALL SELECT 2, 'ADM-0002', 2, 6, @patient_seed_now - INTERVAL 4320 HOUR, @patient_seed_now - INTERVAL 4200 HOUR, 'Symptomatic gallstones', 'Discharged in stable condition. Outpatient follow-up arranged.'
  UNION ALL SELECT 3, 'ADM-0003', 3, 7, @patient_seed_now - INTERVAL 4080 HOUR, @patient_seed_now - INTERVAL 3960 HOUR, 'Inguinal hernia', 'Discharged in stable condition. Outpatient follow-up arranged.'
  UNION ALL SELECT 4, 'ADM-0004', 4, 8, @patient_seed_now - INTERVAL 3840 HOUR, @patient_seed_now - INTERVAL 3720 HOUR, 'Postoperative wound infection', 'Discharged in stable condition. Outpatient follow-up arranged.'
  UNION ALL SELECT 5, 'ADM-0005', 13, 1, @patient_seed_now - INTERVAL 2880 HOUR, @patient_seed_now - INTERVAL 2760 HOUR, 'Community-acquired pneumonia', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 6, 'ADM-0006', 14, 2, @patient_seed_now - INTERVAL 2856 HOUR, @patient_seed_now - INTERVAL 2736 HOUR, 'Acute asthma exacerbation', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 7, 'ADM-0007', 15, 3, @patient_seed_now - INTERVAL 2832 HOUR, @patient_seed_now - INTERVAL 2712 HOUR, 'Lower limb cellulitis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 8, 'ADM-0008', 16, 4, @patient_seed_now - INTERVAL 2808 HOUR, @patient_seed_now - INTERVAL 2688 HOUR, 'Acute gastroenteritis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 9, 'ADM-0009', 17, 5, @patient_seed_now - INTERVAL 2784 HOUR, @patient_seed_now - INTERVAL 2664 HOUR, 'Acute appendicitis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 10, 'ADM-0010', 18, 6, @patient_seed_now - INTERVAL 2760 HOUR, @patient_seed_now - INTERVAL 2640 HOUR, 'Symptomatic gallstones', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 11, 'ADM-0011', 19, 7, @patient_seed_now - INTERVAL 2736 HOUR, @patient_seed_now - INTERVAL 2616 HOUR, 'Inguinal hernia', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 12, 'ADM-0012', 20, 8, @patient_seed_now - INTERVAL 2712 HOUR, @patient_seed_now - INTERVAL 2592 HOUR, 'Postoperative wound infection', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 13, 'ADM-0013', 21, 9, @patient_seed_now - INTERVAL 2688 HOUR, @patient_seed_now - INTERVAL 2568 HOUR, 'Closed ankle fracture', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 14, 'ADM-0014', 22, 10, @patient_seed_now - INTERVAL 2664 HOUR, @patient_seed_now - INTERVAL 2544 HOUR, 'Distal radius fracture', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 15, 'ADM-0015', 23, 11, @patient_seed_now - INTERVAL 2640 HOUR, @patient_seed_now - INTERVAL 2520 HOUR, 'Knee ligament injury', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 16, 'ADM-0016', 24, 12, @patient_seed_now - INTERVAL 2616 HOUR, @patient_seed_now - INTERVAL 2496 HOUR, 'Lumbar disc prolapse', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 17, 'ADM-0017', 25, 1, @patient_seed_now - INTERVAL 2280 HOUR, @patient_seed_now - INTERVAL 2160 HOUR, 'Community-acquired pneumonia', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 18, 'ADM-0018', 26, 2, @patient_seed_now - INTERVAL 2256 HOUR, @patient_seed_now - INTERVAL 2136 HOUR, 'Acute asthma exacerbation', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 19, 'ADM-0019', 27, 3, @patient_seed_now - INTERVAL 2232 HOUR, @patient_seed_now - INTERVAL 2112 HOUR, 'Lower limb cellulitis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 20, 'ADM-0020', 28, 4, @patient_seed_now - INTERVAL 2208 HOUR, @patient_seed_now - INTERVAL 2088 HOUR, 'Acute gastroenteritis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 21, 'ADM-0021', 29, 5, @patient_seed_now - INTERVAL 2184 HOUR, @patient_seed_now - INTERVAL 2064 HOUR, 'Acute appendicitis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 22, 'ADM-0022', 30, 6, @patient_seed_now - INTERVAL 2160 HOUR, @patient_seed_now - INTERVAL 2040 HOUR, 'Symptomatic gallstones', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 23, 'ADM-0023', 31, 7, @patient_seed_now - INTERVAL 2136 HOUR, @patient_seed_now - INTERVAL 2016 HOUR, 'Inguinal hernia', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 24, 'ADM-0024', 32, 8, @patient_seed_now - INTERVAL 2112 HOUR, @patient_seed_now - INTERVAL 1992 HOUR, 'Postoperative wound infection', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 25, 'ADM-0025', 33, 9, @patient_seed_now - INTERVAL 2088 HOUR, @patient_seed_now - INTERVAL 1968 HOUR, 'Closed ankle fracture', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 26, 'ADM-0026', 34, 10, @patient_seed_now - INTERVAL 2064 HOUR, @patient_seed_now - INTERVAL 1944 HOUR, 'Distal radius fracture', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 27, 'ADM-0027', 35, 11, @patient_seed_now - INTERVAL 2040 HOUR, @patient_seed_now - INTERVAL 1920 HOUR, 'Knee ligament injury', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 28, 'ADM-0028', 36, 12, @patient_seed_now - INTERVAL 2016 HOUR, @patient_seed_now - INTERVAL 1896 HOUR, 'Lumbar disc prolapse', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 29, 'ADM-0029', 37, 1, @patient_seed_now - INTERVAL 1680 HOUR, @patient_seed_now - INTERVAL 1560 HOUR, 'Community-acquired pneumonia', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 30, 'ADM-0030', 38, 2, @patient_seed_now - INTERVAL 1656 HOUR, @patient_seed_now - INTERVAL 1536 HOUR, 'Acute asthma exacerbation', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 31, 'ADM-0031', 39, 3, @patient_seed_now - INTERVAL 1632 HOUR, @patient_seed_now - INTERVAL 1512 HOUR, 'Lower limb cellulitis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 32, 'ADM-0032', 40, 4, @patient_seed_now - INTERVAL 1608 HOUR, @patient_seed_now - INTERVAL 1488 HOUR, 'Acute gastroenteritis', 'Treatment completed. Discharged with follow-up appointment.'
  UNION ALL SELECT 33, 'ADM-0033', 1, 1, @patient_seed_now - INTERVAL 48 HOUR, NULL, 'Community-acquired pneumonia', 'Previous admission noted. Admitted for further inpatient management.'
  UNION ALL SELECT 34, 'ADM-0034', 2, 2, @patient_seed_now - INTERVAL 72 HOUR, NULL, 'Acute asthma exacerbation', 'Previous admission noted. Admitted for further inpatient management.'
  UNION ALL SELECT 35, 'ADM-0035', 3, 3, @patient_seed_now - INTERVAL 96 HOUR, NULL, 'Lower limb cellulitis', 'Previous admission noted. Admitted for further inpatient management.'
  UNION ALL SELECT 36, 'ADM-0036', 4, 4, @patient_seed_now - INTERVAL 120 HOUR, NULL, 'Acute gastroenteritis', 'Previous admission noted. Admitted for further inpatient management.'
  UNION ALL SELECT 37, 'ADM-0037', 5, 5, @patient_seed_now - INTERVAL 24 HOUR, NULL, 'Acute appendicitis', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 38, 'ADM-0038', 6, 6, @patient_seed_now - INTERVAL 48 HOUR, NULL, 'Symptomatic gallstones', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 39, 'ADM-0039', 7, 7, @patient_seed_now - INTERVAL 72 HOUR, NULL, 'Inguinal hernia', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 40, 'ADM-0040', 8, 8, @patient_seed_now - INTERVAL 96 HOUR, NULL, 'Postoperative wound infection', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 41, 'ADM-0041', 9, 9, @patient_seed_now - INTERVAL 120 HOUR, NULL, 'Closed ankle fracture', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 42, 'ADM-0042', 10, 10, @patient_seed_now - INTERVAL 24 HOUR, NULL, 'Distal radius fracture', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 43, 'ADM-0043', 11, 11, @patient_seed_now - INTERVAL 48 HOUR, NULL, 'Knee ligament injury', 'Admitted for inpatient management. Daily review planned.'
  UNION ALL SELECT 44, 'ADM-0044', 12, 12, @patient_seed_now - INTERVAL 72 HOUR, NULL, 'Lumbar disc prolapse', 'Admitted for inpatient management. Daily review planned.'
 ) AS seed_admissions
WHERE @patient_seed_empty = 1;

COMMIT;

-- Read-only results for manual verification; private patient/clinical columns are not selected.
SELECT IF(@patient_seed_empty = 1,
  'INSERTED: 40 patients, 3 wards, 12 beds, 44 admissions; expected 12 lookup rows.',
  'SKIPPED: at least one base table was not empty; no seed rows were inserted.') AS seed_result;

SELECT 'patients' AS table_name, COUNT(*) AS row_count FROM patients
UNION ALL SELECT 'wards', COUNT(*) FROM wards
UNION ALL SELECT 'beds', COUNT(*) FROM beds
UNION ALL SELECT 'admissions', COUNT(*) FROM admissions
UNION ALL SELECT 'penjaga_patient_lookup', COUNT(*) FROM penjaga_patient_lookup;

SELECT mrn, patient_name, ward_code, ward_name, floor, bed_number
FROM penjaga_patient_lookup ORDER BY mrn;
