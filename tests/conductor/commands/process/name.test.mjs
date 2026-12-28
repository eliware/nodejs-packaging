import { expect, test } from "@jest/globals";
import processFailureName from "../../../../src/conductor/commands/process/name.mjs";

test("uses the configured name or command basename", () => {
  expect(processFailureName("/usr/bin/tool")).toBe("tool");
  expect(processFailureName("tool", "package build")).toBe("package build");
});
