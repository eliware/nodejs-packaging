import { expect, jest, test } from "@jest/globals";
import writeBuildkitContext from "../../../src/image/buildkit/context.mjs";

test("writes the RPM and public key into the build context", async () => {
  const write = jest.fn().mockResolvedValue(undefined);
  await writeBuildkitContext("/context", "rpm data", "key data", write);
  expect(write.mock.calls).toEqual([
    ["/context/eliware-node26.rpm", "rpm data"],
    ["/context/RPM-GPG-KEY-ELIWARE-NODEJS", "key data"],
  ]);
});
