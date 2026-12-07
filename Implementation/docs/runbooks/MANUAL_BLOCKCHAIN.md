# Blockchain: native Sui Testnet

2026-12-07 source update: native start/resume now pairs capture with a managed worker via an explicit `--blockchain-worker-config` file, or the optional `blockchainWorkerConfig` property in native JSON. The same worker file supplies public capture coordinates and worker-only credentials. Capture-only native launch is rejected; default remains disabled. The launcher restarts a crashed worker without stopping business operations and stops its owned worker with the app. Audit proof details automatically refresh visible status with GET, without automatic Verify/Retry. See [current native startup](MANUAL_NATIVE.md#2026-12-07-automatic-blockchain-worker-source). Earlier separate-worker descriptions below describe historical source/manual standalone operation; no runtime switch or live transaction was executed for this update.

Current coordinated operator steps (V13/V14 switch, offline project CLI bundle, exact Testnet publish command): [deployment handoff](MANUAL_INTEGRATIONS_DEPLOYMENT.md). That preparation does not itself execute provisioning, migration, publication or a worker.

Source delivery: 2026-11-30, branch `codex/blockchain-testnet`, based on verified account-password commit `b336dfa789f33251a7251403c1bf5f745b78a7fe`. Worktree: `C:/Users/alexy/Documents/FYP Dev-blockchain`. Default capture and worker remain disabled. No application/database startup, migration, project signing wallet, publication or project transaction has been performed. The existing administrator-set password and single Active/Inactive account flow is inherited unchanged.

## Delivered behavior

- Finite action/target allowlist: USER `ADMIN_CHANGED`, `PASSWORD_CHANGED`, `ADMIN_BOOTSTRAPPED`; SETTING/CATEGORY/DESTINATION `ADMIN_CHANGED`; CARD `CARD_REGISTERED`, `CARD_RENAMED`, `ISSUED`, `RETURNED`, `OVERDUE`, `MARKED_LOST`, `DISABLED`, `RESTORED` when written through LocalAuditPort. Native SQL maintenance that bypasses this port remains local; old rows are never scanned or backfilled.
- One audit eventId is shared with its lifecycle event and the queue primary key. A system audit view and a pass transaction view do not submit twice. Multi-pass batches have one event per actual pass transition.
- V13 adds private random actor mappings, durable evidence/outbox and a safe worker evidence view. Domain write, local audit and capture join one transaction; disabled capture inserts neither mappings nor queue rows. No external call occurs in that transaction. A capture/DDL error rolls back the business command instead of silently losing evidence.
- Snapshot fields are explicit: finite audit metadata, role/active/version, reference configuration, rule values, card metadata, and pass/assignment/registration IDs with issue/due/return/closure times, rule key/version, independent issue/return staff and provenance. Passwords, password hashes, staff names/login, registration form, IC, MRN, patient data, phone and contact fields are never selected. Private nonce and local IDs stay in the database.
- Canonical format is a UTF-8 JSON array of strings: schema, network, full genesis digest, package, registry, eventId, random actor token, action, local target, local actor or `-`, normalized safe-snapshot JSON, UTC event time, then sorted key/value pairs. Null is `-`; timestamps are UTC fields with six fractional digits. Hash is SHA-256 of `HSAAS_COMMITMENT_V1` + NUL byte + exact canonical UTF-8 bytes + private 32-byte nonce. The chain receives only 16-byte eventId, 32-byte hash, 16-byte actor token and schema 1 under that registry.
- A 45-second lease is claimed with `SKIP LOCKED`; all later writes require the same lease token and an unexpired database deadline. Signing/submission/queries occur outside locks. The signed bytes, signature and digest are persisted before execution. Lease loss prevents a new submission. A process paused after its final fence could still send the same durable signed transaction; another worker reconciles that exact digest/eventId, while Move rejects conflicting event contents.
- Before signing or verifying, the worker checks live Testnet genesis, exact registry object type/package/schema/publisher, local snapshot hash and audit evidence. Pass issue fields and actual-return fields are compared through a narrow evidence view; a legitimate later return does not invalidate an earlier issue snapshot. Historical role/reference state is the frozen capture, not the current mutable catalogue. Move stores one receipt per eventId, accepts identical repeats as no-ops and rejects conflicting data.
- Submission and verification have separate states. RPC failure does not mean absence. UNKNOWN retains its signed transaction and is reconciled by digest and registry receipt; it is never cleared by ordinary Retry. A definitive chain failure permits a new signed attempt for the same eventId. UI actions revalidate ADMIN/session/CSRF and never perform network I/O themselves.
- System audit event details show actual persisted proof/verification/error/checkpoint/deployment values and manual Refresh / Verify / eligible Retry controls. Issue and actual-return details retain separate staff. LOST is a closure, never an actual return. The existing audit feed's `auditStatus=LOCAL_ONLY` describes the local feed; integration capabilities separately report `TESTNET_CONFIGURED`, which is not a readiness or success claim.

## Review and migration prerequisites

The highest inherited migration is V12; Blockchain owns V13 and reserves V14 for the separately developed WhatsApp module. Never change V1–V12 or treat this branch as permission to merge/push. V13 has not been executed. Review it and arrange an explicit dedicated-database backup before deliberately switching the running application. Spring Flyway normally applies new migrations on startup; use `--no-migrate` only after V13 has already been applied and verified by the operator. V13 also requires the migration account's `CREATE VIEW` privilege in that dedicated schema.

The application remains a native Java/Node/MySQL setup. Do not point it at `hsaas_db`, create a fullnode/validator, use containers or fund Mainnet. Sui Testnet can reset; proof receipts are not a permanent database and do not establish actual physical handover.

## Tools and compilation

Pinned SDK: `@mysten/sui` **3.0.1**, mysql2 **3.24.6**, Node 24+, pnpm **11.19.0**. Worker `pnpm-lock.yaml` pins all transitive dependencies. The SDK's current gRPC types were checked from the installed official package and [official client documentation](https://sdk.mystenlabs.com/sui/clients/grpc), [execution semantics](https://sdk.mystenlabs.com/sui/clients/executing) and [dynamic fields](https://docs.sui.io/develop/objects/dynamic-fields). Resolved execution can contain `FailedTransaction`; the worker does not equate an HTTP success with an executed commitment.

Move compiled with official [Testnet release 1.85.1](https://github.com/MystenLabs/sui/releases/tag/testnet-v1.85.1), CLI `sui 1.85.1-25e8dad32548`. Windows archive SHA-256: `63af7b4637fa28cadd4e548f704c3082b653714eeeb6ab581f720aef028f3b62`. It was downloaded only to ignored `tmp/sui-toolchain`, without a global install. `Move.lock` pins the framework revision `cbf2866c044d68c65e9f21cf8c1099797c5b27ac`.

For compilation, use an explicit isolated CLI directory containing `empty.keystore` with exactly `[]` and this `client.yaml`, replacing the absolute path with your chosen compiler directory:

```yaml
keystore:
  File: C:/PRIVATE_COMPILER_DIRECTORY/empty.keystore
envs:
  - alias: testnet
    rpc: https://fullnode.testnet.sui.io:443
active_env: testnet
active_address: null
```

```powershell
# These are compiler-only coordinates. Never answer a wallet-generation prompt for a build.
$env:SUI_CONFIG_DIR = 'C:/PRIVATE_COMPILER_DIRECTORY'
$env:MOVE_HOME = 'C:/PRIVATE_MOVE_CACHE'
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-blockchain/Implementation/move/hsaas_audit'
sui move build --dump-bytecode-as-base64 --no-tree-shaking --build-env testnet --warnings-are-errors

Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-blockchain/Implementation/sui-worker'
pnpm.cmd install --frozen-lockfile
pnpm.cmd run check
pnpm.cmd run build
```

The first compiler invocation unexpectedly generated an unfunded disposable CLI wallet in ignored `tmp/sui-toolchain/config` and wrote its recovery phrase into `tmp/sui-toolchain/move-build.txt`. No signing/publication/transaction used it. Automatic approval rejected cleanup with `blocked by policy`, without a more specific reason. The operator must manually remove that temporary config directory and log; they are not a project wallet or deliverable. The final warning-free build used a different explicitly empty keystore in `tmp/sui-compiler-empty`. No existing user wallet/config was read or copied.

## Dedicated project signer and deployment: separate operator work

The user's Google/Slush personal wallet and its faucet balance do not configure the backend signer. Never paste a private key or mnemonic into chat, a repository or browser code. Choose a private directory outside all checkouts and restrict its Windows Security ACL to the operator. After reviewing the source, an operator may deliberately create a dedicated key locally:

```powershell
# Parent directory must already exist and be private. The command refuses to overwrite a key.
node dist/wallet.js 'C:/Users/YOUR_USER/AppData/Local/HSAAS/blockchain/project-testnet.key'
```

Only the public project address is printed. The key file contains a bech32 `suiprivkey1...` value for an Ed25519 signer. File mode 0600 is also requested; enforce Windows ACL permissions yourself. Back up this file privately and independently of the native application's runtime keys; the native backup utility does not copy it.

Publication is a separate explicit live action, not part of build or startup. Use a project-specific Sui CLI configuration/keystore and import the dedicated key locally following the [official keytool/client instructions](https://docs.sui.io/references/cli/cheatsheet); do not use the temporary compiler keystore or a personal Slush secret. Fund the public project address using the [official Testnet faucet](https://faucet.sui.io/), confirm the active environment is Testnet and the active address is that project signer, then explicitly publish this package using the pinned CLI's `sui client publish --help` guidance. No publish command has been executed by the agent.

Record the resulting package ID and shared `audit::Registry` object ID. The registry's publisher is immutable and only that address can commit. Store the upgrade capability separately; upgrades/replacements require a deliberate new release review. Do not silently repoint old events at another package or registry after reset or redeployment.

An operator can inspect public deployment data without loading a signer or opening MySQL:

```powershell
$env:SUI_REGISTRY_ID = '0xREPLACE_WITH_64_LOWERCASE_HEX_DIGITS'
node dist/inspect.js
```

Copy the full base58 `chainIdentifier` from this SDK inspection to both capture and worker configuration. gRPC returns the full genesis digest; the legacy CLI eight-hex chain identifier is intentionally rejected. The inspection command is a live read and has not been executed during implementation.

## Explicit local configuration and launch

Backend capture needs only public coordinates. For the existing native launcher, copy `Implementation/infra/blockchain.example.json` to an operator-selected private JSON file and fill its four fields. `mode=testnet` requires exact chain/package/registry values. The explicit new flag is:

```powershell
# User-run application switch only, after backup/V13 review. Add the existing --runtime-root when appropriate.
node Implementation/scripts/manual-demo.mjs start --blockchain-config 'C:/PRIVATE_DIRECTORY/blockchain-capture.json'
```

Omitting that flag keeps capture disabled. Inherited Spring/JVM/application environment injection stays rejected; only these validated public coordinates reach the Java child. The launcher neither starts the worker nor reads a wallet. For a separately managed Java launch, supply `BLOCKCHAIN_MODE=testnet`, `SUI_CHAIN_IDENTIFIER`, `SUI_PACKAGE_ID`, `SUI_REGISTRY_ID` through its explicit process environment; no signer credentials belong in the backend.

Worker configuration is independent: copy the example values from `Implementation/sui-worker/.env.example` to a private `.env` outside Git and set `SUI_WORKER_DB_NAME=hsaas_manual_native` for this native demonstration. Set dedicated worker credentials and the explicit signer file. Both `BLOCKCHAIN_MODE=testnet` and `HSAAS_SUI_WORKER_ENABLED=true` are required before it reads a key or connects anywhere. The worker accepts only loopback MySQL and refuses `hsaas_db`. It auto-loads no repository `.env`.

Have the database owner provision a dedicated worker login with only `SELECT` on `blockchain_outbox` and `blockchain_worker_evidence`, and `UPDATE` on these outbox columns: `status,attempts,next_attempt_at,lease_token,lease_until,submitted_digest,confirmed_digest,signed_bytes,signed_signature,submission_failed,checkpoint,last_error,verification_status,verify_requested,checked_at`. It needs no INSERT/DELETE/DDL or SELECT on users, registration forms, identities or password columns. The definer of the evidence view needs SELECT on its underlying dedicated-schema tables. No GRANT or account/database operation was executed during implementation.

```powershell
# Operator-run only: one event, no background service or container.
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-blockchain/Implementation/sui-worker'
node --env-file='C:/PRIVATE_DIRECTORY/blockchain-worker.env' dist/main.js --once
# Continuous polling; Ctrl+C stops the worker, leaving any durable work for reconciliation.
node --env-file='C:/PRIVATE_DIRECTORY/blockchain-worker.env' dist/main.js --watch
```

Start one worker per signing wallet to avoid gas-coin contention. Multiple queue workers are fenced, but this is not a promise that unrelated wallet users cannot contend for gas. Stop the worker separately from the application. Leaving capture on while it is stopped accumulates durable PENDING rows. To stop all integration activity, disable capture on the next deliberate app launch and stop the worker; existing rows remain readable. Do not change deployment bindings of old rows.

## Reconciliation and user-run acceptance

`UNKNOWN` and crash-left `SUBMITTING` are automatically read/reconciled on subsequent worker passes. If the exact registry receipt matches, the worker stores its actual successful digest/checkpoint. Definitive transaction failure is preserved separately and enables Retry. Ordinary network failures back off 5–300 seconds; unsigned automatic submissions stop after 20 attempts. Explicit Retry resets that attempt window. Verification requests do not sign or submit.

If both the live registry lookup and the saved digest lookup show absence, the worker keeps UNKNOWN. After operator review, an explicit single-event command may re-broadcast only its saved signed transaction:

```powershell
node --env-file='C:/PRIVATE_DIRECTORY/blockchain-worker.env' dist/main.js --replay-signed=REPLACE_WITH_EVENT_UUID
```

It first recomputes evidence/binding, checks receipt and digest again, verifies the saved signature/sender and exact call/arguments/gas, then sends identical bytes with the identical digest. It never constructs a fresh transaction for UNKNOWN. A successful recorded transaction with a temporarily unindexed receipt continues reconciliation. A definitive failure can later be retried through the UI; mismatch cannot be cleared by Retry. Missing Testnet data after a reset is reported, not silently migrated or backfilled.

All database/application/browser/business/concurrency/rollback/crash/live checks below remain **NOT_RUN**:

1. With default disabled, create/update an account, add a pass and issue/return it; confirm local records and zero new queue/identity rows. Historical/pre-enable rows display Local record only.
2. After explicit V13/deployment/worker enablement, exercise each allowlisted owner path. Confirm one queue row per selected event, no queue for reports/reveals/scans/registration submissions, and no password or hash in canonical snapshots. Confirm a failed business command leaves no audit/outbox/identity row.
3. Issue as staff A and actually return as staff B, including a partial multi-pass return and nullable deadline. Verify the frozen issue evidence still matches after return, actual-return staff B is distinct, and LOST never shows actual return. System audit and pass view resolve to the same eventId/digest.
4. Stop before signing, after durable signing and after remote submission; resume and inspect lease expiry/fencing/digest reconciliation. Exercise duplicate eventId/same bytes and conflicting commitment, stale worker, network timeout/429 and low faucet balance. Confirm UNKNOWN cannot get a fresh signature via ordinary Retry.
5. Deliberately corrupt only an isolated test copy's canonical/nonce/hash/source audit or receipt/binding and check mismatch distinctions. Check unavailable RPC, missing local capture, absent/reset chain data, not-yet-indexed receipt and definitive failed transaction separately. Do not alter the original database for this exercise.
6. ADMIN can inspect/verify/retry eligible records; staff/public/stale sessions cannot. Verify CSRF rejection, loading/stale errors, narrow viewport wrapping, long IDs, keyboard focus and manual Refresh behavior.
7. Back up database canonical evidence, nonces and actor mappings together, plus the dedicated signer separately. Restore only via an explicitly reviewed dedicated target and reconcile retained eventIds against their original deployment. Testnet receipts alone cannot restore local records.

Actual implementation checks: backend package with test execution skipped; frontend build/lint (existing Vite chunk advisory); worker typecheck/build; native JS syntax; warning-free Move build with empty isolated keystore; API/config JSON parsing, planning links and diff review. No mock/live test results are claimed.

## Combined source review

The combined Blockchain/WhatsApp source requires both successful V13 and V14 before no-migrate startup, including disabled mode. The reviewed launcher accepts both explicit configuration options together, and refuses either option on initialize/restore or check/control commands. Integration and capability projections support both modules without replacing the other's settings. The reviewed settings page displays configured capabilities, never a hardcoded disabled or delivered claim. This review does not execute migrations, publish Move, provision a signer or switch the running release.
