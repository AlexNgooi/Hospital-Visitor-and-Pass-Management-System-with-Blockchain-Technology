# Native Sui worker

Input: V13 queue/evidence view and explicitly supplied private operator configuration; implementation contract is planning/SUI_TESTNET.md.
Responsibility: one short MySQL lease, lock-free remote Testnet binding/receipt/digest reads, durable signed bytes before submission, fenced state updates and deliberate identical-transaction replay after reconciliation.
Output: persisted status/error/checkpoint/verification only. No raw SDK/database error, secret, canonical snapshot or signing payload is logged. No visitor/account table SELECT grant is needed.
Checks: pnpm install --frozen-lockfile; pnpm run check; pnpm run build. These do not run the worker. Runtime/database/wallet/live acceptance is operator-run / NOT_RUN.
Boundary: default disabled; no automatic .env/key discovery, no containers/nodes/Mainnet, no personal Slush key, no WhatsApp. Project keys are created only by an explicit local wallet:create command and must be outside the checkout.

2026-12-01: wallet:provision adds an alternative explicit offline user command to create one NEW directory outside Git repositories/worktrees, with a freshly generated worker key and same-identity Testnet CLI keystore/client.yaml. No existing key is read/imported, no network/transaction occurs, and only the public address/completion status is printed. Parent Windows ACLs and private backup are operator responsibilities. Provisioning is NOT_RUN during implementation.

2026-12-06 explicit deployment continuation: after user-managed credentials were ready, sanitized preflight verified dedicated DB authentication, exact narrow grants, safe evidence view, public Testnet registry/publisher/schema/signer and sufficient gas. One --watch worker was started using the user's explicit private file and process-only HSAAS_SUI_WORKER_ENABLED=true override; no private file edits. The two already pending records were normally submitted/reconciled to CONFIRMED / VERIFIED, with independent public success reads. No synthetic business/test events were created. Runtime setup does not imply full manual acceptance; see MANUAL_INTEGRATIONS_DEPLOYMENT.md.
