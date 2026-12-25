import type { WorkstreamDeclaration } from "factory/sdk";
import { infrastructure } from "./infrastructure.rules.ts";
import { integration } from "./integration.rules.ts";

/** Repository implementations and adapter interfaces, and their integration tests with the in-memory adapters they run over, typed by the adapter interfaces. */
export default {
  layers: (o) => [infrastructure(o), integration(o)],
  tests: ["integration"],
} satisfies WorkstreamDeclaration;
