import { expect, it } from "vitest";
import { ModulePackageValueObject } from "../../../../domain/value-objects/module-package.value-object.ts";

const billing = { scope: "api", module: "billing", imports: ["shared"] };

it("prints workspace dependencies in the private package manifest", () => {
  expect(JSON.parse(ModulePackageValueObject.of(billing).manifest)).toEqual({
    name: "@api/billing",
    private: true,
    type: "module",
    dependencies: { "@api/shared": "workspace:*" },
  });
});

const COMMAND = "cd ../../../.. && factory line check --module billing --product api && factory gauge run unit --module billing --product api";

const FIRST_LAYOUT = [
  'import { defineConfig } from "vite-plus";', "", "export default defineConfig({",
  "  run: { tasks: { check: { command: " + JSON.stringify(COMMAND) + " } } },", "});", "",
].join("\n");

const LONG_LAYOUT = [
  'import { defineConfig } from "vite-plus";', "", "export default defineConfig({", "  run: {", "    tasks: {", "      check: {",
  "        command: " + JSON.stringify(COMMAND) + ",", "        cache: {", "          input: [", "            { auto: true },",
  '            { pattern: "!node_modules/.vite/**", base: "workspace" },', "          ],", "          output: [],", "        },", "      },",
  "    },", "  },", "});", "",
].join("\n");

const lastLayout = (command: string, pattern = "!openspec/changes/**") => [
  'import { defineConfig } from "vite-plus";', "", "export default defineConfig({ run: { tasks: { check: {",
  "  command: " + JSON.stringify(command) + ",",
  '  cache: { input: [{ auto: true }, { pattern: "' + pattern + '", base: "workspace" }], output: [] },', "} } } });", "",
].join("\n");

it.each([
  { held: "the first layout", text: FIRST_LAYOUT, generated: true },
  { held: "the long layout", text: LONG_LAYOUT, generated: true },
  { held: "the last layout", text: lastLayout(COMMAND), generated: true },
  { held: "the one of the command's own repository", text: lastLayout("cd ../.. && node factory/main.ts line check --module planning && vitest run --project factory factory/planning/test"), generated: true },
  { held: "another command", text: lastLayout("vitest run"), generated: false },
  { held: "a pattern of the project", text: lastLayout(COMMAND, "!fixtures/**"), generated: false },
  { held: "one more line", text: lastLayout(COMMAND) + "export const own = 1;\n", generated: false },
  { held: "a configuration of the project", text: 'import { defineConfig } from "vite";\nexport default defineConfig({});\n', generated: false },
])("says whether a release generated a file with $held: $generated", ({ text, generated }) => {
  expect(ModulePackageValueObject.isKeptCheck(text)).toBe(generated);
});
