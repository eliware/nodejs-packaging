import { expect, jest, test } from "@jest/globals";
import writePrepareReleaseOutput from "../../src/prepare-release/output.mjs";

test("writes the release record as formatted JSON", () => {
  const write = jest.fn();
  const record = { node_version: "26.13.1", status: "verified" };
  writePrepareReleaseOutput(record, write);
  expect(write).toHaveBeenCalledWith(`${JSON.stringify(record, null, 2)}\n`);
});
