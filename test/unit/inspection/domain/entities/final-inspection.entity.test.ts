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

  it("proves deleted paths, fails a file never written, and ignores a bare extension or folder no tree holds", () => {
    expect(inspection.taskProofs(["src/old.ts"], ["src/old.ts", "src/unchanged.ts"])).toEqual([
      { task: "Delete `src/old.ts`", paths: ["src/old.ts"], unchanged: [] },
      { task: "Edit `src/unchanged.ts`", paths: ["src/unchanged.ts"], unchanged: ["src/unchanged.ts"] },
      { task: "Write `src/never-written.ts`", paths: ["src/never-written.ts"], unchanged: ["src/never-written.ts"] },
    ]);
  });
});
