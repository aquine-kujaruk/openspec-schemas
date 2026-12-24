import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PREFIX = "factory-tests-";

/** Every fixture of a run lives in one folder, deleted when the run ends. Each project calls it: the first one creates it. */
export default function temporaryFolder(): (() => void) | undefined {
  if (tmpdir().includes(PREFIX)) return undefined;

  const folder = mkdtempSync(join(tmpdir(), PREFIX));
  process.env.TMPDIR = folder;

  return () => rmSync(folder, { recursive: true, force: true });
}
