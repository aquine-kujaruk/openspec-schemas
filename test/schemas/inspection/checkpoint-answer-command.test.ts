import { afterAll, beforeAll, expect, it } from "vitest";
import { type Cell, clear, verifiableProject } from "../support/checkpoint-commands.ts";

const CHECKPOINT = "tests-prove-plan";
const HANDED = "handed.json";
const waiting = { status: 0, output: "" };
let project: Awaited<ReturnType<typeof verifiableProject>>;
let cells: Cell[];

const fromFile = (handed: string) => {
  project.write(HANDED, handed);

  return project.run("checkpoint", "answer", project.name, CHECKPOINT, "--from", HANDED);
};

beforeAll(async () => {
  project = await verifiableProject();
  Object.assign(waiting, project.handIn(CHECKPOINT, {}));
  project.inspect();
  cells = project.openCells(CHECKPOINT);
}, 240_000);

afterAll(() => project.remove());

it("refuses with status 1 what is handed in for a checkpoint that waits for another", () => {
  expect(waiting.status, waiting.output).toBe(1);
  expect(waiting.output).toMatch(/^taken: 0\nrefused: it waits for scenarios\nstill open: \d+ cell\(s\)$/);
});

it("takes the answers of a file, and counts the cells still open", () => {
  expect(cells).toHaveLength(4);
  expect(fromFile(JSON.stringify({ answers: [clear(cells[0]!)] }))).toEqual({ status: 0, output: "taken: 1\nstill open: 3 cell(s)" });
}, 60_000);

it("refuses with status 1 an answer that says nothing it saw, and takes the one beside it from the standard input", () => {
  const { status, output } = project.handIn(CHECKPOINT, { answers: [clear(cells[1]!), { cell: cells[2]!.cell, answer: "clear" }] });

  expect(status, output).toBe(1);
  expect(output).toContain("taken: 1");
  expect(output).toContain(`refused: ${cells[2]!.cell}: it says nothing it saw`);
  expect(output).toContain("still open: 2 cell(s)");
}, 60_000);

it("says of a checkpoint with every cell answered which findings nobody judged yet, and how they are judged", () => {
  const { cell, files: [file] } = cells[2]!;
  const finding = { cell, file, line: 1, expected: { path: file, quote: "keeps the amount" }, observed: "It proves nothing." };
  expect(project.handIn(CHECKPOINT, { answers: [clear(cells[3]!)], findings: [finding] })).toMatchObject({ status: 0 });
  expect(project.clearAll(CHECKPOINT).output).toContain("still open: 0 cell(s)");
  const { status, output } = project.inspect();

  expect(status, output).toBe(1);
  expect(output).toMatch(/^- tests-prove-plan: inspecting, 1 finding\(s\) not judged$/m);
  expect(output.split("\n").at(-1)).toContain("factory-verify");

  const brief = project.run("checkpoint", "brief", project.name, CHECKPOINT, "--finding", "hollow-test-1");
  expect(brief.status, brief.output).toBe(0);
  expect(brief.output).toContain(`hollow-test-1, not judged: ${cell} at ${file}:1`);
  expect(brief.output).toContain("- seen: It proves nothing.");

  const { checkpoints } = JSON.parse(project.inspect("--check", "--json").output) as { checkpoints: { name: string; findings: unknown }[] };
  expect(checkpoints.find(({ name }) => name === CHECKPOINT)?.findings).toEqual({ "not judged": ["hollow-test-1"], stands: [], refuted: [] });
}, 120_000);

it.each([
  { handed: "no file", args: [], says: "--from <file>" },
  { handed: "a file that is missing", args: ["--from", "nowhere.json"], says: "nowhere.json" },
])("refuses $handed with status 2", ({ args, says }) => {
  const { status, output } = project.run("checkpoint", "answer", project.name, CHECKPOINT, ...args);

  expect(status, output).toBe(2);
  expect(output).toContain(says);
}, 60_000);

it("takes plain lines, with the verdict of a finding", () => {
  const { status, output } = fromFile("finding: hollow-test-1\nverdict: refuted\nreason: not reproduced\nproof: the test fails without the code");

  expect(status, output).toBe(0);
  expect(output).toContain("taken: 1");
}, 60_000);

it("refuses with status 2 what is not the JSON of an inspector", () => {
  const { status, output } = fromFile("{");

  expect(status, output).toBe(2);
  expect(output).toContain(HANDED);
}, 60_000);
