import { expect, test } from "@jest/globals";
import validateRpmTarget from "../../src/rpm/target.mjs";

test("accepts only the supported EL10 x86_64 target", () => {
  const target = { architecture: "x86_64", version: "10" };
  expect(validateRpmTarget(target)).toBe(target);
  for (const invalid of [
    undefined,
    {},
    { architecture: "aarch64", version: "10" },
    { architecture: "x86_64", version: "9" },
  ])
    expect(() => validateRpmTarget(invalid)).toThrow("does not target CentOS Stream 10 x86_64");
});
