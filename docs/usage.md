# Local release guide

This guide covers packaging host setup, release commands, runtime configuration, and RPM use.
The [release contract](RELEASE-CONTRACT.md) defines the authoritative build and publication rules.

## Requirements

Run the pipeline on a CentOS Stream 10 x86_64 host. Install Node.js 26 or later and npm 12 or later.
Install Docker, GnuPG, RPM build tools, `createrepo_c`, and Google Chrome.

The pipeline packages the official Node.js Linux x64 binary archive. It does not compile Node.js from source.
The packaging host needs network access to Node.js, npm, CentOS, GHCR, and GitHub for repository pushes.
Image builds use only the local repository checkout.

## Development and validation

Run `npm test` for Jest tests, lint, format, dependency, and convention checks for eliware.
Run `npm test -- tests/conductor.test.mjs` to run one focused test file.
Run `npm test -- tests/conductor.test.mjs tests/prepare-release.test.mjs` to run multiple test files.
Run `npm run lint`, `npm run format:check`, or `npm run audit` to run one validation stage.
Run `npm run format` to format maintained files.

## Install and configure

Run `npm ci` from the repository root. Configure the signing key and repository access before a wet run.
Keep the private key, webhook URL, and registry credentials outside Git.

Set these environment variables when their defaults do not match the host:

| Variable                           | Default                                       | Requirement and use                                                            |
| ---------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------ |
| `NODEJS_REPOSITORY_ROOT`           | `/var/eliware/nodejs-repository`              | Optional. Set the local repository Git checkout path.                          |
| `NODEJS_REPOSITORY_URL`            | `https://nodejs.eliware.org`                  | Optional. Set the published repository URL used in release reports.            |
| `NODEJS_LIVE_REPOSITORY_ROOT`      | None                                          | Optional. Set the mounted live Git checkout path to pull after staging pushes. |
| `NODEJS_IMAGE_BACKEND`             | `docker`                                      | Optional. Set `buildkit` to use the BuildKit worker pool.                      |
| `BUILDKIT_TLS_CA`                  | None                                          | Required for BuildKit. Set the CA certificate file path.                       |
| `BUILDKIT_TLS_CERT`                | None                                          | Required for BuildKit. Set the client certificate file path.                   |
| `BUILDKIT_TLS_KEY`                 | None                                          | Required for BuildKit. Set the client key file path.                           |
| `NODEJS_SIGNING_KEY`               | None                                          | Required for publication. Set the 40-character signing key fingerprint.        |
| `NODEJS_GNUPGHOME`                 | `/var/lib/eliware/nodejs-signing/gnupg`       | Optional. Set the GnuPG home that contains the private signing key.            |
| `NODEJS_SOURCE_DIR`                | `.state/sources` in this checkout             | Optional. Set the verified source archive cache path.                          |
| `NODEJS_CONDUCTOR_STATE_ROOT`      | `/var/lib/eliware/nodejs-packaging/conductor` | Optional. Set the conductor lock and state path.                               |
| `NODEJS_CONDUCTOR_LOG_ROOT`        | `artifacts/logs` in the conductor checkout    | Optional. Set the directory for command logs.                                  |
| `NODEJS_PUBLICATION_LEASE`         | None                                          | Required in Kubernetes. Set the publication Lease name.                        |
| `NODEJS_PUBLICATION_NAMESPACE`     | None                                          | Required with the publication Lease. Set its namespace.                        |
| `CHROME_BIN`                       | `/usr/bin/google-chrome`                      | Optional. Set the Chrome executable used to create release cards.              |
| `CONDUCTOR_DISCORD_WEBHOOK`        | None                                          | Primary list of webhook URLs, separated by commas.                             |
| `DISCORD_WEBHOOK`                  | None                                          | Fallback for one or more comma-delimited webhook URLs.                         |
| `NODEJS_REPOSITORY_GIT_REMOTE`     | `origin`                                      | Optional. Set the Git remote for the repository data push.                     |
| `NODEJS_REPOSITORY_GIT_BRANCH`     | `main`                                        | Optional. Set the target branch for the repository data push.                  |
| `NODEJS_REPOSITORY_GIT_USER_NAME`  | `eliware`                                     | Optional. Set the commit author name for repository data.                      |
| `NODEJS_REPOSITORY_GIT_USER_EMAIL` | `nodejs-release@eliware.org`                  | Optional. Set the commit author email for repository data.                     |
| `NODEJS_CONDUCTOR_LOG_DIR`         | Set by the conductor                          | Internal. Names the directory for command logs.                                |
| `NODEJS_CONDUCTOR_RUN_ID`          | Set by the conductor                          | Internal. Identifies the active run and its published logs.                    |
| `NODEJS_CONDUCTOR_SERVICE`         | Unset                                         | Internal. The `bin/conductor-service.mjs` launcher sets this value to `true`.  |

The systemd unit sets the repository path, state path, and Chrome path in its unit file.
The unit reads environment values from `/etc/eliware/nodejs-packaging/release.env`.
Set `NODEJS_SIGNING_KEY` when you run repository rollback.
Set `NODEJS_GNUPGHOME` if the default key directory differs from the host configuration.

The source cache must sit outside the checkout or under its ignored `.state` directory.
Use the same `NODEJS_SOURCE_DIR` value when you prepare inputs and run build commands.

## Run the conductor

Run one mode at a time from the repository root:

```sh
npm run conductor -- --dry-run
npm run conductor -- --wet-run
```

The dry run checks the newest stable Node.js 26 release, npm latest, and the CentOS Stream 10 base image digest.
It reports if a build is needed without publishing artifacts.
The wet run requires a Discord webhook and starts release work when an input changed.

The conductor builds an RPM and image when Node.js or npm changes. It reuses the published RPM when only the base image changes.
It skips RPM and image builds when all three inputs match the published release.
After it pushes a new repository generation, the conductor updates the GHCR `latest` tag.

When a wet run finds no release changes, it reads the passed image record from the local catalog.
It creates and publishes the recorded Node.js version, then updates `latest` from the verified image digest.
If the update fails after a repository push, a later wet no-op run retries it.

The repository sync checks only publication paths: `.generations/`, `el10/`, `keys/`,
`metadata/`, and `nodejs26.repo`. It skips the commit when those paths have no changes.
The sync pushes the configured branch from the staging checkout. When `NODEJS_LIVE_REPOSITORY_ROOT`
is set, it then runs `git pull --ff-only` in the live checkout.
The conductor reports a failed run when the staging push or live checkout pull fails.

Put both checkouts on storage that remains available across pod restarts. Configure the same remote
and branch in both checkouts.

Keep the live checkout without local commits or changes so Git can fast-forward.

It sends Discord messages after passed checkpoints and after the release finishes.
Set `CONDUCTOR_DISCORD_WEBHOOK` to a comma-delimited list to send each conductor message to multiple destinations.
The conductor trims each URL, skips empty entries, and sends each distinct URL once.
Each copy uses the same ISO 8601 UTC event timestamp. If one destination fails, the conductor attempts
the remaining destinations. It does not log webhook URLs or tokens or include them in error messages.

The systemd timer starts daily at 13:00 UTC. This is 8:00 AM Eastern Standard Time and 9:00 AM Eastern Daylight Time.
The launcher starts a dry run followed by a wet run. Each run checks upstream versions and acquires its own lock.
If the dry run passes, the launcher starts the wet run.

Install and enable the timer:

```sh
sudo cp systemd/nodejs-packaging.service /etc/systemd/system/
sudo cp systemd/nodejs-packaging.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now nodejs-packaging.timer
```

Check the timer and unit with `systemctl list-timers nodejs-packaging.timer` and `systemctl status nodejs-packaging.service`.
Read unit logs with `journalctl -u nodejs-packaging.service`.

## Publish the conductor container

The tagged-container workflow runs when you push a version tag that matches `package.json.version`.
For this package version, tag `27.0.0` as `v27.0.0`.
The workflow runs `npm test`, builds the conductor container, and publishes it to GHCR.

Pull the versioned conductor image with this command:

```sh
docker pull ghcr.io/eliware/nodejs-packaging:v27.0.0
```

Record the digest from the workflow summary when you deploy the container.
The workflow does not deploy the container or runtime image.
The `.knit/deploy.yaml` configuration runs no deployment commands for pushes or tags.

## Run release commands manually

Find the newest stable Node.js 26 release:

```sh
npm run release:discover
```

Download and verify the Node.js archive and npm package. The prepare command defaults to the newest stable Node.js 26 and npm latest.

```sh
npm run release:prepare
```

Pass `--version 26.x.y` to select a Node.js release. Pass `--npm-version x.y.z` to select an npm version.
Pass `--allow-older true` only when you must prepare an older stable Node.js 26 release. Use both options in this command. Replace the sample version with the older stable release to prepare.

```sh
npm run release:prepare -- --version 26.13.1 --allow-older true
```

Build an RPM from the verified release input:

```sh
npm run release:rpm -- --version 26.x.y
```

Pass `--release-input PATH` to use a release input at a different path. Pass `--output PATH` to set the RPM output directory.
The default output directory is `artifacts/rpms/<version>/`.

Create a repository candidate:

```sh
npm run release:repository -- --version 26.x.y
```

Pass `--rpm-dir PATH` to select the RPM record directory. Pass `--output PATH` to select the candidate output path.
The default candidate path is under `artifacts/repositories/`.

Publish the candidate to the local repository checkout:

```sh
npm run release:publish -- --version 26.x.y --candidate PATH --repository /var/eliware/nodejs-repository
```

Set `NODEJS_SIGNING_KEY` and, when needed, `NODEJS_GNUPGHOME` before publication.
Production installs include `ajv` and `ajv-formats` to validate repository metadata.
The publisher signs the RPM, repository metadata, release manifest, and provenance.
It activates a complete immutable generation after validation.

Commit and push changed repository data with the standalone launcher `node bin/commit-publish-repository.mjs`.
Set `NODEJS_LIVE_REPOSITORY_ROOT` to a separate clean Git checkout when you want the launcher to sync live data.
After the staging push succeeds, the launcher runs `git pull --ff-only` in that checkout.
The launcher does not deploy repository data through knit.

## Install the RPM

Configure the signed repository on a CentOS Stream 10 x86_64 host:

```sh
sudo rpm --import https://nodejs.eliware.org/keys/RPM-GPG-KEY-ELIWARE-NODEJS
sudo tee /etc/yum.repos.d/eliware-nodejs.repo >/dev/null <<'EOF'
[eliware-nodejs]
name=eliware Node.js 26
baseurl=https://nodejs.eliware.org/el10/x86_64/stable/
enabled=1
gpgcheck=1
repo_gpgcheck=1
gpgkey=https://nodejs.eliware.org/keys/RPM-GPG-KEY-ELIWARE-NODEJS
EOF
sudo dnf install eliware-node26
```

The RPM provides `node`, `npm`, and `npx`. It replaces CentOS AppStream `nodejs26` during installation.
The package installs Node.js under `/opt/nodejs/26/<version>/` and links `/opt/nodejs/26/current` to the active version.

Check the installed versions:

```sh
node --version
npm --version
npx --version
```

Update the package with `sudo dnf upgrade eliware-node26`. The RPM owns the bundled npm version.
Keep global npm updates and package data under `/var/lib/eliware/nodejs26/global`.

It adds that directory's `bin` folder and npm prefix through `/etc/profile.d/eliware-nodejs26.sh`.
Run `npm -g install npm@latest` to update npm without changing RPM-owned files.
Run `npm link` from a local package repository to add its commands to the global prefix.

## Use the runtime image

Pull `latest`, a tag that follows the newest published stable Node.js 26 image:

```sh
docker pull ghcr.io/eliware/centos10-node26:latest
docker run --rm ghcr.io/eliware/centos10-node26:latest node --version
```

Use a version tag to select a Node.js release, such as `ghcr.io/eliware/centos10-node26:26.13.1`.
The `latest` tag follows the newest published stable Node.js 26 image.
The conductor can update a version tag when npm or the CentOS base image changes.
Use the image digest for an immutable image reference.
Use this image in a Dockerfile with `FROM ghcr.io/eliware/centos10-node26:latest`.

## Build the runtime image

Build and smoke-check the local image from the active local repository generation. The matching RPM
is copied into the image build context, checked against the catalog checksum and signing key, and
installed directly. The build does not contact the production repository HTTP server.
The image build reads the source checksum from the published local catalog. It does not require the
source archive cache. The build resolves the CentOS tag to a digest and uses that digest as its base.

```sh
npm run release:image -- --version 26.x.y
```

Add `--push` to publish the versioned image and update the `latest` tag in GHCR. The build checks
Node.js, npm, and npx before it pushes both tags. Both tags point to the same image digest.
Use a digest reference to keep the image fixed.
The command writes image details to `artifacts/images/<version>/image.json`.

## Prepare the CronJob

Keep the CronJob suspended until the deployment owner approves a scheduled run.
The default command runs the preflight and then starts a wet run automatically.

1. Use the versioned packaging image and record its digest.
2. Provide a writable Git checkout at `NODEJS_REPOSITORY_ROOT`.
3. Verify that `metadata/catalog.json` and `metadata/active-generation.json` identify the same active generation.
4. Preserve the checkout and conductor state across pod replacements.
5. Provide writable storage for temporary files, artifacts, and logs.
6. Configure the publication Lease. Configure BuildKit worker Leases only when you select BuildKit.
7. For a dry check, override the command with `node bin/conductor.mjs --dry-run`.
8. Check the plan and the saved run ID before you allow a wet run.

The dry check reads upstream metadata and acquires the publication Lease.
It makes read requests to Node.js, npm, and the CentOS image registry.
It does not test signing or write access to Git, the image registry, or Discord.

Before a wet run, verify signing access, Git authentication, registry access, and all Discord webhooks.
Keep secrets outside Git and the build context.

## Start after an interruption

1. Stop new runs.
2. Match the Lease holder to the run ID in the logs and `last-run.json`.
3. Inspect the Git remote, active generation, registry digests, and worker status.
4. Verify that the previous pod and all remote operations have stopped.
5. If a Lease belongs to the stopped run, remove only that holder.
6. Preserve the checkout and conductor state.
7. Repeat the dry check before an approved retry.

A no-update run can keep `last-run.json` at `upstream-check` during image promotion.
A missing log cannot show that a remote operation stopped.
Check the saved run state and active repository generation before you retry a wet run.

## Use BuildKit for image builds

Set `NODEJS_IMAGE_BACKEND=buildkit` to select BuildKit. The default backend uses Docker.
The image launcher uses `skopeo` to resolve the CentOS digest without a Docker socket.
Install `buildctl` and `skopeo` in the environment that runs the conductor.

The worker pool supplies `BUILDKIT_HOST` for each build. The connection helper requires a host.
Set `BUILDKIT_TLS_CA`, `BUILDKIT_TLS_CERT`, and `BUILDKIT_TLS_KEY` to the certificate file paths.
Use existing registry credentials through the client credential stores.
Keep credential files outside the build context.

The backend claims one of three BuildKit worker Leases in the `arc-build` namespace.
It renews the Lease every 15 seconds and sets a 90-second expiry.
The Kubernetes account needs permission to read and update those Leases.
The backend reads the token and CA from `/var/run/secrets/kubernetes.io/serviceaccount`.

If a build fails while renewal works, the backend releases the Lease.
If renewal fails, the backend stops the build and leaves the Lease until it expires.
Before you remove an expired reservation, verify that the previous build and export have stopped.
The backend checks all workers 13 times with five-second pauses between rounds.

The Dockerfile checks Node.js, npm, and npx inside the image during each backend build.
The conductor compares the published digest with the registry digest. It updates `latest` from
the verified digest after the repository push.

BuildKit exports an unpublished image to temporary storage when you omit `--push`.
The command removes that temporary output after the build. The image record contains metadata only.

Do not enable scheduled runs until publication locking and isolated validation pass.

## Store conductor state

Set `NODEJS_CONDUCTOR_STATE_ROOT` to a directory on durable storage for run state.
Set `NODEJS_CONDUCTOR_LOG_ROOT` to an absolute directory for command logs.
If you omit that variable, logs use `artifacts/logs` in the conductor checkout.
Keep the repository checkout and build artifacts on storage that matches the workload needs.

## Lock Kubernetes publication

Set `NODEJS_PUBLICATION_LEASE` to the name of a dedicated Kubernetes Lease.
Set `NODEJS_PUBLICATION_NAMESPACE` to the namespace that contains the Lease.
The Kubernetes account needs permission to read and update that Lease.
All writers must use the same Lease.

The lock uses the Kubernetes resource version to prevent concurrent claims.
The conductor refuses to start in Kubernetes without a publication Lease.
The publication Lease expires 90 seconds after its last renewal. A remote operation can continue after the client stops.

If a run stops before it releases the lock, verify that no writer or remote operation remains active.
After that verification, remove the holder from the Lease before you start a run.

Publish an image record after the repository has published the matching Node.js release:

```sh
npm run release:record-image -- artifacts/images/<version>/image.json
```

Set `NODEJS_SIGNING_KEY` and, when needed, `NODEJS_GNUPGHOME` before this command.
The image record must include a passed runtime check and a registry digest.

The RPM record is written to `artifacts/rpms/<version>/`. Repository candidates are written to `artifacts/repositories/`.

## Troubleshooting

Check network access to `nodejs.org`, npm, and the container registry when discovery, downloads, or image publication fail.
Check the configured GnuPG home, private key, and fingerprint when signing fails.
Check Docker access and GHCR login when an image build or push fails.
Check the systemd environment file and webhook value when a wet conductor run fails during preflight.

If activation rollback fails, keep the generation directory.
Inspect the repository pointers before you start recovery.
A pointer may refer to that generation.

## Security

Keep signing keys, webhook URLs, registry credentials, and runtime state outside Git.
Keep published repository files read-only for the Node.js HTTP application.
