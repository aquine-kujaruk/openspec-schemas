import { PlantException } from "../../domain/exceptions/plant.exceptions.ts";
import type { TurnAdapterInterface } from "../../infrastructure/adapter-interfaces/turn.adapter-interface.ts";
import type { ControllerResult } from "./controller-result.ts";
import type { CliRequest, SharedUse } from "./index.ts";

/** The run whose turn over the checkout the commands it starts go in. */
const HOLDER = "FACTORY_TURN";

/** Runs a command once it has its turn over all it uses with others, always asked in the same order, so no two runs wait for each other. */
export const inTurn = async (
  turns: TurnAdapterInterface, environment: NodeJS.ProcessEnv, request: CliRequest, { checkout, issues }: SharedUse, operation: () => Promise<ControllerResult>,
): Promise<ControllerResult> => {
  const command = [request.command, ...request.args, ...(environment.FACTORY_PRODUCT ? ["--product", environment.FACTORY_PRODUCT] : [])].join(" ");
  const holder = environment[HOLDER];
  const left: (() => void)[] = [];

  try {
    if (checkout && !(holder && turns.isHeld("checkout", holder))) {
      left.push(turns.take("checkout", checkout, command));
      environment[HOLDER] = turns.run;
    }

    if (issues) left.push(turns.take("issues", issues, command));
  } catch (cause) {
    left.forEach((leave) => leave());
    if (!(cause instanceof PlantException)) throw cause;

    return { failure: { kind: "refused", message: cause.message } };
  }

  try {
    return await operation();
  } finally {
    left.forEach((leave) => leave());
  }
};
