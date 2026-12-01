export default function writePrepareReleaseOutput(
  record,
  write = (text) => process.stdout.write(text),
) {
  write(`${JSON.stringify(record, null, 2)}\n`);
}
