# WhatsApp pass details — user-run enablement and acceptance

## 2026-12-06 free Tryout preset demonstration (current user scope)

The user cannot use their Meta developer account and explicitly chose to keep the free Twilio account, leave message wording unchanged and demonstrate receipt on their own phone from the locally running system. They confirmed **review and physical pass handover**, rather than registration submission, as the sending trigger. This section supersedes the older prohibition on using provider examples only for this clearly labelled connectivity demonstration; real HSAAS pass-details delivery remains unavailable on the new Tryout.

Source: branch `codex/whatsapp-trial-demo`, worktree `C:/Users/alexy/.codex/worktrees/whatsapp-trial-demo/FYP Dev`, based on `e368679` (published main `972449e` plus the isolated sticky-header follow-up). Existing Overview/sticky-header changes are retained. V13/V14 are already installed in the dedicated runtime; no migration, reseed, restore, Meta signup, paid upgrade or phone purchase is needed for this increment.

### User-owned private setup

An empty copy of [whatsapp-trial-demo.example.json](../../infra/whatsapp-trial-demo.example.json) was prepared at `C:/Users/alexy/AppData/Local/HSAAS/whatsapp-trial-demo/whatsapp.private.json`. Existing private files are never overwritten. The user fills these values locally; never paste the file, token or Console authorization header into chat/screenshots:

| Field | What to enter |
|---|---|
| accountType / deliveryMode | Keep `tryout-demo` / `template`. Plain `tryout` remains restricted. |
| accountSid / authToken | The real trial project's Account SID and Auth Token, not Twilio's non-delivering test credentials. |
| from | Exact `whatsapp:+…` sender from this recipient's current Tryout API example. |
| contentSid | Exact `HX…` preset Content SID from the same example. The application sends no Body or ContentVariables. |
| trialRecipient | Your own verified, joined WhatsApp test phone, `+<country code><number>` without spaces; this exact value must be entered on the visitor form. It never substitutes a different form phone. |
| callbackBaseUrl | Leave empty for this first local-only demonstration. No tunnel is started or required for sending a template. |
| returnLocation | May stay empty: the unchanged preset has no HSAAS variables. |
| workerEnabled | Keep false during preparation. Set true locally when ready for the user-run issue/send flow. |

Twilio's new trial supports verified recipients and only its supplied ContentSid templates; account expiry, remaining free units, sender restrictions and actual delivery still depend on the account. See [Tryout API parameters](https://www.twilio.com/docs/usage/trials/try-out-whatsapp). No claim that compilation, account configuration or HTTP acceptance proves receipt. Code cannot resolve a provider account block such as error 131031.

### Local switch and user-run flow — live delivery NOT_RUN

After the private file is filled, validate it without printing values, prepare frontend/backend artifacts, back up the exact existing native runtime, then stop only its owned application and start this worktree. Retain the original runtime-root, `--no-migrate` and public Sui capture config; leave the independent Sui worker running. The user must explicitly select the file and enable its local worker; no credentials are read during source implementation.

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/.codex/worktrees/whatsapp-trial-demo/FYP Dev'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-config 'C:/Users/alexy/.codex/worktrees/whatsapp-trial-demo/FYP Dev/Implementation/infra/blockchain.testnet.json' --whatsapp-config 'C:/Users/alexy/AppData/Local/HSAAS/whatsapp-trial-demo/whatsapp.private.json'
```

Do not start a second instance while the current Overview application is running. Above is the reviewed command shape, not evidence of a switch. The current application remains in the Overview worktree until the private configuration is ready and a switch is actually recorded in planning/10.

1. Verify/join the phone shown by Twilio's Tryout page and ensure the chosen unchanged preset can be sent by that account. The user may perform the Console check; the assistant sends no standalone test message.
2. In the running HSAAS, use the staff QR's registration link to open a **fresh** visitor registration in a visitor/private browser window on the same computer. The loopback URL does not need to be opened on the phone; the phone is only receiving WhatsApp. Use synthetic identity/visitor fields and your own test phone exactly as configured, then explicitly tick the optional Twilio test-message consent. Submit the form. Registration submission alone sends nothing.
3. Sign in as active counter staff, review/approve that registration, select one available physical pass and confirm its actual handover. This creates one durable trial notification in the same issue transaction. No pass, rejection, command replay, return and old registrations create no message. Each additional issued pass creates its own preset message.
4. With the worker enabled, the task is processed on the normal scheduler. The phone receives the Twilio preset wording unchanged; do not present it as a pass-details receipt. WhatsApp notifications shows **Twilio preset test mode**, per-item **Twilio preset test message · no pass details**, and QUEUED/SUBMITTING/ACCEPTED/etc.
5. With no public callback, click **Refresh status** to load local task state, then **Check provider status** for a known SID to obtain current Twilio evidence without creating another message. Actual phone receipt plus provider DELIVERED is the desired user-run result. ACCEPTED/SENT alone is insufficient. UNKNOWN/FAILED never automatically resends; inspect the existing task/Console log rather than issuing another pass to retry.
6. Wrong configured phone fails locally with TRIAL_RECIPIENT_MISMATCH and does not submit. Consent revocation, closed/lost pass, mode/policy/template/recipient changes and authorization fences remain. Ordinary disabled/restricted modes still create no fresh grants/jobs.

### Source/data boundaries

The existing V14 per-assignment notification slot and unique `(assignment_id,kind)` key remain unchanged, including its historical technical kind name COMBINED_PASS_DETAILS. Actual content is distinguished by `template_version=twilio-trial-preset-v1`, API `messageType=TRIAL_DEMO` and the separate `whatsapp-trial-demo-v1` consent. Trial payload fields are all empty; only To, From, ContentSid and optional StatusCallback go to Twilio. No HSAAS name/reference/pass/destination or custom variables are sent. Exact policy matching at enqueue/dispatch and a recipient-bound dispatch fingerprint prevent carrying consent/jobs across modes or changing destination. No historical jobs, consent, canonical bytes or applied migration is rewritten. No new schema is required.

Build/static results are maintained in planning/10. SQL/test suites, browser/business, provider send/delivery and callback acceptance remain NOT_RUN until actually performed; user-owned phone receipt is not inferred from a prepared integration.

Current coordinated deployment preparation and callback-only gateway: [deployment handoff](MANUAL_INTEGRATIONS_DEPLOYMENT.md). On 2026-12-01 the user confirmed only the new Tryout is available; keep TRYOUT_RESTRICTED and defer credential entry/live sending. Activity logs alone do not establish custom-message support.

Source increment: `codex/whatsapp-notifications`, based on verified account simplification `b336dfa789f33251a7251403c1bf5f745b78a7fe`. This module does not change administrator-set passwords, enable email, grant ADMIN pass handling, restore counters, or implement blockchain.

Default: `NOTIFICATION_MODE=disabled`, local worker off. Code and V14 exist; migration, application startup, database/browser/business tests, live send and callbacks are **NOT_RUN**. Console messages previously received prove only Console-to-phone connectivity. They do not prove HSAAS integration, delivery of this template, or resolution of Meta error 131031.

## Check the actual Twilio account before enabling

Official documentation checked 2026-11-30:

| Account / capability | HSAAS support |
|---|---|
| New Console **Try out WhatsApp** | `accountType=tryout`. Displays `TRYOUT_RESTRICTED`; no opt-in collection, jobs or sends. The new trial allows its supplied ContentSid examples and statusCallback, but does not permit custom HSAAS Body/ContentVariables. Do not substitute appointment/order/verification examples for actual pass details. |
| Legacy Console Sandbox with an API that permits free-form session replies | `accountType=sandbox-api`, `deliveryMode=session`. Actual HSAAS content is supported only within a verified inbound 24-hour window. This capability must be checked in that account; changing a local flag does not unlock it. |
| Registered sender with an approved HSAAS content template | `accountType=approved-template`, `deliveryMode=template`. Requires the exact approved body and variables below. A Sandbox cannot create custom templates. Provisioning, account upgrade, payment and sender registration are outside this increment. |

The new trial documentation describes 100 WhatsApp units, a 30-day expiry and up to five verified recipient numbers. These are limits, not permanent free service; the account's Console tracker governs remaining units. The legacy Sandbox requires every recipient to join the exact Sandbox, expires membership after three days and limits sending to one message per three seconds. A 24-hour customer service window is separate from three-day membership. None of these are established for the user's specific API by the earlier Console test.

Sources: [new WhatsApp Tryout/API limits](https://www.twilio.com/docs/usage/trials/try-out-whatsapp), [trial restrictions](https://www.twilio.com/docs/usage/trials), [legacy Sandbox](https://www.twilio.com/docs/whatsapp/sandbox). When these account experiences differ, keep `tryout` until the actual account's compatible API capability is established. Do not upgrade or purchase anything automatically.

## Reviewable message template

Template version: `combined-pass-details-v1`. Proposed Content Template name: `hsaas_combined_pass_details_v1`, type `twilio/text`, English. Submit through the user's authorized Twilio Content Template Builder only if a registered sender/custom template is available; obtain WhatsApp approval before using outside a session. Review the final rendered message and confirm its category with Twilio. No template was created or submitted by this change.

```text
Hello {{1}}. HSAAS pass details
Category: {{2}}
Reference: {{3}}
Pass: {{4}}
Card: {{5}}
Destination: {{6}}
Return by: {{7}}
Return location: {{8}}
```

| Variable | Allowed content / synthetic example |
|---|---|
| 1 | Visitor name, `Demo Visitor` |
| 2 | Category code, `VENDOR` |
| 3 | Generated registration reference |
| 4 | Generated assignment Pass ID |
| 5 | Physical inventory card code, `vend-1` |
| 6 | All locations snapshotted for this assignment, separated by `; ` |
| 7 | `dd MMM uuuu HH:mm MYT`, or `No return deadline` |
| 8 | Operator-configured return desk label; not a counter entity |

The session Body uses this same wording. There is one job and one combined message **per assignment**, not per registration or per batch. A Vendor/Contractor with three issued cards receives three messages if eligible and opted in. No-pass decisions, return events, overdue alerts and historical assignments create no messages. Message content excludes IC/Lesen, MRN, patient name, bed, address, company and contact phone fields. Phone is used only as the destination. Oversized details are recorded as a failed notification without blocking physical issuance.

Source references: [Messages API](https://www.twilio.com/docs/messaging/api/message-resource), [template approval](https://www.twilio.com/docs/whatsapp/tutorial/message-template-approvals-statuses), [Content templates](https://www.twilio.com/docs/content).

## Private configuration

Do not send the Auth Token in chat or place secrets in frontend variables, tracked files, command arguments or screenshots. Do not copy another checkout's private database/runtime/key files.

The sanitized [example](../../infra/.env.whatsapp.example.json) is committed. The user may copy **only this empty example** to a new ignored `.env.whatsapp.json` in their chosen private location and fill it locally. The launcher reads it only when explicitly selected with `--whatsapp-config` on `start`/`resume`; check/backup/stop do not read it. Existing database/runtime files stay in place through the established `--runtime-root` option.

| JSON field | Meaning |
|---|---|
| accountType | `tryout` initially; compatible `sandbox-api` or `approved-template` only after account capability review |
| deliveryMode | `session` for Sandbox; `template` for approved registered-sender content |
| accountSid / authToken | User's Account SID and Auth Token, entered privately; no fallback credentials |
| from | Exact account's WhatsApp-enabled sender, `whatsapp:+<international number>`; no hardcoded shared number |
| contentSid | Empty for session; exact approved `HX...` Content SID for template mode |
| callbackBaseUrl | Empty or public **HTTPS origin** with no trailing slash, query or fragment. Use the same externally visible origin Twilio signs. |
| returnLocation | User-approved pass return desk label, up to 120 printable characters |
| workerEnabled | `false` while reviewing, configuring callbacks and collecting fresh consent; `true` only for explicitly authorized live sending |

Operational reads keep historical V14 task states visible even when sending is disabled; they never create a backlog. The native launcher passes provider secrets only to its backend child environment, keeps its existing process-environment allowlist, and does not pass provider settings to Vite. A direct backend launch uses the corresponding `TWILIO_*` / `WHATSAPP_*` environment variables in application.yaml plus `NOTIFICATION_MODE=twilio`; only explicit synthetic/test environments are supported. Production remains rejected pending hospital privacy/clinical approval. The native launcher already selects the dedicated test environment; do not select `local` profile defaults that point at the old `hsaas_db`.

## Migration and user-controlled launch

1. Review V14 SQL and the base account changes before switching source. Highest baseline migration was V12. Blockchain reserved V13 in its independent chat; this worktree intentionally contains V14 and **no V13 placeholder**. Decide the final integration order before migration. Do not apply V14 ahead of a planned V13 and later use repair/out-of-order to hide the ordering mistake. Do not edit already applied migrations.
2. Use the existing [native runbook](MANUAL_NATIVE.md) to prepare artifacts, back up the exact dedicated database and select its existing runtime explicitly. This change has not run any of those steps. No private configuration was read or copied during implementation.
3. User-run startup without a WhatsApp option stays disabled. Startup without `--no-migrate` invokes Flyway as already documented; reviewing this guide does not authorize the assistant to execute it. The combined source requires already successful V13 and V14 entries for every `--no-migrate` startup, including disabled mode, because both historical status views require their tables.
4. After the user has stopped the old app and reviewed/applied the coordinated migrations, the optional native command shape is:

   ```powershell
   node Implementation/scripts/manual-demo.mjs start --runtime-root "<absolute existing Implementation runtime>" --no-migrate --whatsapp-config "<absolute private .env.whatsapp.json>"
   ```

   Replace both placeholders locally. Keep `workerEnabled=false` until the later explicit live-send step. The option is rejected with initialize/restore; this prevents accidental dispatch from a newly restored snapshot. This guide does not start/restart processes or choose an existing private runtime for the user.

5. ADMIN and authorized active staff each have a **WhatsApp notifications** navigation item. It shows configured capability, worker/callback configuration, task states, deliberate provider status checks and confirmed consent revocation. Configuration flags are not health or delivery proof. ADMIN receives no issue/return capability.

## Public HTTPS callbacks — user-managed infrastructure

Do not expose the whole staff application just to receive webhooks. The user must arrange an authorized public HTTPS reverse proxy/ingress to the existing loopback backend, routing only the exact callback endpoints; this work does not create a tunnel, deploy, or open ports. Public visitor QR/registration networking remains a separate task and is not solved by callback routing.

- Set `callbackBaseUrl` to the exact public HTTPS origin. Preserve `/api/integrations/whatsapp/...` paths, form bodies and `X-Twilio-Signature` unchanged. Do not redirect, add query parameters or rely on caller-controlled Host/Forwarded headers.
- Configure **When a Message Comes In** as POST to `https://<origin>/api/integrations/whatsapp/inbound`. In the new Tryout UI, inbound Custom Auto-Reply/webhook capability is account dependent; Tryout remains restricted for actual HSAAS sends.
- Each API send supplies its own StatusCallback: `https://<origin>/api/integrations/whatsapp/status/<job UUID>/<attempt UUID>`. Do not replace it with a generic Console callback or invent job/attempt IDs. Only callbacks for that exact durable attempt can bind its provider SID.
- The backend uses Twilio Java SDK 13.1.0 `RequestValidator` for all form parameters, verifies AccountSid, rejects duplicate parameters/query strings and keeps all other integration paths disabled. Only these exact machine POST paths bypass browser CSRF. Default Account Auth Token/HMAC-SHA1 signing is supported; alternative shared-key/HMAC-SHA256 configurations require a future explicit adapter change.
- Signed inbound events are independently read from Twilio's Messages API **outside DB locks** to verify their actual creation time/from/to/account/direction. A delayed/replayed webhook cannot extend the window based on local arrival time. Duplicate inbound SIDs do not update the window; provider lookup failure makes the webhook retryable, with no fabricated window.
- The inbound handler acknowledges with HTTP 204 and sends no auto-reply. STOP/UNSUBSCRIBE/CANCEL/END/QUIT revokes current matching registration grants and cancels only QUEUED tasks. A signed START can unblock the channel window but never restores a revoked registration grant; a fresh registration still needs its own explicit opt-in. Sandbox membership rejoin is also required when Twilio has disconnected the participant.

Without public callbacks, a session-mode HSAAS task cannot establish its inbound window and fails `SESSION_WINDOW_CLOSED` without submitting. Template mode may be accepted without callbacks, but no callback delivery evidence exists; a deliberate provider status check can obtain current evidence for an already known SID. Configuration alone is never shown as live webhook verification.

References: [webhook validation](https://www.twilio.com/docs/usage/webhooks/webhooks-security), [status callback form and delivery tracking](https://www.twilio.com/docs/messaging/guides/track-outbound-message-status).

## Transaction, state and recovery contract

- Optional WhatsApp policy `whatsapp-pass-details-v1` is separate from privacy and Penjaga pass terms, initially unchecked; declining does not block registration. Disabled/Tryout-restricted modes collect no WhatsApp grants and create no jobs. Fresh opt-in is included in version-4 canonical command bytes; commands without it retain their original v1/v2/v3 encoding.
- Manual issue records the job, assignment, handover, local audit and command replay in the **same transaction**. The composite consent FK refers to the root's existing `(registration_id,purpose)` key; it does not invent a second consent ID. RegistrationNotificationPort is the sole owner of raw registration/contact access.
- Submission lock order: root/consent, card, assignment, dispatch gate, job. It rechecks current consent, VERIFIED root, open manual assignment, handover, source/environment, valid international phone syntax, policy/template version, unchanged dispatch profile (environment/account/sender/mode/ContentSid) and session window. No DB lock remains held during Twilio HTTP.
- A short 45-second SUBMITTING lease carries an attempt UUID. The global dispatch gate holds a matching short lease and preserves a three-second gap after confirmed responses; ambiguous/crashed calls retain their conservative gate expiry. Stale workers cannot release a newer claim's gate.
- QUEUED → SUBMITTING → ACCEPTED → SENT → DELIVERED are distinct. Read receipts map to DELIVERED without claiming that the visitor read the message. Explicit 4xx rejection (except ambiguous timeout), failed/undelivered/canceled provider status becomes FAILED. Timeout, 5xx, malformed/unknown result or expired SUBMITTING lease becomes UNKNOWN. Neither FAILED nor UNKNOWN auto-requeues, and no resend endpoint exists.
- Consent withdrawal serializes with the submission boundary. QUEUED jobs may be CANCELLED; already SUBMITTING/ACCEPTED/SENT/DELIVERED jobs are not falsely labelled recalled. Return/lost/consent changes before submission cancel ineligible queued work at the next worker check. Pausing the worker does not cancel remote sends.
- SID is unique. Status callbacks can arrive before the REST response, bind that same attempt and advance it safely. Receipt keys hash job/SID/normalized-status/error because Twilio status callbacks provide no guaranteed event ID or event timestamp. Store local `received_at`, not invented provider occurrence time; do not store full callback bodies. Duplicates and late queued/sent states cannot downgrade delivery or erase an earlier failure.
- **Check provider status** is an explicit read of an already-bound SID, outside DB locks, followed by fresh session/epoch authorization and fenced update/audit. It never adopts a caller-supplied SID or creates another message. UNKNOWN without a SID requires authorized Console log investigation or the original signed callback; the application cannot prove it was not sent. Do not issue another pass/registration merely to retry a message.
- Restoring a native backup marks QUEUED/SUBMITTING/ACCEPTED/SENT snapshot tasks UNKNOWN with `RESTORED_OUTCOME_UNKNOWN`; remote outcomes might have changed after the backup. No historical backfill, restore resend, silent migration resend or automatic failure retry exists. Missing old inbound window hashes after key rotation fail closed and require a new verified inbound message.

## User-run acceptance (all NOT_RUN in this increment)

1. Disabled and Tryout-restricted: ordinary registration/approve-and-issue still works; optional checkbox absent, no notification grants/jobs/calls. No-pass and old history produce no new work. Legacy command replay remains intact.
2. Compatible API + worker paused: fresh visitor independently opts in. Privacy alone produces no job. One-card issue produces one QUEUED job; a multi-card batch produces one per assignment; command replay produces no duplicates. Force one inventory conflict and confirm the entire issue/job transaction rolls back.
3. With signed inbound HTTPS routing, send a fresh WhatsApp message from a joined authorized test recipient. Check webhook 204 and verified provider creation time. Replaying that inbound SID must not extend its window. Invalid signature/account/path/token, duplicate fields, added query or unsigned callbacks must fail without creating/updating tasks.
4. Only after explicit live-send authorization, use fresh synthetic registration data and the user's verified test phone, enable the local worker and issue the chosen pass. Inspect actual HSAAS message text, exact per-assignment count and states. A 201/accepted response alone is not a delivery PASS.
5. Observe signed SENT/DELIVERED receipts. Repeat/reorder callbacks and verify no downgrade, duplicate receipt or second send. Check explicit status recovery for a known SID. Interrupt after SUBMITTING to confirm expiry becomes UNKNOWN and never auto-resends; also check provider rejection, timeout and callback-before-response races.
6. Opt-out/revoke/STOP before submission cancels pending work. A revoke after submission warns it cannot recall the remote message. Return/lost before dispatch must cancel ineligible pending work without changing pass history. Expired session, expired Sandbox membership, account/trial restrictions and oversize payloads fail accurately.
7. Demote/disable staff, revoke session/epoch, remove CSRF, switch accounts or use ADMIN on pass APIs: existing permission boundaries must remain. Check narrow screens, keyboard/focus, retained UNKNOWN request recovery and no PII in operational UI/audit/provider diagnostics.
8. Restore/recovery, actual V14 upgrade, multiple workers, SQL constraints/concurrency, browser rendering and webhook public reachability require separate user-run verification. Compilation does not establish any of these outcomes.
