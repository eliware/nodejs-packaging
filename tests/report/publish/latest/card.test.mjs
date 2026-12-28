import { expect, jest, test } from "@jest/globals";
import updateLatestCard from "../../../../src/report/publish/latest/card.mjs";

test("copies the latest card into the metadata directory", async () => {
  const mkdir = jest.fn();
  const copyFile = jest.fn();
  await updateLatestCard("/run/card.png", "/repository", { mkdir, copyFile });
  expect(mkdir).toHaveBeenCalledWith("/repository/metadata", { recursive: true });
  expect(copyFile).toHaveBeenCalledWith(
    "/run/card.png",
    "/repository/metadata/latest-release-card.png",
  );
});
