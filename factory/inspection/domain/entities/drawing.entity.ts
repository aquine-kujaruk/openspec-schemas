import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { DrawingSchema, type DrawingParams, type DrawingRecordParams, type ScenarioParams } from "../schemas/drawing.schema.ts";

export class DrawingEntity {
  readonly path!: string;
  readonly scenarios!: ScenarioParams[];

  constructor(props: DrawingParams) {
    validateSchema(this, DrawingSchema, props);
  }

  static projectionOrder(orders: ChangeParams[]): ChangeParams[] {
    return orders.filter(({ deltaSpecs }) => deltaSpecs.length > 0).sort((left, right) =>
      (left.created ?? "").localeCompare(right.created ?? "") || left.name.localeCompare(right.name));
  }

  /**
   * The delta specs a change in implementation still withholds: those that only a phase after the
   * one in its stage proves. A plan whose phases prove nothing withholds none.
   */
  static withheldSpecs({ plan, stage, deltaSpecs }: Pick<ChangeParams, "plan" | "stage" | "deltaSpecs">): string[] {
    const phases = parsePlan(plan ?? "").phases;
    const current = phases.findIndex(({ title }) => title === stage);
    if (current < 0) return [];

    const later = new Set(phases.slice(current + 1).flatMap(({ proves }) => proves));

    return deltaSpecs.filter((file) => later.has(file.replace(/^specs\//, "").replace(/\/spec\.md$/, "")));
  }

  static from({ path, gherkin }: Pick<DrawingRecordParams, "path" | "gherkin">): DrawingEntity {
    const scenarios: ScenarioParams[] = [];
    let requirement = "Feature";

    for (const line of gherkin.split("\n")) {
      const rule = /^\s*Rule:\s+(.+)\s*$/.exec(line);
      if (rule) requirement = rule[1]!.trim();

      const scenario = /^\s*Scenario(?: Outline)?:\s+(.+)\s*$/.exec(line);
      if (scenario) scenarios.push({ title: scenario[1]!.trim(), requirement });
    }

    return new DrawingEntity({ path, scenarios });
  }
}
