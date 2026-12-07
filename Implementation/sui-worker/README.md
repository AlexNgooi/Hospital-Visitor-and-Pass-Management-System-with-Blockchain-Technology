# HSAAS native Testnet worker

Native app startup can now manage this worker automatically using an explicit private env-file path (`--blockchain-worker-config` or native JSON `blockchainWorkerConfig`). See [current startup](../docs/runbooks/MANUAL_NATIVE.md#2026-12-07-automatic-blockchain-worker-source). Managed --watch starts/stops with the application and recovers worker exits without blocking business operations; do not also start a standalone worker for the same wallet. The instructions below retain standalone/operator recovery use.

Build with Node 24+ / pnpm 11.19.0: `pnpm install --frozen-lockfile`, then `pnpm run check` and `pnpm run build`.
Dependencies are pinned to `@mysten/sui` 3.0.1 and mysql2 3.24.6 in the lockfile; the official gRPC client is used, with no legacy JSON-RPC adapter.

Default is disabled. Building does not start a worker. Operator configuration, dedicated wallet, V13 rollout, least-privilege database grants, exact command invocation, recovery and user acceptance are in [MANUAL_BLOCKCHAIN](../docs/runbooks/MANUAL_BLOCKCHAIN.md).

For the coordinated V12 → V14 native release, follow [deployment handoff](../docs/runbooks/MANUAL_INTEGRATIONS_DEPLOYMENT.md). `wallet:provision` is a separate **user-run offline action**: `node dist/provision.js <new absolute directory outside all Git checkouts>`. It creates a new project identity, worker key and explicit Testnet CLI bundle without importing an existing wallet or printing secrets. Prepare private Windows parent-directory ACLs first; a partial failure is retained for local operator inspection. Build/typecheck never invoke provisioning.

The checked-in `.env.example` is documentation only; this process never auto-loads a repository `.env`. Backend and worker secrets stay separate. `start --once` claims at most one event; `start --watch` runs until Ctrl+C. `--replay-signed=EVENT_UUID` is an explicit single-event recovery command and never rebuilds or signs a replacement transaction.
