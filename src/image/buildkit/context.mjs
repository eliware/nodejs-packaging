import { writeFile } from "node:fs/promises";
import path from "node:path";

export default async function writeBuildkitContext(
  context,
  rpmData,
  publicKeyData,
  write = writeFile,
) {
  await write(path.join(context, "eliware-node26.rpm"), rpmData);
  await write(path.join(context, "RPM-GPG-KEY-ELIWARE-NODEJS"), publicKeyData);
}
