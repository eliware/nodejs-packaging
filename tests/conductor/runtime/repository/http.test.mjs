import { expect, jest, test } from "@jest/globals";
import getJson from "../../../../src/conductor/runtime/repository/http.mjs";

test("fetches uncached JSON with a timeout", async () => {
  const fetchJson = jest.fn(async () => ({ ok: true, json: async () => ({ ready: true }) }));
  await expect(getJson("https://example.test/readyz", fetchJson)).resolves.toEqual({ ready: true });
  expect(fetchJson).toHaveBeenCalledWith(
    "https://example.test/readyz",
    expect.objectContaining({
      cache: "no-store",
      headers: { "cache-control": "no-cache" },
      signal: expect.any(AbortSignal),
    }),
  );
});

test("reports the response status for failed requests", async () => {
  await expect(
    getJson("https://example.test/readyz", async () => ({ ok: false, status: 503 })),
  ).rejects.toThrow("/readyz returned HTTP 503");
});
