import { rmSync } from "node:fs";
import { describe, expect, it, onTestFinished } from "vitest";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { linkTypeTooling, scratchProject, typeSection, write } from "../support/factory-fixtures.ts";

const { self } = new ProcessAdapter();

describe("Rule: A product's own tsconfig overrides the schema's options", () => {
  const JSX_RUNTIME = [
    "export namespace JSX {",
    "  interface IntrinsicElements { [name: string]: unknown }",
    "  interface Element {}",
    "}",
    "export function jsx(type: unknown, props: unknown, key?: string): JSX.Element;",
    "export function jsxs(type: unknown, props: unknown, key?: string): JSX.Element;",
    "export const Fragment: unique symbol;",
    "",
  ].join("\n");
  const features = {
    "Promise.withResolvers": { file: "src/feature.ts", source: "export const open = Promise.withResolvers<number>();\n" },
    "node:crypto": { file: "src/feature.ts", source: 'import { randomUUID } from "node:crypto";\nexport const id = randomUUID();\n' },
    "document.title": { file: "src/feature.ts", source: "export const title = document.title;\n" },
    "import.meta.env": { file: "src/main.tsx", source: "export const mode = import.meta.env.MODE;\n" },
    "a JSX element": { file: "src/main.tsx", source: "export const view = <div />;\n" },
  } as const;

  it.each([
    { schema: "clean-backend", projectOptions: "nothing", feature: "Promise.withResolvers", outcome: "passes" },
    { schema: "clean-backend", projectOptions: "nothing", feature: "node:crypto", outcome: "passes" },
    { schema: "clean-backend", projectOptions: "nothing", feature: "document.title", outcome: "fails" },
    { schema: "clean-backend", projectOptions: "lib es2024 and dom", feature: "document.title", outcome: "passes" },
    { schema: "clean-react", projectOptions: "nothing", feature: "import.meta.env", outcome: "passes" },
    { schema: "clean-react", projectOptions: "nothing", feature: "a JSX element", outcome: "passes" },
  ] as const)("a `$schema` product whose tsconfig sets `$projectOptions` and that uses `$feature` type-checks as `$outcome`", ({ schema, projectOptions, feature, outcome }) => {
    const root = scratchProject("implementer-line-");
    onTestFinished(() => rmSync(root, { recursive: true, force: true }));
    const react = schema === "clean-react";
    linkTypeTooling(root, { vite: react });
    write(root, "factory.config.ts", `export default { schema: "${schema}"${react ? "" : ', transports: ["cli"]'} };\n`);
    if (react) write(root, "node_modules/react/jsx-runtime.d.ts", JSX_RUNTIME);
    if (projectOptions !== "nothing")
      write(root, "tsconfig.json", JSON.stringify({ compilerOptions: { lib: ["es2024", "dom"] } }));
    const { file, source } = features[feature];
    write(root, file, source);
    if (!react) write(root, "src/main.ts", "export const main = () => 42;\n");
    const section = typeSection(self(root, ["line", "check"]).output);
    expect(section.includes("error TS"), section).toBe(outcome === "fails");
    expect(section.includes("no type errors"), section).toBe(outcome === "passes");
    expect(section.includes(file), section).toBe(outcome === "fails");
  });
});
