import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ModulePackageSchema, type ModulePackageParams } from "../schemas/module-package.schema.ts";

/** What the test runner and the command write for themselves: reading it proves nothing about the module. */
const WRITTEN_BY_TOOLS = [
  "!node_modules/.vite/**", "!node_modules/.vite-temp", "!node_modules/.vitest-cache",
  "!node_modules/.cache/factory/**", "!**/.factory-*",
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
    // The release writes its version in the manifest of the command's repository, which no check of a module depends on.
    const ignored = workingTree ? [...WRITTEN_BY_TOOLS, "!package.json"] : WRITTEN_BY_TOOLS;

    this.viteConfig = [
      'import { defineConfig } from "vite-plus";',
      "",
      "export default defineConfig({",
      "  run: {",
      "    tasks: {",
      "      check: {",
      "        command: " + JSON.stringify(check) + ",",
      "        cache: {",
      "          input: [",
      "            { auto: true },",
      ...ignored.map((pattern) => "            { pattern: " + JSON.stringify(pattern) + ', base: "workspace" },'),
      "          ],",
      "          output: [],",
      "        },",
      "      },",
      "    },",
      "  },",
      "});",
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
