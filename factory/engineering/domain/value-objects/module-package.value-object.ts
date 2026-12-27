import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ModulePackageSchema, type ModulePackageParams } from "../schemas/module-package.schema.ts";

/** What the test runner, the installer and the command write for themselves, some with the path of the project: reading it proves nothing about the module. */
const WRITTEN_BY_TOOLS = [
  "!node_modules/.vite/**", "!node_modules/.vite-temp/**", "!node_modules/.vitest-cache/**",
  "!node_modules/.cache/**", "!**/.factory-*", "!node_modules/.bin/**", "!.fallow/**", "!**/.fallow-verified",
];

/** The open changes: the rules and the tests of a module walk past their folder and take nothing from it. */
const OPEN_CHANGES = ["!openspec", "!openspec/changes/**"];

/** What a release writes in the command's own repository when it is installed there: copies of what the working tree already holds. */
const WRITTEN_BY_A_RELEASE = [
  "!package.json", "!pnpm-lock.yaml", "!apm.yml", "!apm.lock.yaml", "!AGENTS.md", "!.claude/**", "!.agents/**", "!.codex/**", "!openspec/schemas/**",
  "!node_modules/factory/**", "!node_modules/.pnpm/factory@*/**", "!node_modules/.pnpm/lock.yaml",
];

const TEST_KINDS = ["unit", "integration", "acceptance"];

export class ModulePackageValueObject {
  readonly manifest: string;
  readonly viteConfig: string;

  private constructor(props: ModulePackageParams) {
    const { scope, module, product, toProjectRoot, imports, workingTree } = validateSchema(this, ModulePackageSchema, props);
    const dependencies = Object.fromEntries([...new Set(imports)].sort().map((name) => ["@" + scope + "/" + name, "workspace:*"]));

    const manifest = {
      name: "@" + scope + "/" + module,
      private: true,
      type: "module",
      ...(imports.length ? { dependencies } : {}),
    };

    this.manifest = JSON.stringify(manifest, null, 2) + "\n";

    // Each step of the chain is kept on its own: the rules read the other modules, and the tests only what they use.
    const scoped = ["--module", this.shellWord(module), ...(product ? ["--product", this.shellWord(product)] : [])].join(" ");

    const steps = workingTree
      ? ["node factory/main.ts line check " + scoped, "vitest run --project factory " + this.shellWord("factory/" + module + "/test")]
      : ["factory line check " + scoped, ...TEST_KINDS.map((kind) => "factory gauge run " + kind + " " + scoped)];

    const check = ["cd " + this.shellWord(toProjectRoot), ...steps].join(" && ");
    const ignored = [...WRITTEN_BY_TOOLS, ...OPEN_CHANGES, ...(workingTree ? WRITTEN_BY_A_RELEASE : [])];

    const input = [
      "{ auto: true }",
      ...ignored.map((pattern) => "{ pattern: " + JSON.stringify(pattern) + ', base: "workspace" }'),
    ].join(", ");

    // Every module has this file with the same shape: past four lines, `duplication-below-threshold` would count each copy.
    this.viteConfig = [
      'import { defineConfig } from "vite-plus";',
      "",
      "export default defineConfig({ run: { tasks: { check: {",
      "  command: " + JSON.stringify(check) + ",",
      "  cache: { input: [" + input + "], output: [] },",
      "} } } });",
      "",
    ].join("\n");
  }

  static ["of"](props: ModulePackageParams): ModulePackageValueObject {
    return new ModulePackageValueObject(props);
  }

  private shellWord(value: string): string {
    return /^[\w./-]+$/.test(value) ? value : "'" + value.replaceAll("'", "'\\''") + "'";
  }
}
