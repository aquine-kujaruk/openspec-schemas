import { protectedAreas } from "./layout.ts";
import { writeRequestOfHook } from "../domain/schemas/write-request.schema.ts";
import { hookInput, projectOf } from "../../shared/framework/hook-input.ts";
import { runtime } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import { configureChangeControlController } from "./controllers/change-control.controller.ts";

const filesOf = writeRequestOfHook;

import type { PlantBuildingWorkOrders, PlantProducts } from "../../plant-types.ts";

export function composeChangeControl(products: PlantProducts, building: PlantBuildingWorkOrders) {
  return configureChangeControlController({
    async configuration(root) {
      const [registered, config] = await Promise.all([products.projectProducts(root), products.readProjectConfig(root)]);

      const lines = registered.map((line) => ({
        name: line.name, folder: line.root, roots: products.productRoots(line.config), acceptance: line.config.acceptance,
      }));

      return {
        root,
        lines,
        protectedAreas: protectedAreas(lines.map(({ acceptance }) => acceptance), config?.protectedAreas),
        restrictedAreas: config?.restrictedAreas ?? [],
      };
    },
    async released(root) {
      return (await building(root)).map(({ name, schema, product, builds }) => ({
        name, process: schema, line: product, builds,
      }));
    },
    hookInput,
    filesOf,
    projectOf,
    workingDirectory: runtime.workingDirectory,
    projectDirectory: () => runtime.environment().CLAUDE_PROJECT_DIR,
  }, terminal);
}
