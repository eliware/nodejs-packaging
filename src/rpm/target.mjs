export default function validateRpmTarget(target) {
  if (target?.architecture !== "x86_64" || target?.version !== "10")
    throw new Error("release input does not target CentOS Stream 10 x86_64");
  return target;
}
