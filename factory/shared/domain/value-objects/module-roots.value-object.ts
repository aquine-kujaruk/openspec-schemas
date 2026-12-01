import type { Options } from "../schemas/line-types.schema.ts";

import { ModuleRootsSchema, type ModuleRootsParams, type TestKind } from "../schemas/module-roots.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

export class ModuleRootsValueObject {
  private readonly acceptance?: string;
  private readonly integration?: string;
  private readonly unit?: string;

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

    return {
      ...options,
      acceptance: local(options.acceptance),
      integration: local(options.integration),
      unit: local(options.unit),
    };
  }

  private static template(root: string): string {
    return root.includes("{module}") ? root : root + "/{module}";
  }
}
