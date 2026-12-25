import type { Options } from "../schemas/line-types.schema.ts";

import { ModuleRootsSchema, type ModuleRootsParams, type TestKind } from "../schemas/module-roots.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

const KINDS: TestKind[] = ["unit", "acceptance", "integration", "e2e"];

/** The form a file of each kind has after the root of its kind: the test itself and what supports it. */
const FORMS: Record<TestKind, RegExp> = {
  unit: /\.(?:test|fixture)\.tsx?$/,
  integration: /(?:\.(?:test|fixture)\.tsx?|(?:^|\/)adapters\/in-memory-[^/]+\.adapter\.ts)$/,
  acceptance: /(?:\.feature\.(?:steps|test)\.ts|(?:^|\/)repositories\/[^/]+\.repository\.ts|\.fixture\.ts)$/,
  e2e: /\.(?:e2e|fixture)\.ts$/,
};

const CODE = /\.[cm]?[jt]sx?$/;
const TEST_NAME = /\.(?:test|spec|e2e|cy|fixture)\.[cm]?[jt]sx?$|\.feature\.steps\.[cm]?[jt]sx?$/;
const TEST_FOLDERS = new Set(["test", "tests", "__tests__", "__mocks__", "e2e", "cypress", "playwright"]);
const OTHER_RUNNER = /^(?:(?:jest|playwright|cypress)\.config|karma\.conf|ava\.config|wdio\.conf|vitest\.workspace|\.mocharc)\.[a-z]+$|^(?:cypress|jasmine)\.json$|^\.(?:mocharc|taprc)$/;
const OWN_RUNNER = /^(?:vite|vitest|e2e)\.config\.[cm]?ts$/;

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

  /** The kind whose place and form `path` has, if any: the closed list of what a test, or what supports one, may be. */
  kindOf(path: string): TestKind | undefined {
    return KINDS.find((kind) => {
      const rest = new RegExp(this.testPath(kind, "(.+)")).exec(path)?.at(-1);

      return rest !== undefined && FORMS[kind].test(rest);
    });
  }

  /** Whether the name of `path`, or a folder of it, marks a code file as a test or as what supports one. */
  static namesTest(path: string): boolean {
    if (!CODE.test(path)) return false;

    return TEST_NAME.test(ModuleRootsValueObject.nameOf(path)) || path.split("/").slice(0, -1).some((folder) => TEST_FOLDERS.has(folder));
  }

  /** Whether `path` is the configuration of a test runner no product uses. */
  static configuresOtherRunner(path: string): boolean {
    return OTHER_RUNNER.test(ModuleRootsValueObject.nameOf(path));
  }

  /** Whether `path` is the configuration of one of the product's own runners. */
  static configuresOwnRunner(path: string): boolean {
    return OWN_RUNNER.test(ModuleRootsValueObject.nameOf(path));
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

  private static nameOf(path: string): string {
    return path.slice(path.lastIndexOf("/") + 1);
  }

  /** The folder a root shares with the other roots: its parent, or the root itself when it has none. */
  private static folderOf(root: string): string {
    return root.includes("/") ? root.slice(0, root.lastIndexOf("/")) : root;
  }

  private static template(root: string): string {
    return root.includes("{module}") ? root : root + "/{module}";
  }
}
