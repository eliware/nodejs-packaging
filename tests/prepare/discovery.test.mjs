import { expect, jest, test } from "@jest/globals";

const release = jest.fn();
const npm = jest.fn();
jest.unstable_mockModule("../../src/discover/release.mjs", () => ({ default: release }));
jest.unstable_mockModule("../../src/discover/npm.mjs", () => ({ default: npm }));
const { default: selectReleaseDiscovery } = await import("../../src/prepare/discovery.mjs");

test("selects injected release discovery functions", () => {
  const discoverRelease = jest.fn();
  const discoverNpm = jest.fn();
  expect(
    selectReleaseDiscovery({
      discoverLatestRelease: discoverRelease,
      discoverLatestNpm: discoverNpm,
    }),
  ).toEqual({ release: discoverRelease, npm: discoverNpm });
});

test("selects default release discovery functions", () => {
  expect(selectReleaseDiscovery()).toEqual({ release: expect.any(Function), npm });
});
