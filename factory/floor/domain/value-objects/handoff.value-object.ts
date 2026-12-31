import { strayModels, type RunnerParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { HandoffSchema, type HandoffParams } from "../schemas/handoff.schema.ts";

const MODELS = "{models}";

/** A work order about to be handed to whoever builds it: a command of the project, or the receiving session. */
export class HandoffValueObject {
  readonly name!: string;
  readonly verdict!: HandoffParams["verdict"];
  readonly published!: boolean;
  readonly runner!: RunnerParams;
  readonly approvedCheckout!: string;
  readonly sessionCheckout!: string;
  readonly models!: Record<string, string>;
  readonly orderable!: string[];

  constructor(props: HandoffParams) {
    validateSchema(this, HandoffSchema, props);
  }

  /** Why the work order is not handed off, as the lines to say; null when it is. */
  get refusal(): string[] | null {
    const { name, verdict: { ready, findings } } = this;
    const invalid = findings.find(({ rule }) => rule === "not-validatable");
    if (invalid) return [invalid.message];

    if (!ready) return [`${name} is not ready to hand off:`, ...findings.map(({ rule, message }) => `- [${rule}] ${message}`)];

    const stray = strayModels(this.models, this.orderable);
    if (stray.length) return stray.map((key) => `the order names a model for ${key}, which is no phase, no workstream and no builder`);

    if (!this.published)
      return [`${name} has changes GitHub lacks: run \`pnpm exec factory artifact publish ${name}\` before handing it off.`];

    if (this.runner === "session" && this.sessionCheckout !== this.approvedCheckout)
      return [this.approval, `Bind the implementation to ${this.approvedCheckout} before editing ${name}.`];

    return null;
  }

  /** The runner's command for this work order; null when the session builds it. */
  get command(): string | null {
    return this.runner === "session" ? null : this.runner.command.replaceAll("{change}", this.name).replaceAll(MODELS, this.entries);
  }

  /** The models of the order, as it named them. */
  private get entries(): string {
    return Object.entries(this.models).map(([key, model]) => `${key}=${model}`).join(",");
  }

  /** What is said of the models of the order to whoever builds; nothing when it names none. */
  get modelsNotice(): string[] {
    const { entries, runner } = this;
    if (!entries) return [];
    if (runner === "session") return [`the order names its models: give the workflow ${entries}`];

    return runner.command.includes(MODELS) ? [] : [`the runner takes no models, so ${entries} were not passed: put {models} in its command`];
  }

  get approval(): string {
    return `Approved checkout: ${this.approvedCheckout}`;
  }
}
