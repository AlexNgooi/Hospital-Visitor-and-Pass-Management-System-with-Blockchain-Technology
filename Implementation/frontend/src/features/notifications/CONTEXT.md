# Notification status and recovery UI

2026-12-06: TRIAL_DEMO capability and per-item messageType distinguish unchanged Twilio preset messages from actual HSAAS details, including historical tasks after a mode change. Trial mode retains the same manual provider status check and revoke controls. Recipient/policy mismatches and finite Twilio rejection codes are shown safely; no contact, message body or secret is exposed. ACCEPTED is not delivery evidence; no automatic resend is added.

Input: notification controller projections, existing role/session/CSRF transport, shell tokens, MANUAL_WHATSAPP.md.
Responsibility: role-separated operational status, exact original-request recovery, deliberate provider read and confirmed stop-pending preference. One message per assignment is explicit. ACCEPTED/SENT never imply DELIVERED. UNKNOWN without provider SID has no resend action.
Boundary: no message body, visitor name, phone, IC/MRN/patient, credentials or external-console links. ADMIN status access grants no staff pass-handling ability. All mutations stay on browser CSRF-protected routes. No browser/runtime/business acceptance was performed.
Verification: necessary frontend build/lint/type checks only; UI source follows existing tokens, visible labels/status text, keyboard controls, responsive reflow and busy guards.
