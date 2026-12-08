# Local patient database integration

2026-12-08 publication scope: the user explicitly requested local/GitHub main synchronization through branch checkpoint `73f1b9f`. The running `e1b912d` source, original runtime-root and explicit patient/worker credential selections remain in place without another restart. Earlier no-merge/no-push wording describes source delivery; SQL/browser/business acceptance remains user-run.

This branch connects Penjaga MRN lookup to the separately owned `hsaas_patient_dummy` schema on loopback MySQL. The operator has already created the schema and imported the 40 generated patient profiles. Do not rerun setup/seed during application startup. All data remains synthetic even though patient values and admission numbers use natural formatting.

## Required operator preparation

1. In MySQL Workbench, execute the already prepared private `C:/Users/alexy/AppData/Local/HSAAS/patient-dataset/patient-reader.setup.private.sql` with stop-on-error enabled. It checks the existing view columns without patient rows, creates `hsaas_patient_reader` at `127.0.0.1`, and grants SELECT on `hsaas_patient_dummy.penjaga_patient_lookup` only. A matching new password has been saved in `patient-reader.native.env` in the same directory. Do not send that password in chat or commit these files. If the account exists, stop and inspect instead of resetting or broadening it.
2. In the running HSAAS Admin Destination page, add/enable these exact Ward codes. Each must have kind `WARD`; another active Ward is never substituted automatically.

| Code | Display name |
|---|---|
| WARD_3A | Wad Perubatan 3A |
| WARD_3B | Wad Pembedahan 3B |
| WARD_4A | Wad Ortopedik 4A |

The public template [reader grants](../../infra/patient-reader-grants.example.sql) is an alternative for a separately provisioned setup. The selected credential file accepts only `PATIENT_DB_PORT`, `PATIENT_DB_USER` and `PATIENT_DB_PASSWORD`. Schema, loopback host, account name and view are fixed. No application/worker account is reused, no clinical table privileges are granted, and no database service is managed.

## Readiness and startup

From `C:/Users/alexy/.codex/worktrees/patient-dataset-integration/FYP Dev`, run the read-only prerequisite check while the current app remains available:

```powershell
node Implementation/scripts/manual-demo.mjs patient-check --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --patient-database-config 'C:/Users/alexy/AppData/Local/HSAAS/patient-dataset/patient-reader.native.env'
```

This checks reader grants, all six view columns with a zero-row query, and active Ward-code mappings. It does not print patient rows, create schemas, or mutate data. Extra account privileges fail closed. The backend independently repeats its grant and view-contract checks when creating its separate read-only pool.

Only after prepared frontend/backend/worker artifacts and this prerequisite check succeed, use the existing owned native control to back up the app. Verify nonempty `database.sql`, `keys.json` and a matching `complete.json` before stopping the old owned app/worker. Start the new worktree with the original runtime root and both explicit integration files:

```powershell
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --patient-database-config 'C:/Users/alexy/AppData/Local/HSAAS/patient-dataset/patient-reader.native.env' --blockchain-worker-config 'C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env'
```

Keep the patient flag on later starts, or explicitly configure its absolute `patientDatabaseConfig` path in the original native JSON yourself. Without a selected patient file, this branch uses manual MRN review and never silently enables deterministic fixtures. Patient configuration is ignored on initialize/restore, and explicit patient flags on those operations are rejected. Original private app/worker configuration and historical signing keys stay in place.

Native backup still covers the application database and application keys only. The separate patient schema is not modified by this branch or included in that bundle; preserve its operator-owned data separately when editing it. No Flyway/application-schema migration, patient-schema migration, reseed, wallet setup or manual Blockchain transaction is needed for this source change.

## Lookup behavior and compatibility

- The adapter parameterizes one exact MRN query against `penjaga_patient_lookup`, selecting only `patient_name`, `ward_code` and `bed_number`. It never queries `patients`, `admissions` or clinical/contact/identity columns. Ward display labels come from the matching active HSAAS catalogue entry. Floor remains a permitted view column but is not copied into registration data.
- MRNs are 1-25 ASCII letters/digits/hyphens, beginning with a letter/digit. Leading zeroes are retained. Fresh metadata uses field rule `MRN`; legacy v1/v2 metadata and successful replay encodings are preserved.
- The view's operator-owned rule exposes only already-started stays with no discharge on active beds/Wards: `discharged_at IS NULL`. A discharged patient's MRN returns NO_MATCH until a new valid admission exists. Distinct admissions reuse the patient MRN and expose the current bed/Ward through the view.
- Missing/disabled HSAAS Ward mappings, malformed/ambiguous source results and source failures never fabricate a patient. Failure replies have null patient/proof and retain the existing explicit staff manual-review path. There is no public patient-list endpoint.
- The browser uses existing grant/session/CSRF/rate-limit/no-store protection. MRN/category/context changes clear old results. A successful proof is bound to original scope/context, MRN, Ward, adapter/schema and expiry, for at most five minutes; submission uses that immutable minimal snapshot, not a fresh hospital query under domain locks. Repeat the MRN check after source changes. Staff confirmation remains required and a match does not establish guardian identity/relationship.
- Existing database/wire mode `mock` and `source=SYNTHETIC` are retained for compatibility with immutable SQL checks. In configured database mode, the implementation is actual SQL lookup, not fixed response data. Stored patient provenance is `PATIENT_DATABASE_SYNTHETIC`, adapter version `patient-database-v1`; old records/proofs are not relabelled.
- Explicit `hsaas.patient-lookup=fixture` is reserved for deterministic tests in the `test` environment. Normal native startup cannot select it through the patient credential file. Production hospital integration is still out of scope.

## Operator business checks

Using a fresh staff QR/Copy link and a separate visitor browser profile, select Penjaga:

| MRN | Expected result with the supplied seed |
|---|---|
| 100001 | Aiman Hakimi bin Rahman, WARD_3A, 3A-01; current second stay |
| 100005 | Tan Wei Jun, WARD_3B, 3B-01; current first stay |
| 100009 | Daniel Wong Kai Ming, WARD_4A, 4A-01; current first stay |
| 100013 | NO_MATCH; patient has only a discharged stay |
| 001040 | NO_MATCH; leading-zero MRN is preserved, patient is discharged |
| 999999 | NO_MATCH; no such seeded MRN |

The imported dataset is expected to contain 40 patients, 3 Wards, 12 beds, 44 admissions and 12 current view rows. User edits may change these expectations. Confirm real form submission, changing MRN/context, proof expiry, manual fallback and staff approval/issue yourself. Browser/business, SQL test suites, fault/concurrency and restore acceptance are NOT_RUN unless separately recorded with actual results.

## Delivery status

### 2026-12-08 observed runtime after operator preparation

The operator completed reader provisioning and all three active HSAAS Wards. Initial credentials failed authentication (sanitized MySQL 1045); the operator then updated patient-reader.native.env themselves. No password was printed/copied into source. Subsequent patient-check passed. Original app/worker configuration and signing keys were not edited/copied by the assistant.

Implementation e1b912d is now running from this worktree after verified complete native app backup 2026-12-08T15-25-15-908Z-9131dd and owned stop/port/lock release. Launcher 31604, backend 15768, frontend 1920 and managed worker 4780 were observed. Health/login HTTP200, new served MRN metadata/copy, actual backend worktree/Flyway-disabled flags, one backend reader connection and 12 View rows passed readiness. No patient values or public MRN/registration commands were used as startup checks. App schema remains successful V14; no migration, dataset mutation or manual Blockchain transaction occurred. Exact backup/startup/source evidence: [native runtime](MANUAL_NATIVE.md). Browser/business, SQL test/fault/concurrency/restore acceptance remains NOT_RUN.

### Earlier preparation checkpoint

2026-12-08: branch `codex/patient-dataset-integration` is prepared independently of main. Backend skip-tests package/classpath, frontend build/lint/test-source typing, unchanged worker build, Node syntax, API JSON/reference checks and planning/diff checks passed. SQL test suites, browser/business/fault/concurrency checks and application switch are NOT_RUN. The first read-only `patient-check` did not reach READY; reader provisioning and the three missing active catalogue Wards remain operator prerequisites. The old application/worker have not been stopped. No app migration, dataset write, private app/worker configuration edit/copy, merge or push was performed. Record actual readiness/backup/startup evidence here after the prerequisites succeed.
