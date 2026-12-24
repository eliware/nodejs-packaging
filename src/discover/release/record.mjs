export default function createReleaseRecord(release) {
  const version = release.version.slice(1);
  const directory = `https://nodejs.org/dist/${release.version}/`;
  return {
    metadata_version: "0.1.0",
    schema: 1,
    node_version: version,
    released: release.date,
    source: {
      file: `node-v${version}-linux-x64.tar.xz`,
      url: `${directory}node-v${version}-linux-x64.tar.xz`,
      checksums_file: "SHASUMS256.txt",
      checksums_url: `${directory}SHASUMS256.txt`,
      signature_file: "SHASUMS256.txt.sig",
      signature_url: `${directory}SHASUMS256.txt.sig`,
    },
  };
}
