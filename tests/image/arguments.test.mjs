import { expect, test } from "@jest/globals";
import parseImageArguments from "../../src/image/arguments.mjs";

test("parses a valid Node.js 26 image version and publication flags", () => {
  const parsed = parseImageArguments(["--version", "26.13.1", "--push", "--defer-latest"]);
  expect(parsed.version).toBe("26.13.1");
  expect(parsed.pushImage).toBe(true);
  expect(parsed.args.has("defer-latest")).toBe(true);
});

test.each(["25.0.0", "", undefined])("rejects invalid image version %s", (version) => {
  const argv = version === undefined ? [] : ["--version", version];
  expect(() => parseImageArguments(argv)).toThrow(
    "pass a stable Node.js 26 version with --version",
  );
});
