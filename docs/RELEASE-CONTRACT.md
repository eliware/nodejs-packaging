# Node.js release contract

This document defines the Node.js 26 RPM and image release rules. The packaging repository owns package builds, signing, metadata, and publication.

## Source release

Read the official release index at `https://nodejs.org/dist/index.json`. Select its newest stable Node.js 26 release.

Use the official `node-v<version>-linux-x64.tar.xz` archive. Verify its signed checksum before you build an RPM.
Record the upstream version, archive URL, archive name, SHA-256 digest, signature URL, signing key fingerprint, and verification time.
Repackage the official binaries. Do not compile Node.js from source.

## RPM target

Build only x86_64 RPMs for CentOS Stream 10 EPEL. Name the RPM `eliware-node26`.

Install the versioned archive under `/opt/nodejs/26/<version>/`. Link `/opt/nodejs/26/current` to that version directory.
Provide `node`, `npm`, and `npx` commands under `/usr/bin`.
Obsolete the conflicting CentOS AppStream `nodejs26` package during installation.
Obsolete the previous `eliware-nodejs26` package during upgrade.

Include npm 12 or later in the same RPM as the initial npm command.
Keep npm updates and global package data under `/var/lib/eliware/nodejs26/global`.

Set the RPM version to the upstream Node.js version. Set its release to the eliware package revision.
Use the package name `eliware-node26` so DNF can distinguish it from CentOS AppStream `nodejs26`.
Include the bundled npm version in the RPM release so DNF detects npm-only updates.

Use the upstream Linux x64 archive as `Source0`. Do not run `configure`, `make`, or a compiler during RPM construction.

## Runtime image

Publish the public `ghcr.io/eliware/centos10-node26` runtime image for CentOS Stream 10 on x86_64.
Pull it from GHCR without credentials. Use it as a runtime base image for Node.js applications.
Publication does not grant deployment permission. The deployment owner controls each rollout and verifies the deployed image.

Build from the active local repository generation. The build uses its matching signed RPM and public signing key.
It also uses the Node.js version, bundled npm version, source checksum, repository generation, and CentOS Stream 10 base image digest.
The RPM architecture is x86_64. The build verifies the checksum, signature, package name, version, and architecture before installation.

Run the shared [container smoke procedure](https://github.com/eliware/skills/blob/main/docs/inspection-policy.md#test-container-images) before handoff.

Publish `ghcr.io/eliware/centos10-node26` with the Node.js version tag and the `latest` tag.
Update `latest` to the version tag's digest after the repository push succeeds. Keep the current `latest` digest when publication or the repository push fails.
Resolve `quay.io/centos/centos:stream10` to its digest. Build from that immutable digest.

Copy the matching signed RPM from the active local repository generation into the image build context.
Verify its repository checksum, RPM signature, package name, version, and architecture before installation.
Install that local RPM in the image. Do not use the production HTTP repository while building an image.
Run the Dockerfile Node.js version check before the image push.
Require every Dockerfile check to pass before publishing the image.

Record the image tag, registry digest, source release, base image digest, validation result, and provenance path.

## Conductor container

Publish `ghcr.io/eliware/nodejs-packaging:v<version>` from a matching package version tag.
Run `npm test` before you publish the conductor container. Record its SHA-256 digest.
Container publication does not deploy the conductor or runtime image.

## Repository layout

Store the stable RPM repository under `el10/x86_64/stable/`. Store public signing keys under `keys/`.

Store the release catalog, repository index, manifest, provenance, and validation records under `metadata/`.
Store each immutable publication generation under `.generations/<generation-id>/`.
Keep the active generation and the six most recently modified generations. Prune older generations only after the new generation becomes active.
Keep `preview.available` set to `false` in the catalog. Do not publish preview paths or pointers.

To restore a retained generation, run `npm run repository:rollback -- --generation <generation-id>` on the packaging host. The command verifies the signed release manifest, checks its complete file inventory and hashes, then restores repository pointers.

For an interrupted publication, keep the active generation unchanged. Remove the incomplete `.staging-*` directory, then rerun the release command. Do not edit published metadata by hand.
Publish a complete generation before you set the active generation pointer. The Node.js HTTP application reads published files only.

## Metadata rules

Use `metadata_version` for the metadata schema. Use schema version `0.1.0`.
Include source, package, target, validation, provenance, and generation fields in every release record.
Include the image repository, tag, digest, base image digest, validation result, and provenance path in every image record.

Catalog history entries in `images` also support `node_version`, `local_image_id`, and `generated`.

Reject missing or unsupported metadata versions. Write metadata atomically.
Sign RPM files, RPM repository metadata, release manifests, and provenance records.

## Local pipeline

Check the Node.js release, npm@latest, and the CentOS base digest once each day.
Build an RPM and image when Node.js or npm has a newer version.
Use the published RPM when only the CentOS base digest changes.
Skip RPM and image builds when all three inputs match the published release. During a wet no-op run, create and publish the recorded Node.js version, then update the GHCR `latest` tag from its verified image digest.

Run archive verification, RPM packaging, package checks, repository generation, signing, image builds,
image checks, and publication in the conductor container. Use the staging Git checkout at
`/var/eliware/nodejs-repository`. Read release metadata and RPM inputs from that checkout. Write image
and run metadata there, then commit and push the full repository update.

Set `NODEJS_LIVE_REPOSITORY_ROOT` to the separate live Git checkout. After the staging push succeeds,
run `git pull --ff-only` in the live checkout. Keep the live checkout clean and on the same remote
branch. The release and image build must work while the production HTTP server is unavailable.

## Build logs

Store conductor logs under `artifacts/logs/<run-id>/`. Keep failed-run logs until an operator removes that run directory.

Publish build logs under `metadata/logs/<run-id>/`. Add the `logs_path` field to each release and image record.

The signed release manifest records each published log path and SHA-256 digest. Published logs follow the retention policy for their generation.

Redact output with `redactText` from `@eliware/common`. Do not record command environments or command arguments.

Do not use GitHub Actions to build Node.js RPMs. Keep signing keys and webhook values outside Git.
