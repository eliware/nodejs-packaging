import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import loadLocalRelease from "../repository/local-release.mjs";

const imageRepository = "ghcr.io/eliware/centos10-node26";
const digestPattern = /^sha256:[a-f0-9]{64}$/;

export default function publicationNotice({
  stateRoot,
  route = process.env.NODEJS_PUBLICATION_QUEUE_REPO,
  run = execFileSync,
  fs = { mkdir, readFile, readdir, rename, writeFile },
  loadRelease = loadLocalRelease,
}) {
  const directory = path.join(stateRoot, "publication-notices");
  const gh = (args, input) =>
    run("gh", args, { encoding: "utf8", input, maxBuffer: 32 * 1024 * 1024 });

  async function stage(image, previousDigest) {
    if (
      image.repository !== imageRepository ||
      image.published !== true ||
      image.validation !== "passed" ||
      !digestPattern.test(image.digest || "") ||
      !/^26\.\d+\.\d+$/.test(image.tag || "") ||
      image.source_release !== image.tag ||
      !digestPattern.test(previousDigest || "") ||
      image.digest === previousDigest
    )
      return;
    await fs.mkdir(directory, { recursive: true, mode: 0o700 });
    const file = path.join(directory, image.digest.slice(7) + ".json");
    await fs.writeFile(file + ".tmp", JSON.stringify({ tag: image.tag, digest: image.digest }), {
      mode: 0o600,
    });
    await fs.rename(file + ".tmp", file);
  }

  async function send(file, image, notice) {
    const { tag } = notice;
    if (
      image.repository !== imageRepository ||
      image.tag !== tag ||
      image.validation !== "passed" ||
      !digestPattern.test(image.digest)
    )
      throw new Error("Invalid publication record");
    if (!route || !/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(route))
      throw new Error("Private queue route is unavailable");
    const repo = JSON.parse(gh(["api", "repos/" + route]));
    if (repo.private !== true) throw new Error("Queue must be private");
    const marker = "<!-- nodejs-base-digest:" + image.digest + " -->";
    const pages = JSON.parse(
      gh(["api", "repos/" + route + "/issues?state=all&per_page=100", "--paginate", "--slurp"]),
    );
    const exists = pages
      .flat()
      .some((issue) => !issue.pull_request && issue.body?.includes(marker));
    if (!exists) {
      const body = [
        marker,
        "",
        "Verify this publication against the trusted local release catalog before scheduling work.",
        "",
        "- Image: " + imageRepository + ":" + tag,
        "- Digest: " + image.digest,
        "- Source release: " + tag,
      ].join("\n");
      gh(
        [
          "issue",
          "create",
          "--repo",
          route,
          "--title",
          "Review Node.js base " + image.digest,
          "--body-file",
          "-",
        ],
        body,
      );
    }
    await fs.rename(file, file + ".sent");
  }

  async function deliver(repositoryRoot, tag) {
    try {
      const files = await fs.readdir(directory);
      if (!files.some((name) => /^[a-f0-9]{64}\.json$/.test(name))) return;
      const { catalog, publishedRelease } = await loadRelease(repositoryRoot, tag);
      const images = [...(catalog.images || []), publishedRelease.image].filter(Boolean);
      for (const name of files.filter((entry) => /^[a-f0-9]{64}\.json$/.test(entry))) {
        try {
          const file = path.join(directory, name);
          const notice = JSON.parse(await fs.readFile(file, "utf8"));
          const image = images.find(
            (entry) => entry.digest === notice.digest && entry.tag === notice.tag,
          );
          if (!image || name !== notice.digest.slice(7) + ".json")
            throw new Error("Publication not verified");
          await send(file, image, notice);
        } catch {
          console.warn(
            "[conductor] publication notice remains pending. Check private queue access and state",
          );
        }
      }
    } catch (error) {
      if (error.code !== "ENOENT")
        console.warn(
          "[conductor] publication notice remains pending. Check private queue access and state",
        );
    }
  }

  return { stage, deliver };
}
