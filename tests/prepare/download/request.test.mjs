import { expect, jest, test } from "@jest/globals";

const { default: requestDownload } = await import("../../../src/prepare/download/request.mjs");

test("requests a trusted HTTPS URL and validates the response URL", async () => {
  const fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    url: "https://nodejs.org/archive.tar.xz",
    body: Buffer.from("archive"),
  }));
  const response = await requestDownload(
    "https://nodejs.org/archive.tar.xz",
    ["nodejs.org"],
    fetch,
  );
  expect(response.status).toBe(200);
  expect(fetch).toHaveBeenCalledWith(
    "https://nodejs.org/archive.tar.xz",
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  );
});
