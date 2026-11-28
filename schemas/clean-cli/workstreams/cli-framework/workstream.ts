import type { WorkstreamDeclaration } from "factory/sdk";
import { controllers } from "./controllers.rules.ts";
import { handlers } from "./handlers.rules.ts";

export default {
  layers: (options) => [controllers(options), handlers(options)],
  examples: [
    new URL("../../../shared/frameworks/backend/controllers.examples.md", import.meta.url).pathname,
    new URL("../../../shared/frameworks/backend/handlers.examples.md", import.meta.url).pathname,
  ],
} satisfies WorkstreamDeclaration;
