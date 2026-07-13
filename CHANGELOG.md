# Changelog

This project follows [Semantic Versioning](https://semver.org/). Before `1.0`,
breaking API or migration changes are called out explicitly.

## Unreleased

### Added

- PostgreSQL-backed worker queue with retries, timeouts, progress, and stale-job recovery.
- Dependency-aware readiness, Prometheus metrics, and structured request/job logs.
- Checksummed backup and guarded restore scripts.
- Pull-request CI and signed, scanned GHCR release images with SBOMs.
- Contributor and security policies.
