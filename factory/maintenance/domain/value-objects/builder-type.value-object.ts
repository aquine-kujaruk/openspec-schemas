import { modelFor } from "../../../shared/domain/schemas/configuration.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { BuilderTypeSchema, type BuilderTypeParams, type BuiltProjectParams } from "../schemas/builder-type.schema.ts";

const STEP = "step";

/** What the kinds that build no workstream are for, as Claude Code lists them. */
const DESCRIPTIONS: Record<string, string> = {
  [STEP]: "Runs one command of the factory and answers what it printed.",
  seams: "Writes the signatures the phases of a change read of each other, in the checkout its prompt names.",
  phase: "Builds a phase of a change that names no workstream, in the checkout its prompt names.",
};

/** An agent type of the project that builds one kind of phase, as Claude Code reads it. */
export class BuilderTypeValueObject {
  readonly kind!: string;
  readonly product?: BuilderTypeParams["product"];
  readonly text!: string;
  readonly model?: string;

  constructor(props: BuilderTypeParams) {
    validateSchema(this, BuilderTypeSchema, props);
  }

  /** The builders of a project, from the texts the installed command carries: one per workstream of each product, then the ones of no workstream. */
  static allOf(texts: Record<string, string>, { declared, products, models }: BuiltProjectParams): BuilderTypeValueObject[] {
    const built = products.flatMap(({ name, root, workstreams }) => workstreams.filter((workstream) => texts[workstream]).map((kind) =>
      new BuilderTypeValueObject({ kind, text: texts[kind]!, product: declared ? { name, root } : undefined, model: this.modelOf(kind, declared ? name : undefined, models) })));

    return [...built, ...Object.keys(DESCRIPTIONS).filter((kind) => texts[kind]).map((kind) =>
      new BuilderTypeValueObject({ kind, text: texts[kind]!, model: this.modelOf(kind, undefined, models) }))];
  }

  /** The model the project names for a builder. */
  static modelOf(kind: string, product: string | undefined, models: Record<string, string> | undefined): string | undefined {
    return modelFor(models, { product, kind });
  }

  /** Its agent type, and its file without the extension. */
  get name(): string {
    return ["factory", ...(this.product ? [this.product.name] : []), this.kind].join("-");
  }

  /** Its file, with nothing of the instructions of the project and no tool of a connector. */
  get file(): string {
    const { kind, product, text, model, name } = this;

    return [
      "---",
      `name: ${name}`,
      `description: ${DESCRIPTIONS[kind] ?? `Builds the ${kind} phase of a change${product ? ` of ${product.name}` : ""}, in the checkout its prompt names.`} Started by the workflow factory-implement.`,
      `tools: ${kind === STEP ? "Bash" : "Read, Edit, Write, Bash, Glob, Grep"}`,
      "disallowedTools: mcp__*",
      "omitClaudeMd: true",
      ...(model ? [`model: ${model}`] : []),
      "---", "",
      ...(product ? [`You build the product \`${product.name}\`, in the folder \`${product.root}\` of the checkout.`, ""] : []),
      text.trim(), "",
    ].join("\n");
  }
}
