# WhatsApp implementation archived — 2026-12-07

The user discontinued this feature on main. Its complete original integration and free Tryout preset demo are saved in [codex/whatsapp-notification-archive](https://github.com/AlexNgooi/Hospital-Visitor-and-Pass-Management-System-with-Blockchain-Technology/tree/codex/whatsapp-notification-archive) at `84c6c24f785919a019b7fff5d40ef34044f1c2b1` (trial implementation `8c57c98`, plus the current main registration audit fix). Use that branch to inspect the former implementation; this main checkout has no messaging page, worker, sender, callbacks or credentials option.

Applied V14 SQL, existing database/history, redacted audit vocabulary and historical successful-registration replay bytes remain intact. They do not enable sending. Private configuration was neither read nor copied into Git. No data purge, migration, provider send or business acceptance is part of removing the feature.

Current startup belongs to [MANUAL_NATIVE](MANUAL_NATIVE.md). Overview charts and sticky navigation remain, as does the later registration audit INSERT fix.
