# Release Notes

## 16.0.0 — 2026-12-01

### Changed

- The package updates @eliware/common, @eliware/discord-webhook, and @eliware/test to version 16.0.0.
- Wet conductor runs require the production repository endpoint and update GHCR `latest` after repository publication. No-op wet runs retry that tag update.
- The conductor repairs incomplete image publication records and keeps unavailable catalog state when no release exists.
- Image publication waits for build checks, records image metadata, and confirms that versioned and `latest` tags use the same digest.
- Catalog validation checks embedded image records and timestamp formats. Release input records use private file permissions.
- Downloads reject URLs with credentials or nonstandard ports.
- Repository rollback checks the signed manifest inventory and every listed file hash. It rejects unsafe paths and symbolic-link directories.
- Rollback commands reject failures for callers.
- Stale lock recovery uses unique paths. It recovers malformed process identifiers and preserves locks with malformed JSON.
- Command failures include captured standard output and error output. Command logs record a generic launch error and omit raw spawn error messages.

## 15.2.0 — 2026-11-19

### Added

- The local conductor checks the newest stable Node.js 26 release and the CentOS Stream 10 base image each day.
- The pipeline verifies the signed official Linux x64 archive before it builds an RPM.
- The RPM targets CentOS Stream 10 EPEL on x86_64 and provides the `node26`, `npm26`, and `npx26` commands.
- The pipeline signs and publishes RPM repository metadata in immutable generations with catalogs, indexes, provenance, and validation records.
- The matching CentOS Stream 10 runtime image installs the published RPM, passes a runtime check, and publishes a version-tagged image to GHCR.
- The conductor sends Discord checkpoint notifications and publishes release reports with cards.
- A systemd timer runs the conductor daily. Operators can also run discovery, archive download, build, and publication commands manually.
