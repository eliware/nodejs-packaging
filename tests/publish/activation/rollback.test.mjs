import { expect, jest, test } from "@jest/globals";
import rollbackActivation from "../../../src/publish/activation/rollback.mjs";

test("rethrows the activation error after a successful restore", async () => {
  const error = new Error("activation failed");
  const snapshot = { restore: jest.fn(async () => []) };
  await expect(rollbackActivation(error, snapshot, {})).rejects.toBe(error);
  expect(error.activationRolledBack).toBe(true);
  expect(snapshot.restore).toHaveBeenCalledWith({});
});

test("marks non-error activation failures after a successful restore", async () => {
  const snapshot = { restore: jest.fn(async () => []) };
  await expect(rollbackActivation("activation failed", snapshot, {})).rejects.toMatchObject({
    message: "activation failed",
    activationRolledBack: true,
  });
});

test("combines activation and restore errors", async () => {
  const error = new Error("activation failed");
  const rollbackError = new Error("restore failed");
  const snapshot = { restore: jest.fn(async () => [rollbackError]) };
  await expect(rollbackActivation(error, snapshot, {})).rejects.toMatchObject({
    message: "generation activation rollback failed",
    errors: [error, rollbackError],
  });
});
