# Native application scripts contract

Input: reviewed application, current planning, and ignored infra/.env.native.json.
Responsibility: user-run startup/backup/stop on a separately provisioned loopback schema/account hsaas_manual_native. child-environment.mjs owns the OS/runtime allowlist and rejects inherited Spring/JVM injection before resources exist.
Output: ignored tmp/manual-demo-native/ logs, launch lock, control identity, persisted keys and complete private backup bundles.
Lifecycle: explicit start --initialize requires an empty dedicated schema; normal start/resume never seeds. Stop terminates owned application children, retaining database, keys and backups. Restore targets only an empty dedicated schema and a complete native bundle, then revokes old browser/QR/unfinished-scan authority.
Boundary: never creates/drops application schemas, controls MySQL, adopts old environments, or reads application secrets into output. Missing historical keys fail closed. No business/browser acceptance is run by the assistant.
Checks: node syntax, skip-tests package, seed compilation and frontend build/lint only. User-run check verifies Java/artifacts/dedicated native connection/ports without starting applications or mutating data. See docs/runbooks/MANUAL_NATIVE.md.

2026-11-16 user-authorized startup: --runtime-root explicitly selects an existing Implementation runtime directory while application artifacts stay in the source worktree. Private config/keys/control remain in place and are never copied between checkouts. --no-migrate disables Flyway for existing-schema startup and is rejected with initialize/restore. Stop retains the private control ownership guard.

2026-11-16 explicit inventory-renaming authorization: rename-native-pass-codes.mjs is a separate opt-in maintenance utility, never called by startup. It only connects to the fixed loopback hsaas_manual_native database/account and the demo launcher environment test, accepts synthetic/simulated inventory, and fails on unexpected provenance. Default mode only saves a private original-hex/new-code/version plan in the existing runtime; --apply requires that exact saved plan. It serializes card writes, validates every snapshot and temporary-code collision, renames in two phases, increments changed card versions and appends CARD_RENAMED with a null maintenance actor in one transaction. CHECK failures stop batch execution and disconnect rolls back; uncertain outcomes are inspected, not automatically retried. SQL uses stdin, credentials remain child-environment-only, diagnostics expose at most numeric error/line. No schemas, persistent tables, assignments or private keys are changed. This is the user's requested data maintenance, not authorization to run SQL tests or other business flows.

2026-11-17 authorized V11 switch exposed a native backup bug: mysqldump 8.0 rejects mysql's connect-timeout option. sqlArgs now omits it only for dumps. The dedicated pre-migration backup completed through the same guarded native dump/key-bundle workflow; after the explicitly authorized restart, the new launcher's backup command completed successfully. Incomplete bundles without complete.json remain unusable and were not deleted. Node syntax and diff checks PASS; no test/business workflows executed.

## 2026-11-30 explicit Blockchain capture configuration

manual-demo accepts --blockchain-config through blockchain-configuration.mjs, allowing only public mode/genesis/package/registry coordinates from an explicitly chosen JSON. Defaults remain disabled; inherited application settings remain rejected. No wallet read, worker process, provider call, WhatsApp option or runtime configuration copying is added. Node syntax only; launcher not executed.

## 2026-11-30 explicit WhatsApp configuration

whatsapp-configuration.mjs reads only the absolute path supplied by --whatsapp-config on start/resume. Blank public example contains no identifiers/secrets; private files stay ignored. Only backend child environment receives provider settings; inherited-env rejection stays intact. No option means disabled. Initialize/restore cannot enable sending; restored nonfinal snapshot jobs become UNKNOWN. No-migrate enablement requires installed V14. No database/runtime access was performed here; Sui options unchanged.
