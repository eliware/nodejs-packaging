import { expect, test } from "@jest/globals";
import createResponseUrlValidator from "../../../src/prepare/download/response-url.mjs";

test("validates the initial URL and the final response URL", () => {
  const validateResponseUrl = createResponseUrlValidator("https://nodejs.org/file", ["nodejs.org"]);
  expect(validateResponseUrl("https://nodejs.org/redirected-file").hostname).toBe("nodejs.org");
  expect(() => validateResponseUrl("https://evil.test/file")).toThrow("trusted HTTPS hosts");
  expect(() => createResponseUrlValidator("http://nodejs.org/file", ["nodejs.org"])).toThrow(
    "trusted HTTPS hosts",
  );
});
