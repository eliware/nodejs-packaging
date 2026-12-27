export default async function validateGenerationRoot(root, getLstat) {
  const info = await getLstat(root);
  if (!info.isDirectory() || info.isSymbolicLink())
    throw new Error("generation root is not a safe directory");
}
