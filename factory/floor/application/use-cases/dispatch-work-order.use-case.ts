import { HandoffValueObject } from "../../domain/value-objects/handoff.value-object.ts";
import type { HandoffParams } from "../../domain/schemas/handoff.schema.ts";
import type { DispatchRepositoryInterface } from "../repository-interfaces/dispatch.repository-interface.ts";

export class DispatchWorkOrderUseCase {
  private readonly dispatch: DispatchRepositoryInterface;

  constructor(dispatch: DispatchRepositoryInterface) {
    this.dispatch = dispatch;
  }

  async execute(name: string, verdict: HandoffParams["verdict"],
    { root, sessionRoot, ...given }: Pick<HandoffParams, "runner" | "published" | "models" | "orderable"> & { root: string; sessionRoot: string }): Promise<{ status: number; said: string[] }> {
    const handoff = new HandoffValueObject({
      name, verdict, ...given,
      approvedCheckout: this.dispatch.resolveCheckout(root),
      sessionCheckout: this.dispatch.resolveCheckout(sessionRoot),
    });

    const { refusal, command, approval, modelsNotice } = handoff;
    if (refusal) return { status: 1, said: refusal };

    if (command === null)
      return {
        status: 0,
        said: [approval, `build ${name} in this session: follow the implement skill`, ...modelsNotice],
      };

    const status = await this.dispatch.runDispatchCommand(command, root);

    return {
      status: status ?? 1,
      said: [
        approval,
        status === 0
          ? `handed ${name} to: ${command}. Tell the person where it is being built and stop.`
          : `the runner failed (status ${status ?? "killed"}): ${command}. Tell the person.`,
        ...modelsNotice,
      ],
    };
  }
}
