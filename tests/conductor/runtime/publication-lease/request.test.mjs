import { expect, jest, test } from "@jest/globals";
import createPublicationLeaseRequest from "../../../../src/conductor/runtime/publication-lease/request.mjs";

test("builds authenticated Lease requests and validates responses", () => {
  const execute = jest.fn().mockReturnValue('{"metadata":{"resourceVersion":"1"}}\n200');
  const read = jest.fn().mockReturnValue("token\n");
  const request = createPublicationLeaseRequest({
    namespace: "packaging",
    name: "publication",
    execute,
    read,
  });
  expect(request("GET").metadata.resourceVersion).toBe("1");
  expect(execute.mock.calls[0][1]).toContain(
    "https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/packaging/leases/publication",
  );
  expect(execute.mock.calls[0][2].input).toBe("Authorization: Bearer token\n");
  execute.mockReturnValueOnce("{}\n403");
  expect(() => request("GET")).toThrow("API status 403");
  execute.mockReturnValueOnce("{}\n409");
  expect(request("GET")).toBeNull();
});

test("sends Lease updates with the resource version", () => {
  const execute = jest.fn().mockReturnValue('{"metadata":{"resourceVersion":"2"}}\n200');
  const request = createPublicationLeaseRequest({
    namespace: "packaging",
    name: "publication",
    execute,
    read: () => "token",
  });
  request("PUT", { metadata: { resourceVersion: "1" } });
  expect(execute.mock.calls[0][1]).toContain('{"metadata":{"resourceVersion":"1"}}');
});
