import { expect, test } from "@jest/globals";
import validateRpmBuildHost from "../../src/rpm/build-host.mjs";

test("accepts a CentOS Stream 10 x86_64 build host", () => {
  expect(() => validateRpmBuildHost('ID="centos"\nVERSION_ID="10"\n', "x64")).not.toThrow();
});

test("rejects unsupported operating systems and architectures", () => {
  expect(() => validateRpmBuildHost("ID=ubuntu\nVERSION_ID=24\n", "x64")).toThrow(
    "CentOS Stream 10 host",
  );
  expect(() => validateRpmBuildHost('ID="centos"\nVERSION_ID="10"\n', "arm64")).toThrow(
    "x86_64 host",
  );
});
