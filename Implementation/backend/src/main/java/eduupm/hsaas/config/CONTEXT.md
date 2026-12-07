# config contract

2026-12-07: the Twilio webhook matcher and CSRF exception are removed. All /api/integrations/** machine paths remain denied before adapter access. Browser session/role/CSRF and independent Sui behavior are unchanged.

- **Inputs**: planning/02 security boundaries and M00 SESSION_SPIKE.md/README.md. Shared changes belong to M00/coordinator.
- **Responsibility**: validate closed capabilities, configure one JPA/JDBC transaction manager, Spring Session/CSRF/security and safe API response persistence.
- **Outputs**: secure host-only cookies by default; explicit loopback local profile; buffered API responses until session persistence completes.
- **Verification**: backend Maven verify; cookie invariance, real persistence faults, current role/epoch and mixed transaction connection identity.
- **Review**: no permissive CORS/forwarded-header trust, generated admin or secret fallback. Production mode rejects reader mock/insecure cookies/provider enablement. Decoded public request scope excludes owner activation/renewal and is cleared on all request exits. Never expose configuration secrets through diagnostics.

## 2026-11-16 first-login restriction

The browser filter revalidates restricted credential sessions for auth/me and auth/change-password. Pending initial-password setup is denied on both admin and staff API prefixes; service requireHuman applies the same restriction independently. Existing CSRF, cookie, session-save, revocation and machine-integration boundaries remain intact. Staff SMTP configuration is independent, explicit and disabled by default.

## 2026-11-30 administrator-set passwords (supersedes onboarding above)

The initial-password HTTP route and SMTP configuration are removed. All current protected paths use the same current-session guard; legacy pending accounts are denied until administrator recovery. CSRF, role, epoch, cookie and disabled-integration checks remain.

## 2026-11-30 exact Twilio webhook exception

Only compatible explicitly enabled Twilio configuration with HTTPS callback origin admits exact inbound/status POST routes. Official SDK signature/account/attempt validation replaces browser CSRF there only. Other machine paths stay closed; admin/staff writes retain session/epoch/role/CSRF. Default/Tryout sends nothing; production enablement rejected. No forwarded-header trust, CORS/secret fallback, email onboarding or ADMIN pass capability.
