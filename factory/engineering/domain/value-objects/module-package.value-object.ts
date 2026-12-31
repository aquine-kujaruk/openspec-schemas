import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ModulePackageSchema, type ModulePackageParams } from "../schemas/module-package.schema.ts";

/** The `vite.config.ts` earlier releases generated in a module, in any of their layouts, once its white space and its last commas are gone. */
const KEPT_CHECK = new RegExp("^" + [
  'import\\{defineConfig\\}from"vite-plus";exportdefaultdefineConfig\\(\\{run:\\{tasks:\\{check:\\{',
  'command:"cd[\\w./\'-]+&&(?:pnpmexec)?(?:factory|nodefactory/main\\.ts)linecheck--module(?:[^"\\\\]|\\\\.)*"',
  '(?:,cache:\\{input:\\[\\{auto:true\\}((?:,\\{pattern:"![^"]*",base:"workspace"\\})*)\\],output:\\[\\]\\})?',
  "\\}\\}\\}\\}\\);$",
].join(""));

/** The files of a run, at any depth, which those files left out too. */
const LEFT_BY_A_RUN = /^\*\*\/\.(?:factory-\*|fallow-verified)$/;

/** What those files left out of the reading of a check; any other pattern was written by hand. */
const LEFT_OUT = new Set([
  "node_modules/.vite/**", "node_modules/.vite-temp/**", "node_modules/.vitest-cache/**", "node_modules/.cache/**",
  "node_modules/.bin/**", ".fallow/**", "openspec", "openspec/changes/**", "package.json", "pnpm-lock.yaml",
  "apm.yml", "apm.lock.yaml", "AGENTS.md", ".claude/**", "openspec/schemas/**", "node_modules/factory/**",
  "node_modules/.pnpm/factory@*/**", "node_modules/.pnpm/lock.yaml", "node_modules/.vite-temp", "node_modules/.vitest-cache",
  "node_modules/.cache/factory/**", ".agents/**", ".codex/**",
]);

export class ModulePackageValueObject {
  readonly manifest: string;

  private constructor(props: ModulePackageParams) {
    const { scope, module, imports } = validateSchema(this, ModulePackageSchema, props);
    const dependencies = Object.fromEntries([...new Set(imports)].sort().map((name) => ["@" + scope + "/" + name, "workspace:*"]));

    const manifest = {
      name: "@" + scope + "/" + module,
      private: true,
      type: "module",
      ...(imports.length ? { dependencies } : {}),
    };

    this.manifest = JSON.stringify(manifest, null, 2) + "\n";
  }

  static ["of"](props: ModulePackageParams): ModulePackageValueObject {
    return new ModulePackageValueObject(props);
  }

  /** Whether the text of a `vite.config.ts` is what an earlier release generated for a module, untouched. */
  static isKeptCheck(text: string): boolean {
    const found = KEPT_CHECK.exec(text.replace(/\s+/g, "").replace(/,(?=[\]}])/g, ""));

    return found !== null && [...(found[1] ?? "").matchAll(/pattern:"!([^"]*)"/g)].every(([, pattern]) => LEFT_OUT.has(pattern!) || LEFT_BY_A_RUN.test(pattern!));
  }
}
