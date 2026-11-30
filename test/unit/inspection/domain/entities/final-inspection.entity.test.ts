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
