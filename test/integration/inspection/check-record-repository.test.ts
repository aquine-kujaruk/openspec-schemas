import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { CheckRecordAdapter } from "../../../factory/inspection/infrastructure/adapters/check-record.adapter.ts";
import { CheckRecordRepositoryImplementation } from "../../../factory/inspection/infrastructure/repository-implementations/check-record.repository-implementation.ts";

const repository = () => {
  const root = mkdtempSync(join(tmpdir(), "check-record-"));
  onTestFinished(() => rmSync(root, { force: true, recursive: true }));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, stdio: "pipe" }).toString().trim();
  git("init", "-q");
  writeFileSync(join(root, "a.txt"), "a\n");
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@e", "commit", "-qm", "a");

  return { root, git, records: new CheckRecordRepositoryImplementation(new CheckRecordAdapter(root)) };
};

it("saves a record per product and reads it back", async () => {
  const { git, records } = repository();
  const revision = await records.readRevision();

  expect(revision.commit).toBe(git("rev-parse", "HEAD"));
  expect(await records.findLastRecord("api")).toBeUndefined();

  await records.saveRecord({ product: "api", scope: ["--workstream", "modules"], exitStatus: 1, ...revision, recordedAt: "2026-12-14T13:00:00Z" });

  expect(await records.findLastRecord("api")).toMatchObject({ exitStatus: 1, scope: ["--workstream", "modules"], commit: revision.commit });
  expect(await records.findLastRecord("web")).toBeUndefined();
});

it("fingerprints the working tree, so an edit or a new file changes it", async () => {
  const { root, records } = repository();
  const before = await records.readRevision();

  writeFileSync(join(root, "a.txt"), "b\n");
  const edited = await records.readRevision();
  writeFileSync(join(root, "new.txt"), "n\n");
  const added = await records.readRevision();

  expect(new Set([before.tree, edited.tree, added.tree]).size).toBe(3);
  expect(edited.commit).toBe(before.commit);
});
