# TV Time Importer

The importer accepts the original TV Time GDPR ZIP. The source archive is validated, extracted, normalized into provider-neutral records, matched, reviewed, and committed in separate phases.

Important rules:

- Never assume CSV input.
- Never rely on one hard-coded filename.
- Prevent ZIP slip, ZIP bombs, symlinks, excessive file counts, oversized entries, and excessive JSON depth.
- Preserve ambiguous and unresolved records for user review.
- Commit idempotently using stable fingerprints.
- Do not log raw payloads.
