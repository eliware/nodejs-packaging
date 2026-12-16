import { expect, jest, test } from "@jest/globals";
import publicationQueue from "../../../src/conductor/publication-notice/queue.mjs";

const image = {
  repository: "registry/base",
  tag: "26.15.0",
  digest: "sha256:" + "a".repeat(64),
  validation: "passed",
};

function fixture(route = "private/queue") {
  const fs = { rename: jest.fn() };
  const run = jest.fn((command, args) =>
    args[1] === "repos/private/queue"
      ? JSON.stringify({ private: true })
      : JSON.stringify([
          [{ pull_request: {}, body: "<!-- nodejs-base-digest:" + image.digest + " -->" }],
        ]),
  );
  const send = publicationQueue({ route, run, fs, imageRepository: image.repository });
  return { send, run, fs };
}

test("rejects invalid records before accessing the queue", async () => {
  const { send, run } = fixture();
  await expect(send("file", { ...image, tag: "other" }, image)).rejects.toThrow(
    "Invalid publication record",
  );
  expect(run).not.toHaveBeenCalled();
});

test("rejects an invalid private route", async () => {
  const { send, run } = fixture("invalid");
  await expect(send("file", image, image)).rejects.toThrow("Private queue route is unavailable");
  expect(run).not.toHaveBeenCalled();
});

test("ignores pull request markers when checking for duplicate issues", async () => {
  const { send, run, fs } = fixture();
  await send("file", image, image);
  expect(run).toHaveBeenCalledWith(
    "gh",
    expect.arrayContaining(["issue", "create"]),
    expect.objectContaining({ input: expect.stringContaining(image.digest) }),
  );
  expect(fs.rename).toHaveBeenCalledWith("file", "file.sent");
});
