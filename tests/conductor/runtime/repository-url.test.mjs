import { expect, test } from "@jest/globals";
import validateConductorRepositoryUrl from "../../../src/conductor/runtime/repository-url.mjs";

test("accepts HTTPS for dry runs and only the production endpoint for wet runs", () => {
  expect(() => validateConductorRepositoryUrl("https://repo.example.test", true)).not.toThrow();
  expect(() => validateConductorRepositoryUrl("https://nodejs.eliware.org", false)).not.toThrow();
});

test.each([
  ["http://repo.example.test", true, "NODEJS_REPOSITORY_URL must use HTTPS"],
  ["https://repo.example.test", false, "wet runs require the production Node.js service URL"],
  ["https://nodejs.eliware.org/path", false, "wet runs require the production Node.js service URL"],
  ["https://nodejs.eliware.org?x=1", false, "wet runs require the production Node.js service URL"],
])("rejects repository URL %s", (url, dryRun, message) => {
  expect(() => validateConductorRepositoryUrl(url, dryRun)).toThrow(message);
});
