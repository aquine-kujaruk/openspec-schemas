import { join } from "node:path";
import { configureFloorController } from "./controllers/floor.controller.ts";
import { fileSystem } from "../../shared/infrastructure/adapters/file-system.adapter.ts";
import { StageStartAdapter } from "../infrastructure/adapters/stage-start.adapter.ts";
import { CHANGES, GATE, type OpenSpecAdapterInterface } from "../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { PROJECT_ROOT as root, runtime, self } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import type { PlantEngineering } from "../../plant-types.ts";

export function composeFloor(
  records: OpenSpecAdapterInterface,
  { products, schema }: PlantEngineering,
  validate: (root: string, name: string) => Promise<{ schema: string; ready: boolean } | null>,
  assess: (name: string) => Promise<{ rule: string; message: string }[]>,
) {
  const directory = join(root, CHANGES);

  return configureFloorController({
    root,
    process: runtime,
    files: fileSystem,
    runner: async () => (await products.readProjectConfig(root))?.implement?.runner ?? "session",
    orders: records,
    validate,
    builds: async (name) => (await schema.loadSchema(name)).definition.workstreams.length > 0,
    starting: new StageStartAdapter(directory, GATE, (args) => self(root, args)),
    findings: assess,
    preparation: async (name) => {
      const item = records.readChange(root, name);
      if (!item?.schema) return { code: false };

      return { code: (await schema.loadSchema(item.schema)).definition.workstreams.length > 0, line: item.product };
    },
    activeChanges: () => records.activeChanges(root),
    productOf: (name) => records.readChange(root, name)?.product,
  }, terminal);
}
