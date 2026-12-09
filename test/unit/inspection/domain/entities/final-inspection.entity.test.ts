import { describe, expect, it } from "vitest";
import { FinalInspectionEntity } from "../../../../../factory/inspection/domain/entities/final-inspection.entity.ts";

describe("the paths a task names", () => {
  it("keeps a file with a known extension and a folder ending in a slash", () => {
    expect(FinalInspectionEntity.pathsNamedIn("write `src/a.ts` and fill `factory/floor/`")).toEqual(["src/a.ts", "factory/floor"]);
  });

  it("drops a rubric case, a layer, a bare slash and a command", () => {
    expect(FinalInspectionEntity.pathsNamedIn("record `S29/spelled-names` in `domain/schemas`, end it in `/`, then run `pnpm run check`")).toEqual([]);
  });
});

describe("the tag of a task that changes nothing", () => {
  it("is not a path", () => {
    expect(FinalInspectionEntity.pathsNamedIn("check `src/a.ts` with `pnpm run check` `@unchanged`")).toEqual(["src/a.ts"]);
  });
});

describe("task proofs", () => {
  const inspection = new FinalInspectionEntity({
    name: "orders",
    repository: true,
    drawings: [],
    workstreams: [],
    procedures: [],
    platform: "node",
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [
      { text: "Explain `spikes/` and `.html`" },
      { text: "Delete `src/old.ts`" },
      { text: "Edit `src/unchanged.ts`" },
      { text: "Write `src/never-written.ts`" },
    ],
  });

  it("proves a deleted base file as a change, fails a file never written, and ignores a bare extension or folder no tree holds", () => {
    expect(inspection.taskProofs({
      changed: ["src/old.ts"], known: ["src/old.ts", "src/unchanged.ts"], ignored: [], present: [],
    })).toEqual([
      { task: "Delete `src/old.ts`", kind: "change", paths: ["src/old.ts"] },
      {
        task: "Edit `src/unchanged.ts`", kind: "change", paths: ["src/unchanged.ts"],
        missing: "names `src/unchanged.ts`, none of which changed on the branch",
      },
      {
        task: "Write `src/never-written.ts`", kind: "change", paths: ["src/never-written.ts"],
        missing: "names `src/never-written.ts`, none of which changed on the branch",
      },
    ]);
  });
});

describe("task proofs of tasks that name several paths", () => {
  const inspection = new FinalInspectionEntity({
    name: "orders",
    repository: true,
    drawings: [],
    workstreams: [],
    procedures: [],
    platform: "node",
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [
      { text: "Write `src/mcp.ts` following `src/api.ts`" },
      { text: "Read `src/read.ts` and `.vercel/output/config.json`" },
      { text: "Add the plugin to `~/.claude/settings.json`" },
      { text: "Delete `src/gone.ts`" },
      { text: "Remove `src/kept.ts`" },
      { text: "Check `src/read.ts` with `pnpm run check` @unchanged" },
    ],
  });

  const facts = {
    changed: ["src/mcp.ts"], known: ["src/api.ts", "src/read.ts", "src/kept.ts"],
    ignored: [".vercel/output/config.json"], present: ["src/kept.ts"],
  };

  it("sorts each task into a change, an artifact or a check", () => {
    expect(inspection.taskProofs(facts).map(({ kind }) => kind)).toEqual(["change", "change", "artifact", "artifact", "change", "check"]);
  });

  it("proves a change by a changed path, and an artifact or a check only by a command that exits 0", () => {
    const proofs = inspection.taskProofs(facts, { "pnpm run check": { status: 0, output: "" } });

    expect(proofs.map(({ missing }) => missing === undefined)).toEqual([true, false, false, false, false, true]);
    expect(proofs[5]).toMatchObject({ command: "pnpm run check", exit: 0 });
  });

  it("runs only the commands of checks and artifacts, each once", () => {
    expect(inspection.commandsToRun(facts)).toEqual(["pnpm run check"]);
  });

  it("lists, for the repository to look up, every path the ticked tasks name once", () => {
    expect(inspection.namedPaths).toEqual([
      "src/mcp.ts", "src/api.ts", "src/read.ts", ".vercel/output/config.json", "~/.claude/settings.json", "src/gone.ts", "src/kept.ts",
    ]);
  });
});

describe("the command a task names", () => {
  it("is a backticked name that starts with a known tool, possibly after environment assignments", () => {
    expect(FinalInspectionEntity.commandNamedIn("confirm `.vercel/output/config.json` with `CI=1 pnpm build:cloud`")).toBe("CI=1 pnpm build:cloud");
    expect(FinalInspectionEntity.commandNamedIn("run `rm -rf /` on `src/a.ts`")).toBeUndefined();
  });
});

describe("every example of the delta spec", () => {
  const base = {
    name: "orders", repository: true, drawings: [], workstreams: [], procedures: [], platform: "node",
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
  };

  const absent = { changed: [], known: [], ignored: [], present: [] };

  const examples: [string, { changed: string[]; known: string[]; ignored: string[]; present: string[] }, number | undefined, boolean][] = [
    ["write `MoneyValueObject` in `src/orders/money.value-object.ts`", { ...absent, changed: ["src/orders/money.value-object.ts"] }, undefined, true],
    ["write `MoneyValueObject` in `src/orders/money.value-object.ts`", { ...absent, known: ["src/orders/money.value-object.ts"], present: ["src/orders/money.value-object.ts"] }, undefined, false],
    ["write `MoneyValueObject` in `src/orders/money.value-object.ts`", absent, undefined, false],
    ["write `src/mcp/router.ts` following `src/api/router.ts`", { ...absent, changed: ["src/mcp/router.ts"], known: ["src/api/router.ts"] }, undefined, true],
    ["write `src/mcp/router.ts` following `src/api/router.ts`", { ...absent, known: ["src/mcp/router.ts", "src/api/router.ts"] }, undefined, false],
    ["delete `src/desk/system-map.stub.ts` and run `pnpm vitest run test/desk`", absent, 0, true],
    ["delete `src/desk/system-map.stub.ts`, which nothing reads", absent, undefined, false],
    ["delete `src/desk/system-map.stub.ts` and run `pnpm vitest run test/desk`", { ...absent, present: ["src/desk/system-map.stub.ts"] }, 0, false],
    ["confirm `.vercel/output/config.json` holds the redirect with `pnpm build:cloud`", { ...absent, ignored: [".vercel/output/config.json"] }, 0, true],
    ["confirm `.vercel/output/config.json` holds the redirect", { ...absent, ignored: [".vercel/output/config.json"] }, undefined, false],
    ["add the plugin to `~/.claude/settings.json` and run `node scripts/plugin-check.mjs`", absent, 1, false],
    ["check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged", { ...absent, known: ["src/orders/adapter.ts"] }, 0, true],
    ["check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged", { ...absent, known: ["src/orders/adapter.ts"] }, 1, false],
    ["follow `S29/spelled-names`", absent, undefined, true],
    ["write the page under `spikes/`", absent, undefined, true],
  ];

  it.each(examples)("%s is proved: %#", (task, facts, exit, verified) => {
    const inspection = new FinalInspectionEntity({ ...base, tickedTasks: [{ text: task }] });
    const command = FinalInspectionEntity.commandNamedIn(task);
    const runs = command && exit !== undefined ? { [command]: { status: exit, output: "" } } : {};

    expect(inspection.taskProofs(facts, runs).every(({ missing }) => missing === undefined)).toBe(verified);
  });
});
