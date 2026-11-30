# WhatsApp notification contract — 2026-11-30

Inputs: planning/02–04, current manual issue and registration root, MANUAL_WHATSAPP.md, Twilio official API/trial/webhook documentation.

Responsibility: default-off durable COMBINED_PASS_DETAILS per newly handed-over assignment; no history backfill, email, campaigns, reminders, counter entity or chain transaction. V14 is reserved here; independent blockchain V13 remains outside this worktree.

Boundary: RegistrationNotificationPort owns consent/contact/form projection. Same issue transaction inserts the unique job. Root/consent → card → assignment → gate → job before dispatch; Twilio HTTP always outside DB locks. Short fenced lease; expired/uncertain submission UNKNOWN, never automatic resend. Signed callbacks deduplicate logical receipts, bind unique SID and merge delivery evidence without regression. No raw callbacks, inbound text, phone or patient fields in diagnostics/status UI.

Modes: disabled collects no sending grants/jobs; new Tryout remains TRYOUT_RESTRICTED. Actual content requires confirmed compatible Sandbox API within a provider-verified inbound window, or an approved exact HSAAS template and registered sender. Local worker separately opt-in; no external calls during implementation.

Outputs: source, V14 SQL, private blank example, local launcher option, role-protected status/revoke/reconcile UI/API and user-run runbook. No migration/service/SQL/browser/live send or callback acceptance is claimed. Existing Admin-set passwords and Sui boundaries remain intact.
