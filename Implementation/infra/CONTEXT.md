# Native infrastructure contract

2026-12-06: whatsapp-trial-demo.example.json is an empty, public-only template for unchanged Twilio preset testing; it contains no credentials, recipient or preselected provider ContentSid. The user fills a separate repository-external private file. Worker defaults false and public callbacks are optional for this template-only trial. No actual HSAAS message content is substituted into a provider example.

Input: current local-only runtime decision and MANUAL_NATIVE.md.
Responsibility: explicit loopback connection template for the separately provisioned hsaas_manual_native schema/account.
Output: .env.native.example.json and README. Private .env.native.json is ignored; SQL tests use their own account/schemas.
Verification: static configuration, syntax and build checks. Database connection/startup/migrations are user-run.
Boundary: no access to old hsaas_db, automatic adoption of old data or database-service control. Stop retains data and keys.

The 2026-11-30 Blockchain increment adds blockchain.example.json with public deployment coordinates only. Native capture requires explicit --blockchain-config. Worker configuration/key are separate; no private runtime or user wallet was read/copied during implementation.

2026-12-01: blockchain-worker-grants.example.sql is a reviewable, unexecuted operator template for the exact native schema, granting only the worker outbox/evidence permissions after an independently provisioned account and V13. It creates no schema/account and contains no password. Coordinated deployment instructions live in MANUAL_INTEGRATIONS_DEPLOYMENT.md.

After explicit deployment delegation, blockchain.testnet.json records the public deployment selected for capture; no signer/credential belongs in it. blockchain-worker.native.example.env contains the public native deployment coordinates and a blank password, with worker disabled. Private .env contents are still user-owned. Published.toml in the Move package is generated public CLI metadata; its short chain ID is not the application's full base58 genesis binding.
