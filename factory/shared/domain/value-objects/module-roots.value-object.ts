import type { Options } from "../schemas/line-types.schema.ts";

import { ModuleRootsSchema, type ModuleRootsParams, type TestKind } from "../schemas/module-roots.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

export class ModuleRootsValueObject {
  private readonly acceptance?: string;
  private readonly integration?: string;
  private readonly unit?: string;
  private readonly e2e?: string;

  private constructor(props: ModuleRootsParams) {
    validateSchema(this, ModuleRootsSchema, props);
  }

  static ["of"](options: ModuleRootsParams): ModuleRootsValueObject {
    return new ModuleRootsValueObject(options);
  }

  testRoot(kind: TestKind, module: string): string {
    return ModuleRootsValueObject.template(this[kind] ?? kind).replace("{module}", () => module);
  }

  testPattern(kind: TestKind, rest = "**"): string {
    return this.testRoot(kind, "*") + "/" + rest;
  }

  testPath(kind: TestKind, rest: string): string {
    const template = ModuleRootsValueObject.template(this[kind] ?? kind);
    const root = template.split("{module}").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

    return "^" + root.join("([^/]+)") + "/" + rest + "$";
  }

  static localize<Config extends Options>(options: Config): Config {
    if (!options.modulePackages) return options;
    const modules = options.modules.replace(/\/\*$/, "");
    const local = (root: string) => root.includes("{module}") ? root : modules + "/{module}/" + root;
    const shared = [options.acceptance, options.integration, options.unit, options.e2e].filter((root) => !root.includes("{module}"));

    const outside = [...new Set(shared.map((root) => ModuleRootsValueObject.folderOf(root)))]
      .filter((folder) => folder !== modules && !modules.startsWith(folder + "/"));

    return {
      ...options,
      acceptance: local(options.acceptance),
      integration: local(options.integration),
      unit: local(options.unit),
      e2e: local(options.e2e),
      testsOutsideModules: shared.length ? outside : options.testsOutsideModules,
    };
  }

  /** The folder a root shares with the other roots: its parent, or the root itself when it has none. */
  private static folderOf(root: string): string {
    return root.includes("/") ? root.slice(0, root.lastIndexOf("/")) : root;
  }

  private static template(root: string): string {
    return root.includes("{module}") ? root : root + "/{module}";
  }
}
