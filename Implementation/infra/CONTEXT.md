# Native infrastructure contract

2026-12-08: patient-dummy.setup.sql and patient-data.seed.sql are explicit operator artifacts for a separate synthetic schema, already imported by the user; startup never invokes them. Patient reader grants/example env support view-only lookup. Actual new reader credential/setup files live outside Git under the operator-selected local HSAAS directory; existing app/worker secrets are not edited/copied. No private credential belongs in this directory. Rollout: [patient runbook](../docs/runbooks/MANUAL_PATIENT_DATABASE.md).
2026-12-07: native JSON has optional blockchainWorkerConfig (default null). An explicit absolute private worker env-file selection enables paired capture/managed worker startup and supplies only public coordinates to the backend; worker credentials stay in its own child environment. Current startup is MANUAL_NATIVE's automatic Blockchain section. Existing private files are not edited/read/copied during implementation; no runtime integration action occurs in checks.

2026-12-07: main no longer ships a WhatsApp example/config loader or accepts its credentials. Private operator files are retained outside source and are not read or copied by the removal. The complete messaging setup is saved in the archive branch; native DB and public Sui templates remain.

Input: current local-only runtime decision and MANUAL_NATIVE.md.
Responsibility: explicit loopback connection template for the separately provisioned hsaas_manual_native schema/account.
Output: .env.native.example.json and README. Private .env.native.json is ignored; SQL tests use their own account/schemas.
Verification: static configuration, syntax and build checks. Database connection/startup/migrations are user-run.
Boundary: no access to old hsaas_db, automatic adoption of old data or database-service control. Stop retains data and keys.

The 2026-11-30 Blockchain increment adds blockchain.example.json with public deployment coordinates only. Native capture requires explicit --blockchain-config. Worker configuration/key are separate; no private runtime or user wallet was read/copied during implementation.

2026-12-01: blockchain-worker-grants.example.sql is a reviewable, unexecuted operator template for the exact native schema, granting only the worker outbox/evidence permissions after an independently provisioned account and V13. It creates no schema/account and contains no password. Coordinated deployment instructions live in MANUAL_INTEGRATIONS_DEPLOYMENT.md.

After explicit deployment delegation, blockchain.testnet.json records the public deployment selected for capture; no signer/credential belongs in it. blockchain-worker.native.example.env contains the public native deployment coordinates and a blank password, with worker disabled. Private .env contents are still user-owned. Published.toml in the Move package is generated public CLI metadata; its short chain ID is not the application's full base58 genesis binding.
