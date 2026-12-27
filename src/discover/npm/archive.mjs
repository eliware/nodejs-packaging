export default function validateNpmArchive(dist) {
  const tarball = new URL(dist?.tarball || "");
  if (tarball.protocol !== "https:" || tarball.hostname !== "registry.npmjs.org")
    throw new Error("npm registry returned an untrusted archive URL");
  if (!/^sha512-[A-Za-z0-9+/]+=*$/.test(dist?.integrity || ""))
    throw new Error("npm registry did not provide a SHA-512 integrity value");
  return { url: tarball.href, integrity: dist.integrity };
}
