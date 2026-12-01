import { NotValidatable } from "../../domain/exceptions/planning.exceptions.ts";
import type { PlanParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { Candidate, FindingParams, JudgedParams, JudgementRequestParams, Validator, VerdictParams } from "../schemas/work-order-assessment.schema.ts";
import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";

export class WorkOrderAssessmentService {
  productFindings(
    change: ChangeParams,
    products: Record<string, { schema?: string; legacy?: boolean }>,
    builds: boolean,
  ): FindingParams[] {
    const names = Object.keys(products);
    if (!names.length) return [];
    const rule = "names-a-product";

    if (!change.product)
      return [
        {
          rule,
          message: `the project declares the products ${names.join(", ")}: write the one this change builds as \`x-product\` in its .openspec.yaml`,
        },
      ];

    const product = products[change.product];

    if (!product)
      return [
        {
          rule,
          message: `the change names the product ${change.product}, which the project does not declare; products: ${names.join(", ")}`,
        },
      ];

    if (product.legacy === true)
      return builds
        ? [{ rule, message: `the product ${change.product} is legacy: change it with a schema that builds no product code` }]
        : [];

    if (product.schema !== change.schema)
      return [
        {
          rule,
          message: `the product ${change.product} is built with the schema ${product.schema}, and this change was made with ${change.schema}: open the change with the product's schema, or name a product of ${change.schema}`,
        },
      ];

    return [];
  }

  knownSchema(change: ChangeParams, schemas: string[]): string {
    if (change.schema && schemas.includes(change.schema)) return change.schema;

    throw new NotValidatable(
      `the change ${change.name} was made with the schema ${change.schema ?? "(none)"}, which this package does not define; schemas: ${schemas.join(", ")}`,
    );
  }

  planFindings(change: ChangeParams): FindingParams[] {
    return change.plan === undefined ? [{ rule: "has-a-plan", message: "the change has no plan.md: every change has a plan" }] : [];
  }

  linkFindings(change: ChangeParams, lookup: (name: string) => ChangeParams | undefined): FindingParams[] {
    return change.linked.flatMap((name) => {
      const other = lookup(name);

      if (!other)
        return [
          {
            rule: "links-hold",
            message: `the change links ${name}, which is no change of this project, active or archived`,
          },
        ];

      if (!other.linked.includes(change.name))
        return [
          {
            rule: "links-hold",
            message: `the change links ${name}, which does not link it back: add ${change.name} to \`x-linked\` in ${name}'s .openspec.yaml`,
          },
        ];

      return [];
    });
  }
}
