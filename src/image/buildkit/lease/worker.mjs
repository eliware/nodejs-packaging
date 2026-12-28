function expired(spec) {
  const timestamp = Date.parse(spec?.renewTime || spec?.acquireTime || "");
  return (
    Number.isFinite(timestamp) &&
    Number.isFinite(spec?.leaseDurationSeconds) &&
    spec.leaseDurationSeconds > 0 &&
    Date.now() >= timestamp + spec.leaseDurationSeconds * 1000
  );
}

export default function updateWorkerLease(lease, holder, action, request) {
  const spec = (lease.spec ??= {});
  if (action === "claim" ? spec.holderIdentity && !expired(spec) : spec.holderIdentity !== holder)
    return false;
  const time = new Date().toISOString().replace("Z", "000Z");
  if (action === "claim") spec.acquireTime = time;
  spec.holderIdentity = action === "release" ? "" : holder;
  spec.renewTime = time;
  spec.leaseDurationSeconds = 90;
  return Boolean(request("PUT", lease));
}
