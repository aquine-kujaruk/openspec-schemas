import { execFile } from "node:child_process";
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const CLI = fileURLToPath(new URL("../../../main.ts", import.meta.url));
const OPEN = "openspec/changes/add-orders";
const ARCHIVED = "openspec/changes/archive/2026-12-01-add-orders";
const DECISION = "openspec/adr/product/money.md";
const NO_LANGUAGE = "no language other than English is configured: show the artifacts as they are";
const BACKEND = 'schema: "clean-backend", transports: ["cli"]';
const PRODUCTS = `products: { shop: { root: "apps/shop", ${BACKEND} }, site: { root: "apps/site", schema: "clean-react" } }`;

type Change = { folder: string; phases: number; specs: string[]; literal?: boolean; feedback?: boolean };

type Row = {
  /** What `factory.config.ts` says besides the schema; the language is `es` unless the row says another or none. */
  config?: string;
  person?: string;
  language?: string;
  changes: Change[];
  asked: string[];
  lines: number;
};

const specs = (count: number, under = "orders") => Array.from({ length: count }, (_item, index) => `${under}/use-case-${index + 1}`);

const plan = ({ phases, literal, feedback }: Change) => [
  "---\nname: add-orders\n---\n\n# Add orders\n\nA goal.\n\n## Phases\n\n",
  ...Array.from({ length: phases }, (_item, index) =>
    `### Phase ${index + 1}: Step ${index + 1}\n\n${literal ? "```md\n### Phase 9: not one\n```\n\n" : ""}- [ ] app-domain: build it\n\n`),
  feedback ? "## Feedback\n\n- a correction\n" : "",
].join("");

const base = (overrides: Partial<Change> = {}): Change => ({ folder: OPEN, phases: 3, specs: specs(2), ...overrides });
const planOf = (change: Change) => `${change.folder}/plan.md`;
const specsOf = (change: Change) => change.specs.map((spec) => `${change.folder}/specs/${spec}/spec.md`);

const roots: string[] = [];

/** A project of its own, with a temporary folder of its own, so nothing a row writes is left on the machine. */
const projectOf = ({ config = BACKEND, language = "es", person, changes }: Row) => {
  const root = mkdtempSync(join(tmpdir(), "read-plan-by-pieces-"));
  const project = join(root, "project");
  const temporary = join(root, "tmp");
  roots.push(root);

  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  };

  write("factory.config.ts", `export default { ${config}${language === "none" ? "" : `, language: "${language}"`} };\n`);
  write(DECISION, "# Money\n\nAmounts are integers.\n");
  mkdirSync(temporary);

  for (const change of changes) {
    write(planOf(change), plan(change));
    for (const spec of specsOf(change)) write(spec, "## ADDED Requirements\n");
  }

  const { FACTORY_LANGUAGE: _inherited, ...environment } = process.env;
  const env = { ...environment, TMPDIR: temporary, TEMP: temporary, TMP: temporary, ...(person ? { FACTORY_LANGUAGE: person } : {}) };

  const read = (...args: string[]) => new Promise<{ status: number; lines: string[]; said: string }>((settle) => {
    execFile(process.execPath, [CLI, "artifact", "read", ...args], { cwd: project, env, encoding: "utf8" }, (failure, stdout, stderr) => {
      settle({ status: failure ? Number(failure.code) : 0, lines: stdout.split("\n").filter(Boolean), said: stdout + stderr });
    });
  });

  const files = () => globSync("**", { cwd: project, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort();

  return { project, temporary, write, read, files, reading: join(temporary, "factory-reading") };
};

const named = (lines: string[]) => lines.map((line) => {
  const [, source = "", copy = "", state = ""] = /^(.+) -> (.+) (stale|fresh)$/.exec(line) ?? [];

  return { source, copy, state };
});

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

// Every row runs the real command several times, each a process of its own.
describe.concurrent("factory artifact read, asked for the plan of a change", { timeout: 120_000 }, () => {
  const several = [base({ phases: 2 }), { folder: "openspec/changes/add-refunds", phases: 1, specs: specs(1, "refunds") }];

  const rows: [string, Row][] = [
    ["the project's es", { changes: [base()], asked: [planOf(base())], lines: 6 }],
    ["the person's pt over the project's es", { person: "pt", changes: [base()], asked: [planOf(base())], lines: 6 }],
    ["the person's pt in a project with no language", { language: "none", person: "pt", changes: [base()], asked: [planOf(base())], lines: 6 }],
    ["a change open as the working copy of a GitHub project", { config: `${BACKEND}, artifacts: { place: "github" }`, changes: [base()], asked: [planOf(base())], lines: 6 }],
    ["a change archived in the folder", { changes: [base({ folder: ARCHIVED, phases: 2, specs: specs(1) })], asked: [`${ARCHIVED}/plan.md`], lines: 4 }],
    ["a project of several products, whose specs sit under each product", {
      config: PRODUCTS, changes: [base({ specs: [...specs(1, "shop/orders"), ...specs(1, "site/orders")] })], asked: [planOf(base())], lines: 6,
    }],
    ["a GitHub project of several products read in pt", {
      config: `${PRODUCTS}, artifacts: { place: "github" }`, person: "pt",
      changes: [base({ specs: [...specs(2, "shop/orders"), ...specs(1, "site/orders")] })], asked: [planOf(base())], lines: 7,
    }],
    ["a plan with no phase", { changes: [base({ phases: 0, specs: [] })], asked: [planOf(base())], lines: 1 }],
    ["a plan with no phase and one delta spec", { changes: [base({ phases: 0, specs: specs(1) })], asked: [planOf(base())], lines: 2 }],
    ["a plan with one phase", { changes: [base({ phases: 1, specs: [] })], asked: [planOf(base())], lines: 2 }],
    ["a plan with ten phases and fourteen delta specs", { changes: [base({ phases: 10, specs: specs(14) })], asked: [planOf(base())], lines: 25 }],
    ["a phase heading inside a code block", { changes: [base({ phases: 2, specs: [], literal: true })], asked: [planOf(base())], lines: 3 }],
    ["a Feedback section after the phases", { changes: [base({ phases: 2, specs: [], feedback: true })], asked: [planOf(base())], lines: 3 }],
    ["the plan and its delta specs", { changes: [base()], asked: [planOf(base()), ...specsOf(base())], lines: 6 }],
    ["the plan twice, once from the folder it is in", { changes: [base()], asked: [planOf(base()), `./${planOf(base())}`], lines: 6 }],
    ["two plans", { changes: several, asked: several.map(planOf), lines: 8 }],
    ["a delta spec alone", { changes: [base()], asked: specsOf(base()).slice(0, 1), lines: 1 }],
    ["a decision of openspec/adr", { changes: [base()], asked: [DECISION], lines: 1 }],
    ["a plan, a decision and a delta spec of another change", { changes: several, asked: [planOf(several[0]!), DECISION, ...specsOf(several[1]!)], lines: 7 }],
  ];

  it.each(rows)("names each piece once, outside the repository and linked, with %s", async (_title, row) => {
    const { project, read, files, reading } = projectOf(row);
    const language = row.person ?? row.language ?? "es";
    const before = files();

    const asked = await read(...row.asked);
    const pieces = named(asked.lines);
    const copies = pieces.map(({ copy }) => copy);

    expect(asked.status, asked.said).toBe(0);
    expect(asked.lines).toHaveLength(row.lines);
    expect(new Set(copies).size).toBe(row.lines);
    expect(pieces.map(({ state }) => state)).toEqual(copies.map(() => "stale"));
    expect(files()).toEqual(before);

    for (const { source, copy } of pieces) {
      expect(copy.startsWith(join(reading, language) + sep), copy).toBe(true);
      expect(source.startsWith(join(reading, "pieces") + sep) || (!isAbsolute(source) && existsSync(join(project, source))), source).toBe(true);
    }

    for (const change of row.changes.filter((candidate) => row.asked.includes(planOf(candidate)))) {
      const own = pieces.find(({ copy }) => copy.endsWith(join(sep, change.folder, "plan.md")));
      const text = readFileSync(own!.source, "utf8");
      const links = [...text.matchAll(/\]\(([^()\s]+)\)/g)].map((link) => join(dirname(own!.copy), decodeURI(link[1]!)));

      expect(own!.source.startsWith(join(reading, "pieces") + sep)).toBe(true);
      expect(links).toHaveLength(change.phases + change.specs.length);
      expect(copies).toEqual(expect.arrayContaining(links));
      expect(text).not.toContain("app-domain: build it");
      expect(text.includes("## Feedback\n\n- a correction\n")).toBe(change.feedback === true);

      for (let phase = 1; phase <= change.phases; phase++) {
        const piece = pieces.find(({ copy }) => copy === join(dirname(own!.copy), `plan.phase-${phase}.md`));

        expect(readFileSync(piece!.source, "utf8")).toMatch(new RegExp(`^### Phase ${phase}: Step ${phase}\n`));
      }
    }

    for (const copy of copies) {
      mkdirSync(dirname(copy), { recursive: true });
      writeFileSync(copy, "traducido\n");
    }

    const written = await read("--written", ...row.asked);

    expect(written.status, written.said).toBe(0);
    expect(named(written.lines)).toEqual(pieces.map((piece) => ({ ...piece, state: "fresh" })));
    expect(files()).toEqual(before);
  });

  it.each([
    ["no language", "none"],
    ["en", "en"],
    ["en-GB", "en-GB"],
  ])("names no copy and writes no piece with %s", async (_title, language) => {
    const { read, files, reading } = projectOf({ language, changes: [base()], asked: [], lines: 1 });
    const before = files();

    for (const args of [[planOf(base())], [planOf(base()), ...specsOf(base())], ["--written", planOf(base())]]) {
      const asked = await read(...args);

      expect(asked.status, asked.said).toBe(0);
      expect(asked.lines).toEqual([NO_LANGUAGE]);
    }

    expect(existsSync(reading)).toBe(false);
    expect(files()).toEqual(before);
  });

  it("reports stale only the piece that changed, and the plan's own when a heading or the list of phases does", async () => {
    const change = base();
    const { read, write } = projectOf({ changes: [change], asked: [], lines: 6 });
    const stale = async () => named((await read(planOf(change))).lines).filter(({ state }) => state === "stale").map(({ copy }) => copy.slice(copy.lastIndexOf(sep) + 1));

    for (const { copy } of named((await read(planOf(change))).lines)) {
      mkdirSync(dirname(copy), { recursive: true });
      writeFileSync(copy, "traducido\n");
    }

    expect((await read("--written", planOf(change))).status).toBe(0);
    expect(await stale()).toEqual([]);

    write(planOf(change), plan(change).replace("### Phase 2: Step 2\n\n", "### Phase 2: Step 2\n\n- [ ] app-domain: one more\n"));
    expect(await stale()).toEqual(["plan.phase-2.md"]);

    write(planOf(change), plan(change).replace("A goal.", "Another goal."));
    expect(await stale()).toEqual(["plan.md"]);

    write(specsOf(change)[0]!, "## ADDED Requirements\n\n#### Scenario: one more\n");
    expect(await stale()).toEqual(["plan.md", "spec.md"]);

    write(planOf(change), plan(change).replace("### Phase 1: Step 1", "### Phase 1: Another step"));
    expect(await stale()).toEqual(["plan.md", "plan.phase-1.md", "spec.md"]);

    write(planOf(change), plan({ ...change, phases: 4 }));
    expect(await stale()).toEqual(["plan.md", "plan.phase-4.md", "spec.md"]);
  });

  it("puts the pictures of a plan beside its copies as they are now, and links each phase from another one", async () => {
    const change = base({ phases: 2, specs: [] });
    const { project, temporary, read, write } = projectOf({ changes: [change], asked: [], lines: 3 });
    const outside = "../../../../outside.png";
    const pictures = ["spikes/orders.png", "spikes/gone.png", outside].map((picture) => `![it](${picture})`).join("\n");

    writeFileSync(join(dirname(project), "outside.png"), "a secret");
    write(planOf(change), plan(change).replace("### Phase 2: Step 2\n\n", `### Phase 2: Step 2\n\nSee [it](#phase-1-step-1).\n\n${pictures}\n\n`));
    write(`${OPEN}/spikes/orders.png`, "one");

    const asked = await read(planOf(change));
    const pieces = named(asked.lines);
    const beside = join(dirname(pieces[0]!.copy), "spikes/orders.png");

    expect(asked.status, asked.said).toBe(0);
    expect(readFileSync(pieces[2]!.source, "utf8")).toContain("See [it](plan.phase-1.md).");
    expect(readFileSync(beside, "utf8")).toBe("one");

    write(`${OPEN}/spikes/orders.png`, "two");
    await read(planOf(change));

    expect(readFileSync(beside, "utf8")).toBe("two");
    expect(globSync("**/*.{png,part}", { cwd: temporary })).toHaveLength(1);
  });

  it("told written with a copy missing, names it, exits with 1 and records the ones in place", async () => {
    const change = base({ phases: 2, specs: specs(1) });
    const { read } = projectOf({ changes: [change], asked: [], lines: 4 });
    const [missing, ...inPlace] = named((await read(planOf(change))).lines).reverse();

    for (const { copy } of inPlace) {
      mkdirSync(dirname(copy), { recursive: true });
      writeFileSync(copy, "traducido\n");
    }

    const written = await read("--written", planOf(change));

    expect(written.status).toBe(1);
    expect(written.said).toContain(`the copy of ${missing!.source} was not written at ${missing!.copy}`);
    expect(inPlace.every(({ copy }) => !written.said.includes(copy))).toBe(true);

    expect(named((await read(planOf(change))).lines).map(({ state }) => state)).toEqual(["fresh", "fresh", "fresh", "stale"]);
  });

  it("refuses by name a plan that does not exist", async () => {
    const { read } = projectOf({ changes: [], asked: [], lines: 0 });
    const asked = await read(planOf(base()));

    expect(asked.status).toBe(1);
    expect(asked.said).toContain(`${planOf(base())} does not exist`);
  });
});
