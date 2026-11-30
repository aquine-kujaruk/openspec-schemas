import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join } from "node:path";
import { PlantRecordSchema, type PlantAdapterInterface, type PlantRecordParams, type Product, type RootsResponse } from "../adapter-interfaces/plant.adapter-interface.ts";

const fileSystem = new FileSystemAdapter();

const DEFAULT_BASE = [
  "shared/domain",
  "shared/application",
  "shared/infrastructure",
];

export class PlantAdapter implements PlantAdapterInterface {
  private readonly root: string;
  private readonly readProducts: (root: string) => Promise<Product[]>;

  constructor(root: string, readProducts: (root: string) => Promise<Product[]>) {
    this.root = root;
    this.readProducts = readProducts;
  }

  async readPlant(): Promise<PlantRecordParams> {
    const products = await this.readProducts(this.root);

    return PlantRecordSchema.parse({
      root: this.root,
      lines: products.map(({ name, root, schema, config }) => ({
        name,
        folder: root,
        process: schema,
        roots: config,
      })),
    });
  }

  async prepareRoots(root: string, roots: RootsResponse): Promise<string[]> {
    const created: string[] = [];

    const make = (dir: string) => {
      if (fileSystem.existsSync(join(root, dir))) return;
      fileSystem.mkdirSync(join(root, dir), { recursive: true });
      created.push(dir);
    };

    const moduleRoot = roots.modules.replace(/\/\*$/, "");

    if (!fileSystem.existsSync(join(root, moduleRoot))) {
      make(moduleRoot);
      for (const dir of roots.base ?? DEFAULT_BASE) make(`${moduleRoot}/${dir}`);
    }

    make(roots.acceptance);
    make(roots.integration);
    make(roots.unit);

    return created;
  }
}
