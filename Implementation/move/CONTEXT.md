# Move boundary

Input: one project Testnet publisher and deployment-scoped commitment protocol from planning/SUI_TESTNET.md.
Responsibility: append-only eventId receipts restricted to the publishing address; identical repeats are no-ops, conflicting commitments abort.
Output: hsaas_audit package source and generated Move.lock. No personal/registration values, private nonce, local IDs or secrets are Move arguments.
Checks: pinned Testnet CLI 1.85.1, empty isolated compiler keystore, offline build flags from MANUAL_BLOCKCHAIN.md. Never run an unconfigured CLI that offers wallet generation. Build output is ignored; lockfile is versioned.
Boundary: compilation is separate from publishing, funding, signing and sending transactions. Those live operations require a separate explicit user action. No fullnode, validator, Mainnet or container.
