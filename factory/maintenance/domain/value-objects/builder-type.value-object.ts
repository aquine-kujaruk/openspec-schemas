import { modelFor } from "../../../shared/domain/schemas/configuration.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { BuilderTypeSchema, type BuilderTypeParams, type BuiltProjectParams } from "../schemas/builder-type.schema.ts";

const STEP = "step";
const BUILDS = "factory-implement";
const VERIFIES = "factory-verify";

/** What inspects and judges reads, and has no tool that writes a file. */
const READER = ["tools: Read, Glob, Grep, Bash", "disallowedTools: mcp__*"];

type KindParams = { says: string; startedBy: string; tools: string[] };

/** The tools of who builds, none of a connector. */
const BUILDER: Omit<KindParams, "says"> = { startedBy: BUILDS, tools: ["tools: Read, Edit, Write, Bash, Glob, Grep", "disallowedTools: mcp__*"] };

/** The kinds that build no workstream: what each is for, as Claude Code lists it, who starts it and its tools. */
const KINDS: Record<string, KindParams> = {
  [STEP]: { says: "Runs one command of the factory and answers what it printed.", startedBy: BUILDS, tools: ["tools: Bash", "disallowedTools: mcp__*"] },
  seams: { ...BUILDER, says: "Writes the signatures the phases of a change read of each other, in the checkout its prompt names." },
  phase: { ...BUILDER, says: "Builds a phase of a change that names no workstream, in the checkout its prompt names." },
  finder: { says: "Looks for one family of fault in a change and answers every cell of its brief.", startedBy: VERIFIES, tools: READER },
  refuter: { says: "Judges what was found in a change, each finding against its file.", startedBy: VERIFIES, tools: READER },
  // It drives the real app, so it has every tool of the session, those of the connected servers too.
  walker: { says: "Walks the procedures of a change on the real app and answers each step.", startedBy: VERIFIES, tools: [] },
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

    return [...built, ...Object.keys(KINDS).filter((kind) => texts[kind]).map((kind) =>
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

  /** Its file, with the tools of its kind and nothing of the instructions of the project. */
  get file(): string {
    const { kind, product, text, model, name } = this;
    const builds = `Builds the ${kind} phase of a change${product ? ` of ${product.name}` : ""}, in the checkout its prompt names.`;
    const { says, startedBy, tools } = KINDS[kind] ?? { ...BUILDER, says: builds };

    return [
      "---",
      `name: ${name}`,
      `description: ${says} Started by the workflow ${startedBy}.`,
      ...tools,
      "omitClaudeMd: true",
      ...(model ? [`model: ${model}`] : []),
      "---", "",
      ...(product ? [`You build the product \`${product.name}\`, in the folder \`${product.root}\` of the checkout.`, ""] : []),
      text.trim(), "",
    ].join("\n");
  }
}
