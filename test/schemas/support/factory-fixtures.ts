import { ARCHITECTURE_SPECS, PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { FileSystemAdapter } from "../../../factory/shared/infrastructure/adapters/file-system.adapter.ts";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { chmodSync, realpathSync, symlinkSync } from "node:fs";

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

/** What `line check` prints of the types of a project, up to its next check. */
export const typeSection = (report: string): string => {
  const heading = "▶ no-type-errors (whole product)";
  if (!report.includes(heading)) throw new Error(`The check printed no types:\n${report}`);

  return report.split(heading)[1]!.split("▶ ")[0]!;
};

export const ONE_SCHEMA = 'export default { schema: "clean-backend", transports: ["cli"] };\n';

/** What the stand-in factory prints when it refuses. */
export const STAND_IN_REFUSAL = "refused by the factory installed here";

/**
 * Installs a stand-in for the factory in a scratch project: a command that records in `asked.json` the arguments
 * and the `CLAUDE_PROJECT_DIR` it was run with, and exits with `status`, printing a refusal when that is 2.
 */
export const installStandInFactory = (root: string, version: string, status: number): void => {
  write(root, "node_modules/factory/package.json", JSON.stringify({ name: "factory", version, bin: { factory: "./guard.mjs" } }));
  write(root, "node_modules/factory/guard.mjs", [
    'import { writeFileSync } from "node:fs";',
    'writeFileSync("asked.json", JSON.stringify({ args: process.argv.slice(2), project: process.env.CLAUDE_PROJECT_DIR ?? null }));',
    `if (${status} === 2) console.error(${JSON.stringify(STAND_IN_REFUSAL)});`,
    `process.exit(${status});`,
  ].join("\n"));
};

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
  /** The delta specs the last phase says it proves, as plans written before their specs stood apart do. */
  proves?: string[];
  feedback?: string[];
  questions?: string[];
  bare?: boolean;
  approved?: string | null;
};

/** One workstream per phase, as a plan has them; a phase past the last names none. */
const WORKSTREAMS = ["app-domain", "infrastructure", "adapters", "modules"];

/** The blocks of a plan sit in the phase that uses them, one level under it; the phase's own text goes on under its own heading. */
const heldBlocks = ({ decisions = [], procedures = [] }: PlanParts): string => {
  const held = [...decisions, ...procedures].map((text) => `#${text}\n\n`);

  return held.length ? `${held.join("")}#### What is built\n\n` : "";
};

const planText = (name: string, parts: PlanParts = {}): string =>
  [
    `---\nname: ${name}\n${parts.approved === null ? "" : `approved_at: ${parts.approved ?? "2026-11-12"}\n`}---`,
    `# ${name}`,
    "Orders can be listed.",
    ["## Open questions", ...(parts.questions ?? []).map((q) => `- ${q}`)].join(
      "\n\n",
    ),
    "## Architecture decisions",
    "## Procedures",
    "## Phases",
    ...(parts.phases ?? [false]).map((done, i) => {
      const workstream = parts.bare || !WORKSTREAMS[i] ? "" : `${WORKSTREAMS[i]}: `;
      const box = `- [${done ? "x" : " "}] ${workstream}`;
      const proves = i === (parts.phases?.length ?? 1) - 1 && parts.proves?.length ? `**Proves** ${parts.proves.join(", ")}\n\n` : "";

      return `### Phase ${i + 1}: Step ${i + 1} works\n\n${i ? "" : heldBlocks(parts)}The orders are kept, so step ${i + 1} reads them.\n\n${proves}${box}build \`step${i + 1}.ts\`\n${box}verify the phase: \`pnpm run test\``;
    }),
    [
      "## Feedback",
      (parts.feedback ?? []).map((f) => `- ${f}`).join("\n"),
    ].join("\n\n"),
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
  const builds = product ? `x-product: ${product}\n` : "";

  write(
    root,
    `${folder}/.openspec.yaml`,
    `schema: ${schema}\ncreated: ${created}\n${marked}${builds}`,
  );

  for (const [spec, text] of Object.entries(deltas))
    write(root, `${folder}/specs/${spec}/spec.md`, text);

  write(
    root,
    `${folder}/plan.md`,
    planText(name, { bare: schema !== "clean-backend", ...parts }),
  );

  if (stage) startHere(root, name, stage);
};

/** Puts a change in implementation in the checkout at `root`, as a start does. */
export const startHere = (root: string, name: string, phase: string, number = Number(/^Phase (\d+)/.exec(phase)?.[1] ?? 1)): void => {
  for (const checkout of new Set([root, realpathSync(root)])) {
    const hold = new FactoryStateAdapter().fileOf(checkout, name, "hold.json");
    mkdirSync(dirname(hold), { recursive: true });
    writeFileSync(hold, JSON.stringify({ phase, number, failures: 0, waitingFor: "the agent", findings: [] }));
  }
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

// A `gh` of the test's own that keeps issues, sub-issues and labels in a file beside it.
const GH = `#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const file = path.join(__dirname, "github.json");
const github = JSON.parse(fs.readFileSync(file, "utf8"));
const [, endpoint, , method, input] = process.argv.slice(2);
const body = input ? JSON.parse(fs.readFileSync(0, "utf8")) : null;
const [, route, query] = /^repos\\/[^/]+\\/[^/?]+([^?]*)(?:\\?(.*))?$/.exec(endpoint);
const asked = new URLSearchParams(query);
const missing = () => { process.stderr.write("gh: Not Found (HTTP 404)"); process.exit(1); };
const find = (number) => github.issues.find((issue) => issue.number === Number(number)) ?? missing();
const named = (labels) => labels.map((name) => ({ name }));
const [, kind, id, sub] = /^(?:\\/(issues|labels))?(?:\\/([^/]+))?(\\/sub_issues)?$/.exec(route) ?? [];
const page = (issues) => issues.slice((asked.get("page") - 1) * asked.get("per_page"), asked.get("page") * asked.get("per_page"));
const tree = () => github.standing.length ? { tree: github.standing.map((path) => ({ path, type: "blob" })) } : missing();
const answer = () => {
  if (decodeURIComponent(route) === "/git/trees/main:openspec/specs") return tree();
  if (!kind) return { html_url: "https://example.test/acme/shop", default_branch: "main" };
  if (kind === "labels") {
    if (method === "POST") github.labels.push(body.name);
    return github.labels.includes(method === "POST" ? body.name : decodeURIComponent(id)) ? {} : missing();
  }
  if (sub && method === "POST") return find(id).children.push(body.sub_issue_id), {};
  if (sub) return page(find(id).children.map((child) => github.issues.find((issue) => issue.id === child)));
  if (method === "PATCH") return Object.assign(find(id), body, body.labels ? { labels: named(body.labels) } : {});
  if (method === "POST") {
    const number = github.issues.length + 46;
    const issue = { ...body, number, id: number * 10, state: "open", labels: named(body.labels), children: [], created_at: "2026-12-08T10:00:00Z" };
    return github.issues.push(issue), issue;
  }
  if (id) return find(id);
  return page(github.issues.filter((issue) => issue.state === asked.get("state") && issue.labels.some(({ name }) => name === asked.get("labels"))));
};
process.stdout.write(JSON.stringify(answer()));
fs.writeFileSync(file, JSON.stringify(github));
`;

type Issue = { number: number; title: string; body: string; state: string; state_reason?: string; labels: { name: string }[] };

/** A GitHub of the test's own, whose default branch has the `standing` specs: the folder to remove after it, the environment that puts its `gh` first and the issues it holds. */
export const fakeGithub = (standing: string[] = []) => {
  const home = mkdtempSync(join(tmpdir(), "fake-github-"));
  writeFileSync(join(home, "gh"), GH);
  chmodSync(join(home, "gh"), 0o755);
  writeFileSync(join(home, "github.json"), JSON.stringify({ issues: [], labels: [], standing }));

  return {
    home,
    path: `${home}${delimiter}${process.env.PATH}`,
    issues: (): Issue[] => JSON.parse(readFileSync(join(home, "github.json"), "utf8")).issues,
  };
};

export const commitAll = (root: string): void => {
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], { cwd: root, stdio: "pipe" });
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "all");
};
