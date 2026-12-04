import { ARCHITECTURE_SPECS, PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { FileSystemAdapter } from "../../../factory/shared/infrastructure/adapters/file-system.adapter.ts";
import { parse } from "yaml";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { realpathSync, symlinkSync } from "node:fs";

const fileSystem = new FileSystemAdapter();

const { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = fileSystem;

export const write = (root: string, path: string, text: string): void => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

/**
 * Gives a scratch project the type tooling it would install itself: the repository's own `typescript` and
 * `@types`, and with `vite` its client types. Only those entries are linked, so the project's own cache
 * folder under `node_modules` stays its own.
 */
export const linkTypeTooling = (root: string, options: { vite?: boolean } = {}): void => {
  const modules = join(PACKAGE_ROOT, "node_modules");
  const link = (name: string, source: string) => {
    mkdirSync(dirname(join(root, "node_modules", name)), { recursive: true });
    symlinkSync(realpathSync(source), join(root, "node_modules", name), "dir");
  };

  link("typescript", join(modules, "typescript"));
  link("@types", join(modules, "@types"));

  if (options.vite) {
    const vitest = createRequire(join(modules, "vitest", "package.json"));
    link("vite", dirname(vitest.resolve("vite/package.json")));
  }
};

export const ONE_SCHEMA = 'export default { schema: "clean-backend", transports: ["cli"] };\n';

export const scratchProject = (prefix: string): string => {
  const root = mkdtempSync(join(tmpdir(), prefix));
  write(root, "factory.config.ts", ONE_SCHEMA);

  return root;
};

export const delta = (useCase = "get-order") => `## Purpose

Getting one order by its identifier, so that whoever serves a customer sees what it holds (${useCase}).

## ADDED Requirements

### Requirement: An order is found by its identifier

\`@by:agent\`

The system SHALL return the order that carries the given identifier.

#### Scenario Outline: looking for \`<id>\` finds \`<found>\`

- **GIVEN** an order \`<id>\` <!-- orderExists -->
- **WHEN** the order \`<id>\` is looked for <!-- getOrder -->
- **THEN** the order \`<found>\` is found <!-- orderFound -->

##### Examples:

  | id | found |
  | -- | ----- |
  | A1 | A1    |
`;

export const block = (
  kind: "Decision" | "Procedure",
  slug: string,
  tags: string[],
  body = "The system SHALL keep this rule.\n\n**Why** It was agreed.",
) =>
  `### ${kind}: ${slug} · A standing rule\n\n${[...tags, ...(tags.some((t) => t.startsWith("@by:") || t.startsWith("@origin:")) ? [] : ["@by:agent"])].join(" ")}\n\n${body}`;

export type PlanParts = {
  decisions?: string[];
  procedures?: string[];
  phases?: boolean[];
  proves?: string[];
  feedback?: string[];
  questions?: string[];
  bare?: boolean;
  approved?: string | null;
};

const planText = (name: string, parts: PlanParts = {}): string =>
  [
    `---\nname: ${name}\n${parts.approved === null ? "" : `approved_at: ${parts.approved ?? "2026-11-12"}\n`}---`,
    `# ${name}`,
    "## Goal\n\nOrders can be listed.",
    "## Decisions",
    ["## Open questions", ...(parts.questions ?? []).map((q) => `- ${q}`)].join(
      "\n\n",
    ),
    ["## Architecture decisions", ...(parts.decisions ?? [])].join("\n\n"),
    ["## Procedures", ...(parts.procedures ?? [])].join("\n\n"),
    "## Phases",
    ...(parts.phases ?? [false]).map((done, i) =>
      [
        `### Phase ${i + 1}: Step ${i + 1} works`,
        ...(i === (parts.phases?.length ?? 1) - 1 && parts.proves?.length ? [`**Proves** ${parts.proves.join(", ")}`] : []),
        `- [${done ? "x" : " "}] ${parts.bare ? "" : "app-domain: "}build \`step${i + 1}.ts\`\n- [${done ? "x" : " "}] ${parts.bare ? "" : "modules: "}verify the phase: \`pnpm run test\``,
      ].join("\n\n"),
    ),
    [
      "## Feedback",
      (parts.feedback ?? []).map((f) => `- ${f}`).join("\n"),
    ].join("\n\n"),
    "## Next step",
  ].join("\n\n");

export const change = (
  root: string,
  name: string,
  {
    parts = {},
    deltas = { "orders/get-order": delta() },
    created = "2026-11-13",
    schema = "clean-backend",
    product,
    stage,
  }: {
    parts?: PlanParts;
    deltas?: Record<string, string>;
    created?: string;
    schema?: string;
    product?: string;
    stage?: string;
  } = {},
): void => {
  const folder = `openspec/changes/${name}`;
  const marked = Object.keys(deltas).length ? "" : "skip_specs: true\n";
  const metadata = join(root, folder, ".openspec.yaml");
  const saved = existsSync(metadata) ? parse(readFileSync(metadata, "utf8"))?.["x-stage"] : undefined;
  const previousStage = typeof saved === "string" ? saved : undefined;
  const started = stage ?? previousStage;
  const builds = product ? `x-product: ${product}\n` : "";

  write(
    root,
    `${folder}/.openspec.yaml`,
    `schema: ${schema}\ncreated: ${created}\n${marked}${builds}${started ? `x-stage: ${JSON.stringify(started)}\n` : ""}`,
  );

  for (const [spec, text] of Object.entries(deltas))
    write(root, `${folder}/specs/${spec}/spec.md`, text);

  write(
    root,
    `${folder}/plan.md`,
    planText(name, { bare: schema !== "clean-backend", ...parts, proves: Object.keys(deltas) }),
  );
};

export const readyChange = (
  root: string,
  name: string,
  {
    done = false,
    schema = "clean-backend",
    product,
  }: { done?: boolean; schema?: string; product?: string } = {},
): void => {
  change(root, name, { parts: { phases: [done] }, schema, product, stage: done ? undefined : "Phase 1: Step 1 works" });
};

export const hasLayerSpecs = (): boolean => existsSync(join(PACKAGE_ROOT, ARCHITECTURE_SPECS));

export const SKIPPED_WITHOUT_SPECS = `skipped: ${ARCHITECTURE_SPECS} is absent`;
