import path from "node:path";
import { expect, test } from "@jest/globals";
import createActivationPlan from "../../../src/publish/activation/plan.mjs";

test("builds activation pointer and file destinations", () => {
  const repositoryRoot = "/repository";
  const generationRoot = "/repository/.generations/run";
  const plan = createActivationPlan({
    repositoryRoot,
    generationRoot,
    rootFiles: [{ destination: "nodejs26.repo" }],
  });
  expect(plan.pointers).toHaveLength(4);
  expect(plan.destinations).toContain(path.join(repositoryRoot, "nodejs26.repo"));
  expect(plan.destinations).toContain(path.join(repositoryRoot, "metadata/catalog.json"));
  expect(plan.metadataFiles).toContain("release-manifest.json.asc");
});

test("allows an activation plan without extra root files", () => {
  expect(
    createActivationPlan({ repositoryRoot: "/repository", generationRoot: "/generation" })
      .destinations,
  ).not.toContain(path.join("/repository", "undefined"));
});
