# Notification status and recovery UI

Input: notification controller projections, existing role/session/CSRF transport, shell tokens, MANUAL_WHATSAPP.md.
Responsibility: role-separated operational status, exact original-request recovery, deliberate provider read and confirmed stop-pending preference. One message per assignment is explicit. ACCEPTED/SENT never imply DELIVERED. UNKNOWN without provider SID has no resend action.
Boundary: no message body, visitor name, phone, IC/MRN/patient, credentials or external-console links. ADMIN status access grants no staff pass-handling ability. All mutations stay on browser CSRF-protected routes. No browser/runtime/business acceptance was performed.
Verification: necessary frontend build/lint/type checks only; UI source follows existing tokens, visible labels/status text, keyboard controls, responsive reflow and busy guards.
