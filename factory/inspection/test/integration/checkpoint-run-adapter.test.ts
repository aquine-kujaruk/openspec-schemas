import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished, vi } from "vitest";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { CheckpointRunAdapter, type CheckpointRunResources } from "../../infrastructure/adapters/checkpoint-run.adapter.ts";

const CHANGE = "add-orders";
const UNSET = "FACTORY_TEST_UNSET_KEY";
const RUBRIC = "schemas/clean-backend/review/RUBRIC.md";
const PAY = "src/billing/application/use-cases/pay-invoice.use-case.ts";

const project = (resources: Partial<CheckpointRunResources> = {}) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "checkpoint-run-")));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));

  /** A command that runs `script`, kept in the folder of the product. */
  const scripted = (script: string) => {
    mkdirSync(join(root, "apps/api"), { recursive: true });
    writeFileSync(join(root, "apps/api/scan.mjs"), script);

    return `"${process.execPath}" scan.mjs`;
  };

  return { root, scripted, runs: new CheckpointRunAdapter(root, { audited: async () => [], ...resources }) };
};

const isAlive = (id: number): boolean => {
  try {
    return process.kill(id, 0);
  } catch {
    return false;
  }
};

it("runs a command from the root it was declared for, with no shell and the variables of the project", async () => {
  const { root, scripted, runs } = project();
  writeFileSync(join(root, ".env"), `${UNSET}=held\n`);
  const command = scripted(`console.log(JSON.stringify([process.cwd(), process.env.${UNSET}, ...process.argv.slice(2)]));`);
  const { status, output } = await runs.command(`${command} --title='two words' "*.ts" $HOME`, "apps/api", 1);

  expect(status).toBe(0);
  expect(JSON.parse(output)).toEqual([join(root, "apps/api"), "held", "--title=two words", "*.ts", "$HOME"]);
});

it("gives the last 40 lines of a command that exits with 1", async () => {
  const { scripted, runs } = project();
  const command = scripted("for (let line = 1; line <= 100; line += 1) console.log(`line ${line}`); console.error('\\u001b[31mit leaks\\u001b[0m'); process.exitCode = 1;");
  const { status, output } = await runs.command(command, "apps/api", 1);
  const lines = output.split("\n");

  expect(status).toBe(1);
  expect(lines).toHaveLength(40);
  expect(lines).toContain("line 100");
  expect(lines).toContain("it leaks");
  expect(lines).not.toContain("line 60");
});

it("stops a command at its limit, with what it started, also when it does not listen", async () => {
  const { root, scripted, runs } = project();
  const waits = "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000);";

  const command = scripted([
    'import { spawn } from "node:child_process";', 'import { writeFileSync } from "node:fs";',
    `const { pid } = spawn(process.execPath, ["--eval", ${JSON.stringify(waits)}], { stdio: "inherit" });`,
    'writeFileSync("started", String(pid));', 'console.log("scanning");', waits,
  ].join("\n"));

  const { status, output } = await runs.command(command, "apps/api", 0.02);

  expect(status).toBeNull();
  expect(output).toBe("scanning\nit was still running after 0.02 minute(s) and was stopped");
  const started = Number(readFileSync(join(root, "apps/api/started"), "utf8"));
  await vi.waitFor(() => expect(isAlive(started)).toBe(false), 5_000);
}, 30_000);

it("says that a command could not be started", async () => {
  const { runs } = project();

  expect(await runs.command("no-such-command --all", ".", 1)).toEqual({ status: null, output: expect.stringContaining("it could not be started") });
});

it("names the variables that neither the environment nor the project holds", () => {
  const { root, runs } = project();
  expect(runs.unset(["PATH", UNSET])).toEqual([UNSET]);
  expect(existsSync(join(root, ".env"))).toBe(false);
  writeFileSync(join(root, ".env"), `${UNSET}=held\n`);

  expect(runs.unset(["PATH", UNSET])).toEqual([]);
});

it.each([[false, ["stage", "certify", CHANGE, "--json"]], [true, ["stage", "certify", CHANGE, "--check", "--json"]]])("certifies the change, only to check: %s", async (checkOnly, args) => {
  const answered = { change: CHANGE, phases: [], unowned: [], certified: false, refused: ["no place"], marks: [], mayStart: [] };
  const start = vi.fn(() => ({ status: 1, output: JSON.stringify(answered) }));
  const { root, runs } = project({ start });

  expect(await runs.certify(CHANGE, checkOnly)).toEqual(answered);
  expect(start).toHaveBeenCalledWith(root, args);
  start.mockReturnValue({ status: 2, output: "There is no change" });
  await expect(runs.certify(CHANGE, checkOnly)).rejects.toThrow(QualityException);
});

it("gives the warning of a product and the cause of another that has no key", async () => {
  const warning = `S03 p=0.91 ${PAY}:12-30 — A use case — it decides nothing\n  Look for: a condition`;
  const cause = `${UNSET} is not set`;

  const start = vi.fn((_root: string, args: string[]) => args.includes("api")
    ? { status: 0, output: `model: slow\n${warning}\n1 warnings; 1 of 9 core files judged (changed by the branch)` }
    : { status: 2, output: cause });

  const audited = async () => [{ name: "api", rubrics: [RUBRIC] }, { name: "web", rubrics: [RUBRIC] }];
  const { root, runs } = project({ start, audited });

  expect(await runs.audit(CHANGE)).toEqual({
    complete: false, causes: [cause],
    warnings: [{ row: "S03", question: "A use case — it decides nothing", rubric: RUBRIC, file: PAY, line: 12, certainty: 0.91 }],
  });

  expect(start).toHaveBeenCalledWith(root, ["line", "audit", "--changed", "--product", "api"], expect.anything(), undefined, Infinity);
});

it("gives a warning of the inventory with no line and no certainty, and takes no other line for one", async () => {
  const output = [
    "model: slow — asked again", "S27 src/billing — A bounded context with a domain has no entity", "incomplete: the model failed — no answer",
    "1 warnings; 0 of 9 core files judged (changed by the branch)", "skipped as cross-file (for the human reviewer): S01",
  ].join("\n");

  const { runs } = project({ start: () => ({ status: 0, output }), audited: async () => [{ rubrics: [RUBRIC] }] });
  const { warnings } = await runs.audit(CHANGE);

  expect(warnings).toEqual([{ row: "S27", question: "A bounded context with a domain has no entity", rubric: RUBRIC, file: "src/billing" }]);
});

it("gives each cause of an incomplete review once, and the rubric that holds the row of a warning", async () => {
  const warning = `S21 p=0.80 ${PAY}:4-9 — The query hydrates`;
  const start = () => ({ status: 1, output: `${warning}\nincomplete: the model failed\nincomplete: no answer` });
  const { root, runs } = project({ start, audited: async () => [{ rubrics: ["core.md", "own.md"].map((name) => join(root, name)) }, { rubrics: [join(root, "own.md")] }] });
  writeFileSync(join(root, "core.md"), "| ID | Rule |\n| S02 | One |\n");
  writeFileSync(join(root, "own.md"), "| ID | Rule |\n| S21 | Two |\n");
  const { complete, causes, warnings } = await runs.audit(CHANGE);

  expect({ complete, causes }).toEqual({ complete: false, causes: ["the model failed", "no answer"] });
  expect(warnings.map(({ rubric }) => rubric)).toEqual([join(root, "own.md"), join(root, "own.md")]);
});

it("completes a review with nothing to read when no product has a rubric", async () => {
  expect(await project().runs.audit(CHANGE)).toEqual({ complete: true, causes: [], warnings: [] });
});
