export default function validateRpmBuildHost(osRelease, architecture) {
  if (!/^ID="?centos"?$/m.test(osRelease) || !/^VERSION_ID="?10/m.test(osRelease))
    throw new Error("run RPM packaging on a CentOS Stream 10 host");
  if (architecture !== "x64") throw new Error("run RPM packaging on an x86_64 host");
}
