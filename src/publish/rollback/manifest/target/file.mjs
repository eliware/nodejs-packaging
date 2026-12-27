export default async function validateManifestFile(file, relative, getLstat) {
  const info = await getLstat(file);
  if (!info.isFile()) throw new Error(`generation file is not a regular file: ${relative}`);
  return info;
}
