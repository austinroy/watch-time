# Contributing to Watch Time

## Development setup

Follow the root README for environment setup, migrations, and local startup.
Create focused branches from `main` and keep unrelated changes separate.

Before opening a pull request, run:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium # first run only
pnpm e2e
pnpm openapi:validate
npx react-doctor@latest . --yes
docker compose config --quiet
```

Database changes require a new forward-only migration. Public API changes must
update contracts, the typed client, OpenAPI metadata, tests, and documentation.
Never include real TV Time exports, credentials, access tokens, or user data in
fixtures, logs, issues, or pull requests.

## Pull requests

Describe the user-visible behavior, migration impact, security considerations,
and verification performed. Breaking `/v1` changes require a changelog entry.
Use semantic commit subjects such as `feat:`, `fix:`, `docs:`, and `chore:`.

The project is not ready to accept external contributions until its final
license and contribution terms are selected.
