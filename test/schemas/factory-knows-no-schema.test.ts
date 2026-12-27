import { globSync, readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { z } from "zod";
import ts from "typescript";
import { expect, it } from "vitest";
import { schema } from "../../factory/plant.ts";
import { PACKAGE_ROOT } from "../../factory/shared/infrastructure/adapters/process.adapter.ts";

const catalogues = await Promise.all(schema.schemaNames().map((name) => schema.loadSchema(name)));
const modulePattern = "module-root/*";
const layoutSchema = z.array(z.object({ paths: z.array(z.string()), regularExpression: z.boolean().optional() }));

const forbiddenNames: () => Set<string> = () => {
  const names = new Set(["transports"]);

  for (const { definition, workstreams } of catalogues) {
    names.add(definition.name);

    for (const [id, workstream] of Object.entries(workstreams)) {
      names.add(id);

      for (const layer of workstream.layers({ ...definition.defaults, modules: modulePattern })) {
        for (const zone of layer.fallow?.zones ?? []) {
          for (const pattern of zone.patterns) {
            if (!pattern.startsWith(`${modulePattern}/`)) continue;

            for (const folder of pattern.slice(modulePattern.length + 1).split("/").slice(0, -1)) {
              if (/^[\w-]+$/.test(folder)) names.add(folder);
            }
          }
        }
      }
    }
  }

  for (const file of globSync("schemas/**/RUBRIC.md", { cwd: PACKAGE_ROOT })) {
    for (const [, id] of readFileSync(join(PACKAGE_ROOT, file), "utf8").matchAll(/^\|\s*(\w+)\s*\|/gm)) {
      if (id !== "ID") names.add(id);
    }
  }

  const layout = join(PACKAGE_ROOT, "schemas/shared/layout.json");

  for (const { paths, regularExpression } of layoutSchema.parse(JSON.parse(readFileSync(layout, "utf8")))) {
    for (const path of paths) {
      if (!regularExpression && !path.startsWith("{") && !isAbsolute(path)) names.add(path);
    }
  }

  return names;
};

it("collects forbidden names from the schema catalogues and layout", () => {
  expect([...forbiddenNames()]).toEqual(expect.arrayContaining([
    "clean-backend", "app-domain", "domain", "entities", "S26", "openspec/specs",
  ]));
});

it("keeps factory modules generic over the shipped catalogues", () => {
  const forbidden = forbiddenNames();
  const seams = new Set(["factory/sdk.ts", "factory/plant.ts"]);
  const findings: string[] = [];

  for (const file of globSync("factory/**/*.ts", { cwd: PACKAGE_ROOT }).sort()) {
    // A test names what it builds with; only the code of a context stays generic.
    if (seams.has(file) || /^factory\/[^/]+\/(?:test|node_modules)\//.test(file)) continue;

    const source = ts.createSourceFile(file, readFileSync(join(PACKAGE_ROOT, file), "utf8"), ts.ScriptTarget.Latest, true);

    const visit = (node: ts.Node): void => {
      if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) && forbidden.has(node.text)) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        findings.push(`${file}:${line + 1} ${JSON.stringify(node.text)}`);
      }

      ts.forEachChild(node, visit);
    };

    visit(source);
  }

  expect(findings).toEqual([]);
});

/** A hidden name after `**`, alone or among the options of a brace. A pattern that starts with `!` is of another tool: Node has no such form. */
const HIDDEN_AT_ANY_DEPTH = /^(?!!).*\*\*\/(?:\.|\{(?:[^}]*,)?\.)/;

it.each([
  { pattern: "**/.*", refused: true },
  { pattern: "src/**/.mocharc.json", refused: true },
  { pattern: "**/{package.json,.taprc}", refused: true },
  { pattern: ".github/**/*.yml", refused: false },
  { pattern: "**/*.{ts,tsx}", refused: false },
  { pattern: "!**/.factory-*", refused: false },
])("a search for $pattern is refused: $refused", ({ pattern, refused }) => {
  expect(HIDDEN_AT_ANY_DEPTH.test(pattern)).toBe(refused);
});

it("searches for no hidden name at any depth, which Node 24 answers with nothing: list the folders with readdirSync", () => {
  const findings: string[] = [];

  for (const file of globSync("{factory,schemas}/**/*.ts", { cwd: PACKAGE_ROOT }).sort()) {
    if (/(?:^|\/)(?:test|node_modules)\/|\.test\.ts$|\.steps\.ts$/.test(file)) continue;

    const source = ts.createSourceFile(file, readFileSync(join(PACKAGE_ROOT, file), "utf8"), ts.ScriptTarget.Latest, true);

    const visit = (node: ts.Node): void => {
      if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) && HIDDEN_AT_ANY_DEPTH.test(node.text)) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        findings.push(`${file}:${line + 1} ${JSON.stringify(node.text)}`);
      }

      ts.forEachChild(node, visit);
    };

    visit(source);
  }

  expect(findings).toEqual([]);
});
