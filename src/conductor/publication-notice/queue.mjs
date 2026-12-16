const digestPattern = /^sha256:[a-f0-9]{64}$/;

export default function publicationQueue({ route, run, fs, imageRepository }) {
  const gh = (args, input) =>
    run("gh", args, { encoding: "utf8", input, maxBuffer: 32 * 1024 * 1024 });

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

  return send;
}
