import { BaseController } from "../../../shared/framework/router/index.ts";
import { ListProcessesUseCase } from "../../application/use-cases/list-processes.use-case.ts";
import { PrepareLineUseCase } from "../../application/use-cases/prepare-line.use-case.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";

import { ProcessRepositoryImplementation } from "../../infrastructure/repository-implementations/process.repository-implementation.ts";
import type { CatalogAdapterInterface } from "../../infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import type { PlantRepositoryInterface } from "../../application/repository-interfaces/plant.repository-interface.ts";

type ListedProduct = { name: string; root: string; schema: string };

export type EngineeringPorts = {
  catalog: CatalogAdapterInterface;
  installedSchemas(): Promise<string[] | undefined>;
  listProducts(): Promise<ListedProduct[]>;
  prepareLine(): Promise<{ repository: PlantRepositoryInterface; line: string }>;
};

let wiring: {
  ports: EngineeringPorts;
  terminal: Terminal;
  listProcesses: ListProcessesUseCase;
};

export function configureEngineeringController(ports: EngineeringPorts, terminal: Terminal): typeof EngineeringController {
  const listProcessesCase = new ListProcessesUseCase(new ProcessRepositoryImplementation(ports.catalog));

  wiring = { ports, terminal: terminal, listProcesses: listProcessesCase };

  return EngineeringController;
}

export class EngineeringController extends BaseController {
  static async schemas(args: string[]): Promise<number> {
    const listed = (await wiring.listProcesses.execute(await wiring.ports.installedSchemas())).map((process) => ({
      name: process.name,
      description: process.description,
      workstreams: process.workCenters.map(({ id }) => id),
      ...(process.pilot ? { spike: process.pilot } : {}),
    }));

    const lines = await wiring.ports.listProducts();

    if (args.includes("--json")) {
      wiring.terminal.write(JSON.stringify(lines.length ? { schemas: listed, products: lines } : listed, null, 2));

      return 0;
    }

    for (const { name, description, workstreams, spike } of listed)
      wiring.terminal.write(
        `${name}\n  ${description}\n  ${workstreams.length ? `workstreams: ${workstreams.join(", ")}` : "no workstreams: its tasks name none"}${spike ? `\n  spike: ${spike} builds the approved spikes first` : ""}`,
      );

    if (lines.length) {
      wiring.terminal.write("\nproducts (a change builds one, made with its schema)");
      for (const { name, root, schema } of lines) wiring.terminal.write(`${name}\n  folder: ${root}\n  schema: ${schema}`);
    }

    return 0;
  }

  static async prepare(): Promise<number> {
    const { repository, line } = await wiring.ports.prepareLine();
    const folders = await new PrepareLineUseCase(repository).execute(line);
    wiring.terminal.write(folders.length ? folders.map((folder) => `created ${folder}`).join("\n") : "nothing to prepare");

    return 0;
  }
}
