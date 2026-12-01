export default function validateImageReleaseMatch(image, catalog) {
  if (catalog.stable?.latest?.node_version !== image.source_release)
    throw new Error("image release does not match the published stable RPM");
}
