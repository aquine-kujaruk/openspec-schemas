import type { FactoryConfig, WorkstreamDeclaration } from "../../../shared/domain/schemas/line-types.schema.ts";

/** A product as its schema and its configuration say it. */
export type ProductSource = {
  name: string;
  root: string;
  config: FactoryConfig;
  elsewhere: string[];
  workstreams: Record<string, WorkstreamDeclaration>;
};

/** Where each part of a product is, as globs from the root of the project. */
export type ProductPlaceResponse = {
  product: string | undefined;
  workstreams: { id: string; tests: ("acceptance" | "integration" | "unit" | "e2e")[]; acrossModules: boolean; patterns: string[] }[];
  modules: { name: string; folders: string[] }[];
  /** What the whole product is, and what under it is not of it. */
  files: string[];
  leftOut: string[];
  rules: string[];
  packages: string[];
  /** The manifests of the project and of the product, which only the rules over the whole product read. */
  manifests: string[];
  settings: string[];
  /** The package whose lines the lockfile is compared without: the release a repository installs of itself. */
  ownRelease: string | undefined;
};

export interface ProductPlaceAdapterInterface {
  placesOf(products: (string | undefined)[]): Promise<ProductPlaceResponse[]>;
  filesMatching(place: ProductPlaceResponse, patterns: string[]): string[];
  /** Every file those reach through imports; it throws naming an import it cannot resolve. */
  reachedFrom(files: string[], place: ProductPlaceResponse): string[];
}
