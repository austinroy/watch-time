# Releases

Watch Time uses semantic versions and tags releases as `vMAJOR.MINOR.PATCH`.
Pull requests must pass CI, including migrations, OpenAPI validation, and all
container builds.

A version tag publishes separate API, web, and worker images to GHCR. The
workflow scans each immutable digest, generates an SPDX SBOM, and signs the
digest through Sigstore keyless signing. Verify signatures and review the SBOM
before deployment.

Release checklist:

1. Confirm the final project license before the first public release.
2. Update `CHANGELOG.md` and the package version.
3. Run the complete local verification commands in `CONTRIBUTING.md`.
4. Back up and test migration against production-shaped data.
5. Merge through a reviewed pull request.
6. Create and push the signed semantic version tag.
7. Verify GHCR digests, vulnerability scan, SBOM, and Cosign signature.
8. Publish release notes including migration and rollback considerations.
