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

    if (change.products.length > 1) return this.crossingFindings(change, products);
    const [named] = change.products;

    if (!named)
      return [
        {
          rule,
          message: `the project declares the products ${names.join(", ")}: write the one this change builds as \`x-product\` in its .openspec.yaml`,
        },
      ];

    const product = products[named];

    if (!product)
      return [
        {
          rule,
          message: `the change names the product ${named}, which the project does not declare; products: ${names.join(", ")}`,
        },
      ];

    if (product.legacy === true)
      return builds
        ? [{ rule, message: `the product ${named} is legacy: change it with a schema that builds no product code` }]
        : [];

    if (product.schema !== change.schema)
      return [
        {
          rule,
          message: `the product ${named} is built with the schema ${product.schema}, and this change was made with ${change.schema}: open the change with the product's schema, or name a product of ${change.schema}`,
        },
      ];

    return [];
  }

  /** What a change of several products must name: active products the project declares, each once, with the schema of the first. */
  private crossingFindings(change: ChangeParams, products: Record<string, { schema?: string; legacy?: boolean }>): FindingParams[] {
    const rule = "names-a-product";
    const { products: named, schema } = change;
    const [first] = named;
    const repeated = [...new Set(named.filter((name, index) => named.indexOf(name) !== index))];

    const messages = [
      ...repeated.map((name) => `the change names the product ${name} more than once: name each product once in \`x-product\``),
      ...[...new Set(named)].flatMap((name) => {
        const product = products[name];
        if (!product) return [`the change names the product ${name}, which the project does not declare; products: ${Object.keys(products).join(", ")}`];

        return product.legacy === true
          ? [`the product ${name} is legacy and a change that names it names no other: change it in a change of its own, with a schema that builds no product code`]
          : [];
      }),
    ];

    const wanted = products[first!]?.schema;

    if (wanted && wanted !== schema)
      messages.push(`the change names ${first} first, which is built with the schema ${wanted}, and was made with ${schema}: a change of several products is made with the schema of the first one it names`);

    return messages.map((message) => ({ rule, message }));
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

  linkFindings(change: ChangeParams, links: ReadonlyMap<string, string[] | null>): FindingParams[] {
    return change.linked.flatMap((name) => {
      const back = links.get(name);

      if (!back)
        return [
          {
            rule: "links-hold",
            message: `the change links ${name}, which is no change of this project, active or archived`,
          },
        ];

      if (!back.includes(change.name))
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
