import { execFile, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { expect, it, onTestFinished } from "vitest";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { CheckpointFileAdapter } from "../../infrastructure/adapters/checkpoint-file.adapter.ts";
import type { CheckpointRecordResponse } from "../../infrastructure/adapter-interfaces/checkpoint-file.adapter-interface.ts";

const CHANGE = "add-orders";
const CHECKPOINT = "code-follows-plan";
const ADAPTER = new URL("../../infrastructure/adapters/checkpoint-file.adapter.ts", import.meta.url).href;
const PROJECT = { shipped: [], declared: [], plan: { path: "plan.md", text: "" }, specs: [], procedures: [], screens: [], products: [], phases: [] };

const RECORD: CheckpointRecordResponse = {
  change: CHANGE, checkpoint: CHECKPOINT, basis: { tree: "a1", reads: { plan: "b2" } }, round: 1, passes: { interleaving: [1] }, state: "inspecting",
  cells: [{ cell: "interleaving/pay/twice", answer: "clear", pass: 1, seen: { file: "src/pay.ts", line: 3 } }], findings: [],
};

const temporaryFolder = () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "checkpoint-file-")));
  const state = new FactoryStateAdapter().folderOf(root);

  onTestFinished(() => {
    for (const folder of [root, state]) rmSync(folder, { recursive: true, force: true });
  });

  return { root, state, files: new CheckpointFileAdapter(root, { project: async () => PROJECT }) };
};

/** Starts a process of its own that edits the record `times` times, each while it holds it, and runs `inside` before it writes. */
const writer = (root: string, times: number, inside = "") => {
  const script = [
    `import { CheckpointFileAdapter } from ${JSON.stringify(ADAPTER)};`,
    `const files = new CheckpointFileAdapter(${JSON.stringify(root)}, {});`,
    `for (let time = 0; time < ${times}; time += 1) await files.locked("${CHANGE}", "${CHECKPOINT}", () => {`,
    `  const record = files.read("${CHANGE}", "${CHECKPOINT}");`,
    `  ${inside}`,
    "  files.write({ ...record, round: record.round + 1 });",
    "});",
  ].join("\n");

  return promisify(execFile)(process.execPath, ["--input-type=module", "--eval", script]);
};

it("reads back the record it wrote, outside the project, and none where nothing was written", async () => {
  const { root, state, files } = temporaryFolder();
  expect(files.read(CHANGE, CHECKPOINT)).toBeUndefined();
  files.write(RECORD);
  await files.locked(CHANGE, CHECKPOINT, () => files.write({ ...RECORD, checkpoint: "walk", round: 2 }));
  const evidence = files.evidence(CHANGE, "# Evidence\n");

  expect(files.read(CHANGE, CHECKPOINT)).toEqual(RECORD);
  expect(files.read(CHANGE, "walk")?.round).toBe(2);
  expect(files.read("other", CHECKPOINT)).toBeUndefined();
  expect(readFileSync(evidence, "utf8")).toBe("# Evidence\n");
  expect(evidence.startsWith(`${state}/`)).toBe(true);
  expect(readdirSync(root)).toEqual([]);
  expect(await files.project(CHANGE)).toEqual(PROJECT);
});

it("says which file to delete when a record cannot be read", () => {
  const { state, files } = temporaryFolder();
  files.write(RECORD);
  const path = join(state, CHANGE, "checkpoints", `${CHECKPOINT}.json`);
  writeFileSync(path, "{ cut");

  expect(() => files.read(CHANGE, CHECKPOINT)).toThrow(QualityException);
  expect(() => files.read(CHANGE, CHECKPOINT)).toThrow(path);
});

it("gives a text the id git gives it, the same in two folders", () => {
  const [first, second] = [temporaryFolder(), temporaryFolder()];
  writeFileSync(join(first.root, "plan.md"), "- [ ] Páy\n");
  const { stdout } = spawnSync("git", ["hash-object", "plan.md"], { cwd: first.root, encoding: "utf8" });

  expect(first.files.idOf("- [ ] Páy\n")).toBe(stdout.trim());
  expect(second.files.idOf("- [ ] Páy\n")).toBe(stdout.trim());
  expect(first.files.idOf("- [x] Páy\n")).not.toBe(stdout.trim());
});

it("loses nothing of several processes that write one record at once", async () => {
  const { root, files } = temporaryFolder();
  files.write(RECORD);
  await Promise.all([writer(root, 10), writer(root, 10), writer(root, 10)]);

  expect(files.read(CHANGE, CHECKPOINT)?.round).toBe(31);
}, 60_000);

it("takes the lock of a process that is gone, and leaves it when the work fails", async () => {
  const { root, files } = temporaryFolder();
  files.write(RECORD);
  await expect(writer(root, 1, 'process.kill(process.pid, "SIGKILL");')).rejects.toMatchObject({ signal: "SIGKILL" });
  await expect(files.locked(CHANGE, CHECKPOINT, () => { throw new QualityException("refused"); })).rejects.toThrow("refused");
  await writer(root, 1);

  expect(files.read(CHANGE, CHECKPOINT)?.round).toBe(2);
}, 60_000);

it("removes the records and their folder, and leaves what else the checkout keeps of the change", async () => {
  const { root, state, files } = temporaryFolder();
  files.remove(CHANGE);
  await files.locked(CHANGE, CHECKPOINT, () => files.write(RECORD));
  files.evidence(CHANGE, "# Evidence\n");
  files.remove(CHANGE);
  expect(existsSync(join(state, CHANGE))).toBe(false);

  files.write(RECORD);
  const hold = new FactoryStateAdapter().fileOf(root, CHANGE, "hold.json");
  writeFileSync(hold, "{}");
  files.remove(CHANGE);
  expect(readdirSync(dirname(hold))).toEqual(["hold.json"]);
});

it("names what the branch changed against main but what a verification raised, and refuses to answer with no main to compare with", () => {
  const { root, files } = temporaryFolder();

  const git = (...args: string[]) => {
    const { status, stderr } = spawnSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], { cwd: root, encoding: "utf8" });
    expect(status, stderr).toBe(0);
  };

  expect(() => files.changedPaths()).toThrow(QualityException);
  git("init", "--quiet", "--initial-branch=main");
  writeFileSync(join(root, "kept.ts"), "1\n");
  writeFileSync(join(root, "pay.ts"), "1\n");
  git("add", "--all");
  git("commit", "--quiet", "-m", "base");
  git("switch", "--quiet", "-c", "change");
  writeFileSync(join(root, "pay.ts"), "2\n");
  git("commit", "--quiet", "--all", "-m", "pay");
  writeFileSync(join(root, "new.ts"), "1\n");
  mkdirSync(join(root, "openspec/changes", CHANGE), { recursive: true });
  writeFileSync(join(root, "openspec/changes", CHANGE, "feedback.json"), "[]\n");

  expect(files.changedPaths().sort()).toEqual(["new.ts", "pay.ts"]);
});

it.each([["", 0], ["one", 1], ["one\n", 1], ["one\ntwo", 2], ["one\n\n", 2]])("counts the lines of %j", (text, lines) => {
  const { root, files } = temporaryFolder();
  writeFileSync(join(root, "pay.ts"), text);

  expect(files.linesOf("pay.ts")).toBe(lines);
  expect(files.linesOf("gone.ts")).toBeUndefined();
  expect(files.linesOf(".")).toBeUndefined();
});
