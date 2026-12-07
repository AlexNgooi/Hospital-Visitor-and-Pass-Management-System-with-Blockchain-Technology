# Temporary password and personal password setup

Current implementation: `codex/temporary-password-24h`. This supersedes administrator-entered create/edit passwords and the historical email-onboarding flow. Runtime location/readiness belong to MANUAL_NATIVE.md; current checks belong to planning/10_BASELINE_REVIEW.md.

New temporary passwords issued after this update expire 24 hours after issuance. Existing issued passwords retain their stored expiry; complete setup or an explicit reset still invalidates them immediately. No existing credential rows are rewritten.

## Account workflow

- Create account collects full name, canonical username and ADMIN/COUNTER_STAFF role. The server generates a 24-character, 144-bit random temporary password, persists its adaptive hash and sets a 24-hour expiry. Both roles must set a personal password before business access. Existing ready accounts keep their current passwords.
- The no-store creation result displays the temporary password only while that result is mounted. Copy details deliberately writes it to the clipboard; a selectable field provides a manual fallback. Closing clears the result. The directory never contains passwords or hashes, and there is no reveal/retrieval endpoint.
- The account list exposes Edit only. Inside Edit, Password & security offers Reset password. Save or discard pending profile changes first. Reset replaces the modal content with identity confirmation and a masked administrator-password field. Back returns without resetting. Confirm reset reauthenticates the acting ADMIN, checks the account version, rotates the temporary credential, increments version/security epoch and records PASSWORD_RESET without credentials. All previous sessions become unusable. A new temporary password is shown once for verified in-person handover.
- Admins cannot reset their own account through this command. Another ready administrator must reset it. Inactive accounts stay inactive after reset. The last ready admin is protected; pending admins do not count as ready.
- Signing in with an unexpired temporary password opens only password setup. Both the security filter and business capability guard deny pending accounts. Expiry is checked at request time and framework persistence, independently of cleanup. Legacy email-pending records are not adopted as new in-person credentials; reset them deliberately.
- Personal password and confirmation must match, contain at least 12 characters and fit within 72 UTF-8 bytes, retaining the existing password policy. The temporary password itself cannot become the personal password. Input is never trimmed or normalized. Paste/password managers are supported; either eye toggle shows/hides both fields together.
- Saving the personal password atomically clears the pending flag/expiry, replaces the hash, increments version/security epoch and records PASSWORD_CHANGED. Old temporary credentials and all previous sessions are invalidated. Local identity is cleared and the user returns to normal sign-in with their personal password.
- Unknown create/reset outcomes are never replayed automatically. Close and refresh the account list; inspect the username/version and explicitly reset if a replacement handover is needed. Unknown self-setup outcomes return the user to sign-in to resolve which credential is now valid.

## API increment

Source-owned contract: `../api/admin-management.openapi.json`; the foundation mirror/generated declarations are not rewritten.

- `POST /api/admin/users`: `{login,fullName,role}` → `{login,temporaryPassword,expiresAt}`. Credentials are excluded from directory reads.
- `PATCH /api/admin/users/{id}`: `{version,role,active,fullName}` → `{saved:true}`. Password fields are rejected as unknown input.
- `POST /api/admin/users/{id}/password/reset`: `{version,administratorPassword,identityVerified:true}` → the one-time handover response. ADMIN session and CSRF required. Reauthentication uses existing per-account/socket throttling.
- `POST /api/auth/password/setup`: `{password,confirmPassword}` → 204 after committed revocation. Pending authenticated session and CSRF required; already-ready accounts cannot use this endpoint.
- Login and `GET /api/auth/me` additionally return `passwordChangeRequired`. `staffAccessEnabled` remains derived and false until setup completes.

The new reset event uses the existing secret-free USER proof capture policy when the already-configured Sui integration is enabled. No secret/hash/expiry enters the commitment or audit snapshot. Offline recovery keeps integration capture disabled.

## Sole administrator recovery — explicit operator action only

This is a local maintenance path, not a public forgot-password page. The operator must have authorised access to the existing runtime files and a real interactive terminal. The helper refuses a running native launcher and rejects accounts with another ready administrator. It does not change roles, activate inactive accounts, migrate/seed the database or start any integration.

1. From the current source checkout, complete and verify a native backup while the app is running, then use the existing owned stop command. Keep MySQL running and retain the original private files.
2. From this worktree root in a real PowerShell console, run:

```powershell
node Implementation/scripts/recover-native-admin.mjs --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
```

3. Enter the sole administrator's username and the exact `RESET <canonical-username>` confirmation. A new temporary password is displayed once in that console. Do not redirect this console to a log. Reuse the normal --no-migrate startup command and original configured worker from MANUAL_NATIVE; then complete password setup within 24 hours.

The helper reads the existing dedicated native config/keys in place, passes credentials only in a cleaned child environment, and starts Java with non-web mode/Flyway disabled. It can only target the fixed loopback `hsaas_manual_native` schema/account. The SQL reset is audited with a null maintenance actor. The helper was syntax-checked, not executed. The interactive initial-admin bootstrap also generates setup-only credentials; existing synthetic seed accounts remain ready for compatibility.

## User-run acceptance — NOT_RUN

Account create/edit/reset command errors use the shared toast instead of a red inline error panel. An incorrect administrator password marks/labels its field and returns focus there after saving unlocks; the masked value still clears as before. Repeating the same error must show another toast. Dismissing or interacting with a toast must keep the account modal open; UNKNOWN outcomes still offer Close & refresh accounts after feedback expires. Check these keyboard/toast behaviors manually. Password, reset, expiry and backend rules are unchanged.

1. Create synthetic ADMIN and COUNTER_STAFF accounts without email or password fields. Verify temporary handover, close/reopen clearing, copy/manual-copy, expired-secret denial, duplicate username and no password in directory/audit/logs.
2. Log in with each temporary credential. Verify setup cannot be skipped via direct UI navigation or direct staff/admin API calls. Check password rules, confirmation mismatch, temporary-password reuse rejection, show/hide synchronization, paste and keyboard focus.
3. Save a personal password. Verify return to sign-in, personal-password login and correct role access. Confirm the temporary password, old sessions and competing setup tabs fail. Repeat login after expiry and after concurrent reset.
4. Edit a different synthetic account. Confirm Reset exists inside Edit, dirty changes must be handled first, Back/Cancel do not reset, invalid administrator password is rejected/throttled, and Confirm returns a new one-time handover. Verify old passwords/sessions fail and personal setup is forced again.
5. Check inactive accounts remain blocked, stale versions cannot reset newer credentials, admins cannot self-reset, and the last ready admin remains protected. Verify another admin can reset an admin account. Sole-admin recovery requires a separately prepared operator exercise; do not run it as an automated acceptance step.
6. Simulate timeout/503/malformed responses and loss of session during create/reset/setup. Confirm no write auto-replay, no stale secret/result after account/session changes and no business access while outcome is unresolved.

No SQL tests, browser/business acceptance, live account mutation or recovery execution was performed by the implementation agent.
