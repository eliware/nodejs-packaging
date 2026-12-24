export default function validateImageReleaseMatch(image, catalog) {
  const release = catalog.stable?.latest;
  if (
    release?.node_version !== image.source_release ||
    release.package?.sha256 !== image.rpm_sha256 ||
    release.generation_id !== image.repository_generation
  )
    throw new Error("image inputs do not match the published stable RPM generation");
}
