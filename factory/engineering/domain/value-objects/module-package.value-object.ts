import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ModulePackageSchema, type ModulePackageParams } from "../schemas/module-package.schema.ts";

export class ModulePackageValueObject {
  readonly manifest: string;
  readonly viteConfig: string;

  private constructor(props: ModulePackageParams) {
    const { scope, module, product, toProjectRoot, imports } = validateSchema(this, ModulePackageSchema, props);
    const dependencies = Object.fromEntries([...new Set(imports)].sort().map((name) => ["@" + scope + "/" + name, "workspace:*"]));

    const manifest = {
      name: "@" + scope + "/" + module,
      private: true,
      type: "module",
      ...(imports.length ? { dependencies } : {}),
    };

    this.manifest = JSON.stringify(manifest, null, 2) + "\n";

    const command = ["factory", "module", "check", this.shellWord(module)];
    if (product) command.push("--product", this.shellWord(product));

    const check = "cd " + this.shellWord(toProjectRoot) + " && " + command.join(" ");

    this.viteConfig = [
      'import { defineConfig } from "vite-plus";',
      "",
      "export default defineConfig({",
      "  run: { tasks: { check: { command: " + JSON.stringify(check) + " } } },",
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
