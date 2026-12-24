import { expect, jest, test } from "@jest/globals";
import createLeaseClient from "../../src/kubernetes/lease-client.mjs";

test("sends authenticated requests and parses Lease responses", () => {
  expect(
    createLeaseClient({ url: "https://kubernetes.test/lease", apiName: "Lease" }),
  ).toBeInstanceOf(Function);
  const execute = jest.fn().mockReturnValue('{"metadata":{"resourceVersion":"1"}}\n200');
  const read = jest.fn().mockReturnValue("token\n");
  const request = createLeaseClient({
    url: "https://kubernetes.test/lease",
    apiName: "Lease",
    execute,
    read,
  });
  expect(request("GET").metadata.resourceVersion).toBe("1");
  expect(execute.mock.calls[0][2].input).toBe("Authorization: Bearer token\n");
  execute.mockReturnValueOnce("{}\n409");
  expect(request("PUT", { spec: {} })).toBeNull();
  execute.mockReturnValueOnce("{}\n403");
  expect(() => request("GET")).toThrow("Lease API status 403");
});
