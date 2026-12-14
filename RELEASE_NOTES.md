# Release Notes

## 19.0.0 — 2026-12-14

### Changed

- The package updates @eliware/common, @eliware/discord-webhook, and @eliware/test to version 19.0.0.
- The package description and keywords match the approved repository metadata.
- The conductor updates GHCR `latest` after repository publication and retries the update during a wet no-op run.
- The conductor, release workflows, publication checks, rollback validation, and tests were refactored.
- The local conductor checks stable Node.js 26 and CentOS Stream 10 inputs each day. It builds signed RPMs and runtime images when those inputs change.
- Image builds install the checksummed, signed RPM from the local repository checkout without contacting the production HTTP repository.
- The conductor reads release metadata locally and pushes the completed release update for Knit deployment to `dev`.
- The default repository checkout path is `/var/eliware/nodejs-repository` for the dedicated packaging VM.
- Wet no-op runs read the published image digest from the local repository catalog, so they do not require previous image artifacts on the packaging VM.

## 15.2.0 — 2026-11-19

### Added

- The local conductor checks the newest stable Node.js 26 release and the CentOS Stream 10 base image each day.
- The pipeline verifies the signed official Linux x64 archive before it builds an RPM.
- The RPM targets CentOS Stream 10 EPEL on x86_64 and provides the `node26`, `npm26`, and `npx26` commands.
- The pipeline signs and publishes RPM repository metadata in immutable generations with catalogs, indexes, provenance, and validation records.
- The matching CentOS Stream 10 runtime image installs the published RPM, passes a runtime check, and publishes a version-tagged image to GHCR.
- The conductor sends Discord checkpoint notifications and publishes release reports with cards.
- A systemd timer runs the conductor daily. Operators can also run discovery, archive download, build, and publication commands manually.
