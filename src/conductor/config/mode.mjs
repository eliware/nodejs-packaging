export default function parseConductorMode(argv) {
  const mode = argv[0];
  if (!new Set(["--dry-run", "--wet-run"]).has(mode))
    throw new Error("choose exactly one conductor mode: --dry-run or --wet-run");
  return { dryRun: mode === "--dry-run" };
}
