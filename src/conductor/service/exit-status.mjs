export default function setServiceExitStatus(succeeded) {
  if (!succeeded) process.exitCode = 1;
}
