# R01 manual form UI — 2026-10-27

2026-12-08: patient database increment adds current field rule MRN (1–25 ASCII letters/digits/hyphens, first character alphanumeric) alongside retained historical DEMO_MRN. MRN result controls use neutral patient-record wording; no synthetic name or fixed MRN prefix is injected. Original blur deduplication, context/generation fencing, snapshot proof, manual Ward fallback and current mobile layout are preserved. API source remains SYNTHETIC; the configured backend selects the SQL adapter. Build/lint/type checks are separate from user-run browser/business acceptance.
2026-12-07 Lokasi dropdown: the Vendor/Contractor DESTINATIONS field uses a labelled native dropdown to add one location at a time instead of an expanded checkbox list. Selected locations remain visible with labelled 44px minus controls; removal returns focus to the dropdown. Selected options cannot repeat, the existing maximum of 50 is respected and validation still requires at least one active permitted location. Ordered destinationCodes draft/string-to-array submission, category/context reset, review summary, grant/CSRF and immutable UNKNOWN recovery stay unchanged. Executive/Penjaga single-ward selection and MRN behavior are unaffected. No backend/schema/API change. Browser/business acceptance remains user-run / NOT_RUN.

2026-12-07: WhatsApp checkbox, policy, draft state and submit property are removed. Registration receipt only describes counter verification. Deprecated response fields are accepted only as NOT_ENABLED/null; normal privacy, terms, grant binding and UNKNOWN recovery remain.

2026-11-16: RegistrationPage subscribes to the existing ephemeral entry vault even while displaying its confirmed receipt. A newly captured scan clears only that completed receipt and mounts RegistrationEntry for the new exchange; it never reuses a consumed grant. Pending/UNKNOWN submissions keep their immutable original command until confirmed. This fixes same-document rescans without refreshing the staff QR or resetting another visitor's form.

- Current manual-registration-v2 metadata renders IC-only Penjaga/Vendor/Contractor, IC-or-LESEN Executive, Penjaga address/MRN, Executive ward/patient and company/multiple locations for Vendor/Contractor. No legacy extra mandatory fields.
- Penjaga mock response fills read-only patient name/ward/bed. MRN/context/category changes clear old proof/display; request generation rejects late responses. Failure retains inputs and offers a catalogue ward for manual staff review.
- A valid completed Penjaga MRN automatically looks up on input blur in visit details. Same-context/MRN in-flight requests are deduplicated; repeat blur never retries a completed failure. The button remains an explicit retry. Edits/category/context/unmount abort and fence pending requests; lookup never approves staff review.
- Penjaga pass terms have a separate unchecked checkbox/version from privacy. All draft/proof/unknown-command memory stays scoped to the original form; server controls captured times/patient snapshot.
- Retain existing visual conventions and keyboard/touch labels, error summary and exact-command UNKNOWN recovery. Build/lint only; no browser/application/test execution. Earlier module test directions below are historical.

# Visitor Registration

Responsibility: versioned demo visitor fields, optional mock/manual MRN feedback, privacy acknowledgement and exact-command recovery.
Inputs: original M02 EntryGrant, server schema, shared ApiClient and reviewed C14/C15 contract.
Outputs: one minimal public reference. No pass, card, sending consent or patient record is produced.
Boundary: drafts and feedback capabilities remain in memory. M02 guards ordinary inputs; UNKNOWN recovery lives outside its fieldset and retains its original command.
Verification: component/transport tests, disposable MySQL/servlet and browser evidence; coordinator owns merge approval.

## 2026-11-17 v3 forms

Current metadata requires Executive Ward/patient name/bed. Ward/Other kind filters apply only to Executive/Penjaga; vendor/company and multiple destinations are retained. The existing server-bound Penjaga lookup and explicit failure/manual fallback remain. V3 is required for new submissions; old history/replay remains server-readable. Build/lint are separate from user-run SQL/business acceptance (NOT_RUN).
