import type { RunnerParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { DispatchRepositoryInterface } from "../repository-interfaces/dispatch.repository-interface.ts";

export class DispatchWorkOrderUseCase {
  private readonly dispatch: DispatchRepositoryInterface;

  constructor(dispatch: DispatchRepositoryInterface) {
    this.dispatch = dispatch;
  }

  async execute(name: string, verdict: { ready: boolean; findings: { rule: string; message: string }[] },
    { runner, root, sessionRoot, published }: { runner: RunnerParams; root: string; sessionRoot?: string; published: boolean }): Promise<{ status: number; said: string[] }> {
    const invalid = verdict.findings.find(({rule}) => rule === "not-validatable");
    if (invalid) return { status: 1, said: [invalid.message] };

    if (!verdict.ready)
      return { status: 1, said: [
        `${name} is not ready to hand off:`,
        ...verdict.findings.map(({ rule, message }) => `- [${rule}] ${message}`),
      ] };

    if (!published)
      return { status: 1, said: [`${name} has changes GitHub lacks: run \`pnpm exec factory artifact publish ${name}\` before handing it off.`] };

    const checkout = this.dispatch.resolveCheckout(root);
    const approved = `Approved checkout: ${checkout}`;

    if (runner === "session" && sessionRoot && this.dispatch.resolveCheckout(sessionRoot) !== checkout)
      return { status: 1, said: [approved, `Bind the implementation to ${checkout} before editing ${name}.`] };

    if (runner === "session")
      return {
        status: 0,
        said: [approved, `build ${name} in this session: follow the implement skill, starting with pnpm exec factory stage start ${name}`],
      };

    const command = runner.command.replaceAll("{change}", name);
    const status = await this.dispatch.runDispatchCommand(command, root);

    return {
      status: status ?? 1,
      said: [
        approved,
        status === 0
          ? `handed ${name} to: ${command}. Tell the person where it is being built and stop.`
          : `the runner failed (status ${status ?? "killed"}): ${command}. Tell the person.`,
      ],
    };
  }
}
