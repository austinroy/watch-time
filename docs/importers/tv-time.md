# TV Time Importer

The importer accepts a TV Time GDPR ZIP or JSON file through `/import`. The web
action enforces a 100 MB compressed limit, caps JSON files at 1,000, extracts
in memory, and submits parsed records to the authenticated API. The API stages
records and queues an identifier-only matching job. The worker persists ranked
candidates, automatically accepts only high-confidence matches, and preserves
every ambiguous record for review.

Workflow:

1. Upload the archive at `/import`; the API responds with `202 Accepted`.
2. Wait for the worker to move the import to `review_required` or `ready_to_commit`.
3. Review unresolved records and scored candidates at `/imports/:importId/review`.
4. Choose a candidate or skip each unresolved record.
5. Queue the transactional, idempotent commit.
6. Inspect totals at `/imports/:importId/report` after the worker completes it.

Important rules:

- Never assume CSV input.
- Never rely on one hard-coded filename.
- Prevent ZIP slip, ZIP bombs, symlinks, excessive file counts, oversized entries, and excessive JSON depth.
- Preserve ambiguous and unresolved records for user review.
- Commit idempotently using stable fingerprints.
- Do not log raw payloads.

Matching uses TV Time external IDs when present, normalized local titles, and
season/episode structure. Exact title plus compatible episode structure is an
automatic match; lower-confidence candidates require an explicit choice and
unresolved records are never committed silently.
