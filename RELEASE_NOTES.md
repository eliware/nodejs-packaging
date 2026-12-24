# Release Notes

## 25.0.0 — 2026-12-24

### Added

- The repository supports a containerized release conductor and GHCR image publication.
- The image builder can use shared BuildKit workers reserved by renewable Kubernetes Leases.
- Kubernetes publication runs use a shared Lease and durable run state.
- Repository sync can pull a completed staging push into a separate live checkout.

### Fixed

- Image publication validates the pushed registry digest.
- BuildKit resolves CentOS base digests with Skopeo and uses separate registry tools.
- Recovery pushes repository changes before it updates the GHCR `latest` tag.
- Production installs include metadata validators, and rollback rejects paths outside a generation.

### Changed

- The project uses @eliware/common and @eliware/discord-webhook 25.0.1 and @eliware/test 25.0.0.
- The conductor supports separate log storage and a startup preflight before wet runs.
- The conductor sends notifications to distinct configured Discord webhook URLs and no longer creates GitHub issue notices.
- The release guide documents CronJob recovery and BuildKit configuration.
- The live repository pull uses fast-forward-only behavior after the staging push succeeds.

## 20.1.0 — 2026-12-18

### Fixed

- Image builds read the source checksum from the published local catalog without a source cache.
- Image builds use the recorded CentOS base digest.

### Changed

- The project uses @eliware/common and @eliware/discord-webhook 20.1.0.
- The project uses @eliware/test 20.1.0 for validation.
- The test dependency uses scoped glob and minimatch versions.

## 19.0.1 — 2026-12-16

### Added

- The conductor can send private notices for new verified image digests after publication passes. It retries pending notices and checks for duplicate issues.

### Fixed

- The conductor redacts logged command output before it displays the output.
- RPM, repository, and image builds use the configured source cache.
- The publisher keeps the generation if activation rollback fails.

## 19.0.0 — 2026-12-15

### Changed

- The package updates @eliware/common, @eliware/discord-webhook, and @eliware/test to version 19.0.0.
- The package description and keywords match the approved repository metadata.
- The conductor checks stable Node.js 26, npm, and the CentOS Stream 10 base image each day. It builds signed RPMs and runtime images when an input changes.
- The conductor verifies the local catalog entry and active generation before it reads release data or builds an image.
- Image builds verify the local RPM checksum, signature, package name, version, and architecture. They do not contact the production HTTP repository.
- The packaging VM stores repository data in `/var/eliware/nodejs-repository`. A Git push deploys the completed data to `dev` through Knit.
- The repository sync commits only publication paths and skips empty publication commits. It also pushes the configured branch.
- Wet no-op runs read the passed image record from the local catalog. They pull its versioned image, update GHCR `latest`, and check that both tags use the recorded digest.
- RPM repository generations include signed metadata, manifests, provenance, and validation records. Rollback checks every manifest file hash and rejects unsafe paths.
- The conductor sends Discord checkpoint messages and release summaries. It requires a configured webhook during wet runs.

## 15.2.0 — 2026-11-19

### Added

- The local conductor checks the newest stable Node.js 26 release and the CentOS Stream 10 base image each day.
- The pipeline verifies the signed official Linux x64 archive before it builds an RPM.
- The RPM targets CentOS Stream 10 EPEL on x86_64 and provides the `node26`, `npm26`, and `npx26` commands.
- The pipeline signs and publishes RPM repository metadata in immutable generations with catalogs, indexes, provenance, and validation records.
- The matching CentOS Stream 10 runtime image installs the published RPM, passes a runtime check, and publishes a version-tagged image to GHCR.
- The conductor sends Discord checkpoint notifications and publishes release reports with cards.
- A systemd timer runs the conductor daily. Operators can also run discovery, archive download, build, and publication commands manually.
