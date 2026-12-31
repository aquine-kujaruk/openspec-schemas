import { matchesGlob } from "node:path";
import type { ProductPlaceAdapterInterface, ProductPlaceResponse } from "../../../infrastructure/adapter-interfaces/product-place.adapter-interface.ts";
import { QualityException } from "../../../domain/exceptions/quality.exceptions.ts";

/** A product whose files and imports the test names. */
export class InMemoryProductPlaceAdapter implements ProductPlaceAdapterInterface {
  private readonly place: ProductPlaceResponse;
  /** The files each file imports; one that leads nowhere says so. */
  private readonly imports: Record<string, string[]>;

  constructor(place: ProductPlaceResponse, imports: Record<string, string[]>) {
    this.place = place;
    this.imports = imports;
  }

  async placesOf(products: (string | undefined)[]): Promise<ProductPlaceResponse[]> {
    return products.map((product) => ({ ...this.place, product }));
  }

  filesMatching(_place: ProductPlaceResponse, patterns: string[]): string[] {
    return Object.keys(this.imports).filter((file) => patterns.some((pattern) => matchesGlob(file, pattern)));
  }

  reachedFrom(files: string[]): string[] {
    const reached = new Set<string>();
    const pending = [...files];

    for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
      for (const imported of this.imports[file] ?? []) {
        if (imported.startsWith("nowhere")) throw new QualityException(`${file} imports ${imported}, which leads to no file`);
        if (reached.has(imported)) continue;
        reached.add(imported);
        pending.push(imported);
      }
    }

    return [...reached].filter((file) => !files.includes(file));
  }
}
