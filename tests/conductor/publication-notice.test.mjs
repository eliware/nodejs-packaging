import { expect, jest, test } from "@jest/globals";
import publicationNotice from "../../src/conductor/publication-notice.mjs";

const digest = "sha256:" + "a".repeat(64);
const previous = "sha256:" + "b".repeat(64);
const image = {
  repository: "ghcr.io/eliware/centos10-node26",
  tag: "26.15.0",
  source_release: "26.15.0",
  digest,
  published: true,
  validation: "passed",
};

test("constructs the default service without activating it", () => {
  expect(publicationNotice({ stateRoot: "/state" }).deliver).toEqual(expect.any(Function));
});

function fixture(overrides = {}) {
  const files = new Map();
  const fs = {
    mkdir: jest.fn(),
    writeFile: async (file, value) => files.set(file, value),
    rename: async (from, to) => {
      files.set(to, files.get(from));
      files.delete(from);
    },
    readdir: async (dir) =>
      [...files.keys()]
        .filter((key) => key.startsWith(dir))
        .map((key) => key.split(/[\\/]/).at(-1)),
    readFile: async (file) => files.get(file),
  };
  const run = jest.fn((command, args) => {
    if (args[1] === "repos/private/queue") return JSON.stringify({ private: true });
    if (args[0] === "api") return "[]";
    return "created";
  });
  const loadRelease = async () => ({ catalog: { images: [image] }, publishedRelease: { image } });
  const notice = publicationNotice({
    stateRoot: "/state",
    route: "private/queue",
    fs,
    run,
    loadRelease,
    ...overrides,
  });
  return { notice, files, fs, run };
}

test("stages only a verified change with an established baseline", async () => {
  const { notice, files } = fixture();
  await notice.stage(image, digest);
  await notice.stage(image, null);
  await notice.stage({ ...image, published: false }, previous);
  expect(files.size).toBe(0);
  await notice.stage(image, previous);
  expect(files.size).toBe(1);
});

test("retries a failed create and deduplicates an existing closed issue", async () => {
  const { notice, files, run } = fixture();
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  await notice.stage(image, previous);
  run.mockImplementationOnce(() => {
    throw new Error("offline");
  });
  await notice.deliver("/repo", image.tag);
  expect(files.size).toBe(1);
  run.mockImplementation((command, args) => {
    if (args[1] === "repos/private/queue") return JSON.stringify({ private: true });
    return JSON.stringify([[{ body: "<!-- nodejs-base-digest:" + digest + " -->" }]]);
  });
  await notice.deliver("/repo", image.tag);
  expect([...files.keys()][0]).toMatch(/\.sent$/);
  expect(run.mock.calls.some(([, args]) => args[0] === "issue")).toBe(false);
  warn.mockRestore();
});

test("creates one private notice and records delivery", async () => {
  const { notice, files, run } = fixture();
  await notice.stage(image, previous);
  await notice.deliver("/repo", image.tag);
  expect(run).toHaveBeenCalledWith(
    "gh",
    expect.arrayContaining(["issue", "create"]),
    expect.objectContaining({ input: expect.stringContaining(digest) }),
  );
  expect([...files.keys()][0]).toMatch(/\.sent$/);
  await notice.deliver("/repo", image.tag);
  expect(run.mock.calls.filter(([, args]) => args[0] === "issue")).toHaveLength(1);
});

test("rejects invalid or unchanged candidates", async () => {
  const { notice, files } = fixture();
  for (const candidate of [
    { ...image, repository: "other" },
    { ...image, validation: "failed" },
    { ...image, digest: "" },
    { ...image, tag: "" },
    { ...image, source_release: "other" },
  ])
    await notice.stage(candidate, previous);
  await notice.stage(image, digest);
  expect(files.size).toBe(0);
});

test("retains notices when routing or records are invalid", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const { notice, fs, files, run } = fixture();
  await notice.stage(image, previous);
  run.mockImplementation(() => JSON.stringify({ private: false }));
  await notice.deliver("/repo", image.tag);
  expect(files.size).toBe(1);
  fs.readFile = async () => JSON.stringify({ tag: "wrong", digest });
  await notice.deliver("/repo", image.tag);
  expect(files.size).toBe(1);
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

test("rejects public routes and untrusted image records", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const badImage = { ...image, repository: "other" };
  for (const overrides of [
    { route: "" },
    { loadRelease: async () => ({ catalog: { images: [badImage] }, publishedRelease: {} }) },
  ]) {
    const { notice, files } = fixture(overrides);
    await notice.stage(image, previous);
    await notice.deliver("/repo", image.tag);
    expect(files.size).toBe(1);
  }
  const { notice, fs } = fixture();
  fs.readdir = async () => {
    throw Object.assign(new Error("missing"), { code: "ENOENT" });
  };
  await notice.deliver("/repo", image.tag);
  warn.mockRestore();
});

test("handles catalogs without image history", async () => {
  const { notice, files } = fixture({
    loadRelease: async () => ({ catalog: {}, publishedRelease: { image } }),
  });
  await notice.stage(image, previous);
  await notice.deliver("/repo", image.tag);
  expect([...files.keys()][0]).toMatch(/\.sent$/);
});

test("a malformed notice does not block a valid notice", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const { notice, files, run } = fixture();
  await notice.stage(image, previous);
  files.set("/state/publication-notices/" + "c".repeat(64) + ".json", "{");
  await notice.deliver("/repo", image.tag);
  expect(run.mock.calls.filter(([, args]) => args[0] === "issue")).toHaveLength(1);
  expect([...files.keys()].some((key) => key.endsWith(".sent"))).toBe(true);
  warn.mockRestore();
});

test("reports an unavailable state directory without exposing its error", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const { notice, fs } = fixture();
  fs.readdir = async () => {
    throw new Error("unavailable");
  };
  await notice.deliver("/repo", image.tag);
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

test("retries after a create failure without duplicating a remote issue", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const { notice, files, run } = fixture();
  await notice.stage(image, previous);
  const original = run.getMockImplementation();
  run.mockImplementation((command, args) => {
    if (args[0] === "issue") throw new Error("response lost");
    return original(command, args);
  });
  await notice.deliver("/repo", image.tag);
  expect([...files.keys()][0]).toMatch(/\.json$/);
  run.mockImplementation((command, args) =>
    args[1] === "repos/private/queue"
      ? JSON.stringify({ private: true })
      : JSON.stringify([[{ body: "<!-- nodejs-base-digest:" + digest + " -->" }]]),
  );
  await notice.deliver("/repo", image.tag);
  expect([...files.keys()][0]).toMatch(/\.sent$/);
  expect(run.mock.calls.filter(([, args]) => args[0] === "issue")).toHaveLength(1);
  warn.mockRestore();
});

test("deduplicates after delivery succeeds but the local receipt fails", async () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const { notice, files, fs, run } = fixture();
  const rename = fs.rename;
  let created = false;
  await notice.stage(image, previous);
  fs.rename = async () => {
    throw new Error("receipt unavailable");
  };
  run.mockImplementation((_command, args) => {
    if (args[1] === "repos/private/queue") return JSON.stringify({ private: true });
    if (args[0] === "issue") {
      created = true;
      return "created";
    }
    return JSON.stringify(
      created ? [[{ body: "<!-- nodejs-base-digest:" + digest + " -->" }]] : [],
    );
  });
  try {
    await notice.deliver("/repo", image.tag);
    expect(created).toBe(true);
    expect([...files.keys()][0]).toMatch(/\.json$/);
    fs.rename = rename;
    await notice.deliver("/repo", image.tag);
    expect([...files.keys()][0]).toMatch(/\.sent$/);
    expect(run.mock.calls.filter(([, args]) => args[0] === "issue")).toHaveLength(1);
  } finally {
    warn.mockRestore();
  }
});
