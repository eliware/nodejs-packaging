import { expect, jest, test } from "@jest/globals";
import writeReleaseResult from "../../../src/publish/release/result.mjs";

test("writes the publication result as formatted JSON", () => {
  const write = jest.fn();
  writeReleaseResult(
    {
      generationId: "generation-1",
      repositoryRoot: "/repository",
      rpmSha256: "abc",
      keyFingerprint: "key-1",
    },
    write,
  );
  expect(write).toHaveBeenCalledWith(
    `${JSON.stringify(
      {
        generation: "generation-1",
        repository: "/repository",
        rpm_sha256: "abc",
        signing_key: "key-1",
      },
      null,
      2,
    )}\n`,
  );
});
