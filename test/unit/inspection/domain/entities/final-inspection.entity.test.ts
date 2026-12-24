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
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [
      { text: "Explain `spikes/` and `.html`" },
      { text: "Delete `src/old.ts`" },
      { text: "Edit `src/unchanged.ts`" },
      { text: "Write `src/never-written.ts`" },
    ],
  });

  it("proves deleted paths, fails a file never written, and ignores a bare extension or folder no tree holds", () => {
    expect(inspection.taskProofs({
      changed: ["src/old.ts"], known: ["src/old.ts", "src/unchanged.ts"], ignored: [], present: [],
    })).toEqual([
      { task: "Delete `src/old.ts`", paths: ["src/old.ts"], unchanged: [] },
      { task: "Edit `src/unchanged.ts`", paths: ["src/unchanged.ts"], unchanged: ["src/unchanged.ts"] },
      { task: "Write `src/never-written.ts`", paths: ["src/never-written.ts"], unchanged: ["src/never-written.ts"] },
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

  it("proves a task when one path changed, or every path is ignored, outside the repository, or deleted", () => {
    const proofs = inspection.taskProofs({
      changed: ["src/mcp.ts"], known: ["src/api.ts", "src/read.ts", "src/kept.ts"],
      ignored: [".vercel/output/config.json"], present: ["src/kept.ts"],
    });

    expect(proofs.map(({ unchanged }) => unchanged)).toEqual([[], ["src/read.ts"], [], [], ["src/kept.ts"], []]);
  });

  it("lists, for the repository to look up, every path the ticked tasks name once", () => {
    expect(inspection.namedPaths).toEqual([
      "src/mcp.ts", "src/api.ts", "src/read.ts", ".vercel/output/config.json", "~/.claude/settings.json", "src/gone.ts", "src/kept.ts",
    ]);
  });
});

describe("the end-to-end tests of the product a change builds", () => {
  const inspectionOf = (workstreams: string[]) => new FinalInspectionEntity({
    name: "orders",
    repository: false,
    drawings: [],
    workstreams: workstreams.map((id) => ({ id, upstream: [], tests: [] })),
    procedures: [],
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [],
  });

  it("run for a change that builds, whatever the platform of its product, and never for one that builds nothing", () => {
    expect(inspectionOf(["backend-framework"]).runsEndToEnd).toBe(true);
    expect(inspectionOf([]).runsEndToEnd).toBe(false);
  });
});
