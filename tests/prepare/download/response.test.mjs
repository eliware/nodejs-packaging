import { expect, test } from "@jest/globals";
import validateDownloadResponse from "../../../src/prepare/download/response.mjs";

test("accepts successful responses from trusted HTTPS hosts", () => {
  const response = { ok: true, status: 200, url: "https://nodejs.org/file.tar.xz" };
  expect(validateDownloadResponse(response, response.url, ["nodejs.org"])).toBe(response);
});

test("rejects failed responses and redirects to untrusted hosts", () => {
  expect(() =>
    validateDownloadResponse({ ok: false, status: 503 }, "https://nodejs.org/file", ["nodejs.org"]),
  ).toThrow("HTTP 503");
  expect(() =>
    validateDownloadResponse(
      { ok: true, status: 200, url: "https://evil.test/file" },
      "https://nodejs.org/file",
      ["nodejs.org"],
    ),
  ).toThrow("trusted HTTPS hosts");
});
