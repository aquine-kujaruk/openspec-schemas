import { globSync } from "node:fs";
import { join } from "node:path";
import { exampleFile } from "../../factory/plant.ts";
import { expect, it } from "vitest";
import { loadSchema } from "../../factory/sdk.ts";
import { RubricEntity } from "../../factory/audit/domain/entities/rubric.entity.ts";
import { AuditAdapter } from "../../factory/audit/infrastructure/adapters/audit.adapter.ts";
import { AuditRepositoryImplementation } from "../../factory/audit/infrastructure/repository-implementations/audit.repository-implementation.ts";
import { PACKAGE_ROOT } from "../../factory/shared/infrastructure/adapters/process.adapter.ts";

it("loads the actual clean-react rubric after the core's rubric", async () => {
    const { rubrics, workstreamDirs } = await loadSchema("clean-react");
    const repository = new AuditRepositoryImplementation(new AuditAdapter(async () => new Map(), () => "abc123"));
    const read = (paths: string[]) => RubricEntity.fromDocuments(
      repository.listRubrics(PACKAGE_ROOT, paths),
      repository.listPackageNames(PACKAGE_ROOT),
      (content) => repository.hashContent(content),
    ).rows;
    const rows = read(rubrics);
    const coreRows = read(rubrics.slice(0, 1));
    expect(rows.slice(0, coreRows.length)).toEqual(coreRows);
    expect(coreRows.map((row) => row.id)).toContain("S24");
    expect(rows.slice(coreRows.length).map((row) => row.id)).toEqual(["S01", "S02", "S03", "S04", "S21", "S22", "S23"]);
    const casesByRow = Object.values(workstreamDirs)
      .flatMap(dir => globSync(join(dir, "*.examples.md")))
      .flatMap(file => [...exampleFile.parseExampleFile(file).rubric]);
    expect(casesByRow.map(([row]) => row).sort()).toEqual(rows.map(row => row.id).sort());
    for (const [row, cases] of casesByRow) {
      expect([...cases.values()].map(sample => sample.expectedVerdict), row).toEqual(expect.arrayContaining(["yes", "no"]));
    }
    expect(rows.filter((row) => row.verdict === "rejected")).toEqual([]);
  });
