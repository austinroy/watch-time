# TV Time Importer

The importer accepts a TV Time GDPR ZIP or JSON file through `/import`. The web
action enforces a 100 MB compressed limit, caps JSON files at 1,000, extracts
in memory, and submits parsed records to the authenticated API. The API stages
records, applies exact-title matches, preserves unresolved records for review,
and commits watch events using unique fingerprints.

Workflow:

1. Upload and stage the archive at `/import`.
2. Review unresolved records at `/imports/:importId/review`.
3. Resolve records individually or skip them through bulk resolution.
4. Commit matched records transactionally.
5. Inspect totals at `/imports/:importId/report`.

Important rules:

- Never assume CSV input.
- Never rely on one hard-coded filename.
- Prevent ZIP slip, ZIP bombs, symlinks, excessive file counts, oversized entries, and excessive JSON depth.
- Preserve ambiguous and unresolved records for user review.
- Commit idempotently using stable fingerprints.
- Do not log raw payloads.

The current matching tier covers exact local catalogue titles. External-ID,
episode-structure, and fuzzy candidate scoring remain separate enhancements to
the matching engine; unresolved records are never committed silently.
