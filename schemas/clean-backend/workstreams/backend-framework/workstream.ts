import type { WorkstreamDeclaration } from "factory/sdk";
import { controllers } from "./controllers.rules.ts";
import { handlers } from "./handlers.rules.ts";
import { lambda } from "./lambda.rules.ts";

export default {
  layers: (options) => [controllers(options), handlers(options), lambda(options)],
  tests: ["e2e"],
  examples: [
    new URL("../../../shared/frameworks/backend/controllers.examples.md", import.meta.url).pathname,
    new URL("../../../shared/frameworks/backend/handlers.examples.md", import.meta.url).pathname,
    new URL("./lambda.examples.md", import.meta.url).pathname,
  ],
} satisfies WorkstreamDeclaration;
