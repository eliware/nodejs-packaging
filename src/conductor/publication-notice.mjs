import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import loadLocalRelease from "../repository/local-release.mjs";
import publicationQueue from "./publication-notice/queue.mjs";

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
  const send = publicationQueue({ route, run, fs, imageRepository });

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
