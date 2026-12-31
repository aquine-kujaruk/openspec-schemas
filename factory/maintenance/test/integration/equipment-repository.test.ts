import { MaintenanceException } from "../../domain/exceptions/maintenance.exceptions.ts";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { FindSuspectProceduresUseCase } from "../../application/use-cases/find-suspect-procedures.use-case.ts";
import { MaintainEquipmentUseCase } from "../../application/use-cases/maintain-equipment.use-case.ts";
import { EquipmentEntity } from "../../domain/entities/equipment.entity.ts";
import { MaintenanceKind } from "../../domain/schemas/maintenance-item.schema.ts";
import { EquipmentInspectionService } from "../../domain/services/equipment-inspection.service.ts";
import { EquipmentInstallationService } from "../../domain/services/equipment-installation.service.ts";
import type { EquipmentAuthority } from "../../infrastructure/adapter-interfaces/equipment.adapter-interface.ts";
import { WorktreeAdapter } from "../../../shared/infrastructure/adapters/worktree.adapter.ts";
import { EquipmentAdapter } from "../../infrastructure/adapters/equipment.adapter.ts";
import { EquipmentRepositoryImplementation } from "../../infrastructure/repository-implementations/equipment.repository-implementation.ts";

const VERSION = "1.2.0";
const ASSETS = ".claude/skills/setup/assets";
const FACTORY_SCHEMA = "node_modules/factory/openspec/schemas/clean-cli";
const SCHEMA = "openspec/schemas/clean-cli";
const FLOW = "Enter through the plan skill.";
const installation = new EquipmentInstallationService();
const NOTHING_BUILT = { declared: false, products: [] };
let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "equipment-"));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

const read = (path: string): string => readFileSync(join(root, path), "utf8");

function seedEquipment(): void {
  write(`${ASSETS}/manifest.json`, JSON.stringify({
    package: "backend",
    version: VERSION,
    command: `factory-${VERSION}.tgz`,
    agents: ["claude"],
    schemas: ["clean-cli"],
    phases: ["plan"],
    instructions: { flow: FLOW },
    guards: [],
    packageManager: { name: "apm", version: "0.35.1" },
    project: { testRunner: "factory", typeChecker: { name: "factory", version: VERSION } },
  }));

  write(".claude/skills/plan/SKILL.md", "# Plan\n");
  write(".claude/rules/flow.md", `${FLOW}\n`);
  write("apm.yml", "name: test\n");
  write("AGENTS.md", "Project rule.\n");
  write("package.json", JSON.stringify({ name: "test-project", private: true }));
}

function pnpm(command: string, args: string[], cwd: string) {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });

  return { status: result.status ?? 1, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function packFactory(): void {
  const tarball = join(root, ASSETS);
  write("stub/package.json", JSON.stringify({ name: "factory", version: VERSION }));
  write("stub/openspec/schemas/clean-cli/schema.yaml", "name: clean-cli\n");
  const packed = pnpm("pnpm", ["pack", "--pack-destination", tarball], join(root, "stub"));
  expect(packed.status, packed.stderr).toBe(0);
}

function resources(overrides: Partial<EquipmentAuthority> = {}) {
  return new EquipmentAdapter({
    readProcedures: () => new Map(),
    readBuilt: async () => NOTHING_BUILT,
    worktrees: () => new WorktreeAdapter(root),
    listLegacyProducts: async () => [],
    listProductRoots: async () => [],
    listWebRoots: async () => [],
    environment: () => ({}),
    listKeptChecks: async () => [],
    hasGithubArtifacts: async () => false,
    listDecisionVariables: async () => [],
    originalCheckout: () => undefined,
    copyFile: () => {},
    nodeVersion: "22.22.3",
    loadEnv: (_root, env) => env,
    run: (command, args, cwd) =>
      command === "pnpm" ? pnpm(command, args, cwd) : { status: 0, stdout: "", stderr: "" },
    withoutSection: (own) => installation.withoutSection(own),
    withIgnoreSection: (own, entries) => installation.withIgnoreSection(own, entries),
    pinnedVersion: (command, manifest, lock) => installation.pinnedVersion(command, manifest, lock),
    readRules: async () => [],
    ...overrides,
  });
}

const repository = (overrides?: Partial<EquipmentAuthority>) => new EquipmentRepositoryImplementation(resources(overrides));

it("returns no equipment when an agent does not hold the package manifest", () => {
  expect(repository().findEquipment(root)).toBeNull();
});

const PINNED = `file:./${ASSETS}/factory-${VERSION}.tgz`;

const LOCK_BODY = [
  "lockfileVersion: '9.0'",
  "importers:",
  "  .:",
  "    devDependencies:",
  "      factory:",
  `        specifier: ${PINNED}`,
  `        version: ${PINNED}`,
  "packages:",
  `  factory@${PINNED}:`,
  `    version: ${VERSION}`,
];

it.each([
  ["one YAML document", LOCK_BODY],
  ["several YAML documents, as pnpm 12 writes it", ["---", "packageManager: pnpm@12.23.0", "---", ...LOCK_BODY]],
])("reads the pinned command from a lockfile written as %s", (_shape, lock) => {
  write("package.json", JSON.stringify({ name: "test-project", devDependencies: { factory: PINNED } }));
  write("pnpm-lock.yaml", `${lock.join("\n")}\n`);

  const adapter = new EquipmentAdapter({
    readProcedures: () => new Map(),
    readBuilt: async () => NOTHING_BUILT,
    worktrees: () => new WorktreeAdapter(root),
    listLegacyProducts: async () => [],
    listProductRoots: async () => [],
    listWebRoots: async () => [],
    environment: () => ({}),
    listKeptChecks: async () => [],
    hasGithubArtifacts: async () => false,
    listDecisionVariables: async () => [],
    originalCheckout: () => undefined,
    copyFile: () => {},
    nodeVersion: "22.22.3",
    loadEnv: (_root, env) => env,
    run: () => ({ status: 0, stdout: "", stderr: "" }),
    withoutSection: (own) => installation.withoutSection(own),
    withIgnoreSection: (own, entries) => installation.withIgnoreSection(own, entries),
    pinnedVersion: (command, manifest, lockfile) => installation.pinnedVersion(command, manifest, lockfile),
    readRules: async () => [],
  });

  expect(adapter.pinnedVersion(root)).toBe(VERSION);
});

it.each([undefined, "1.1.0"])(
  "repairs the pin from %s, links the installed schema, and preserves project instructions",
  async (before) => {
    seedEquipment();
    packFactory();

    if (before) {
      const old = `file:./${ASSETS}/factory-${before}.tgz`;

      write("package.json", JSON.stringify({
        name: "test-project",
        devDependencies: { factory: old },
      }));

      write("pnpm-lock.yaml", [
        "lockfileVersion: '9.0'",
        "importers:",
        "  .:",
        "    devDependencies:",
        "      factory:",
        `        specifier: ${old}`,
        `        version: ${old}`,
        "packages:",
        `  factory@${old}:`,
        `    version: ${before}`,
      ].join("\n"));
    }

    const setup = new MaintainEquipmentUseCase(repository());
    const report = await setup.execute(root, { fix: true });

    expect(report!.status, JSON.stringify(report!.items)).toBe(0);

    expect(report!.items.filter((item) => item.isLack).map((item) => item.report)).toEqual(
      Array.from({ length: 5 }, () => "repaired"),
    );

    expect(JSON.parse(read("node_modules/factory/package.json")).version).toBe(VERSION);

    expect(JSON.parse(read("package.json")).devDependencies.factory).toMatch(
      /factory-1\.2\.0\.tgz$/,
    );

    const lockfile = parse(read("pnpm-lock.yaml"));
    expect(Object.values(lockfile.packages)).toMatchObject([{ version: VERSION }]);
    expect(realpathSync(join(root, SCHEMA))).toBe(realpathSync(join(root, FACTORY_SCHEMA)));
    expect(parse(read("openspec/config.yaml")).schema).toBe("clean-cli");

    for (const directory of ["openspec/specs", "openspec/adr", "openspec/runbooks"])
      expect(read(`${directory}/.gitkeep`)).toBe("");

    expect(read("AGENTS.md")).toBe("Project rule.\n");
    expect(read("apm.yml")).toBe("name: test\n");
    expect(read(".gitignore")).toContain("# factory:start\n.playwright-cli/\n");

    const after = await setup.execute(root, { fix: true });
    expect(after!.status).toBe(0);
    expect(after!.items).toEqual([]);
  },
  60_000,
);

it("reads actual pnpm, agent, and schema paths without performing repairs", async () => {
  seedEquipment();
  write(`${SCHEMA}/schema.yaml`, "name: my-project-schema\n");
  const pkg = read("package.json");
  const run = vi.fn<EquipmentAuthority["run"]>(() => ({ status: 0, stdout: "", stderr: "" }));
  const setup = new MaintainEquipmentUseCase(repository({ run }));

  const report = await setup.execute(root);

  expect(report!.items).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: MaintenanceKind.Missing, requirement: "the pinned command" }),
    expect.objectContaining({ kind: MaintenanceKind.Missing, requirement: "a schema link", detail: expect.stringContaining("a folder of the project") }),
  ]));

  expect(report!.status).toBe(1);
  expect(run.mock.calls).toEqual([["git", ["rev-parse", "--is-shallow-repository"], root], ["apm", ["approve", "--pending"], root]]);
  expect(read("package.json")).toBe(pkg);
  expect(read(`${SCHEMA}/schema.yaml`)).toBe("name: my-project-schema\n");
  expect(read("AGENTS.md")).toBe("Project rule.\n");
  expect(existsSync(join(root, "openspec/config.yaml"))).toBe(false);
});

it("preserves the failed repair's diagnostic and leaves the requirement open", async () => {
  seedEquipment();

  const repo = repository({
    run: (command) => command === "pnpm"
      ? { status: 1, stdout: "installation log", stderr: "tarball missing" }
      : { status: 0, stdout: "", stderr: "" },
  });

  const report = await new MaintainEquipmentUseCase(repo).execute(root, { fix: true });
  expect(report!.status).toBe(1);

  expect(report!.items.find((item) => item.requirement === "the pinned command")).toMatchObject({
    kind: MaintenanceKind.Missing,
    repaired: false,
    detail: `pnpm add -D ./${ASSETS}/factory-${VERSION}.tgz failed:\ninstallation log\ntarball missing`,
  });
});

it("names the runbook, its file, the command and what is missing", async () => {
  write("package.json", JSON.stringify({ scripts: { dev: "vite" } }));

  const repo = repository({
    readProcedures: () => new Map([["local-run", {
      file: "openspec/runbooks/setup/local-run.md",
      body: "```bash\n# a comment ends no block\npnpm run start\n```",
    }]]),
  });

  expect(await new FindSuspectProceduresUseCase(repo).execute(root)).toEqual([
    "the procedure local-run (openspec/runbooks/setup/local-run.md) runs pnpm run start and no package.json has the script start",
  ]);
});

it("finds a script, a binary or a file in a product's folder", async () => {
  write("apps/web/package.json", JSON.stringify({ scripts: { dev: "vite" } }));
  write("apps/web/node_modules/.bin/vite", "");
  write("apps/web/scripts/seed.mjs", "");

  const readProcedures = () => new Map([["local-run", {
    file: "openspec/runbooks/setup/local-run.md",
    body: "`pnpm dev` `pnpm exec vite` `node scripts/seed.mjs`",
  }]]);

  const found = new FindSuspectProceduresUseCase(repository({
    readProcedures, listProductRoots: async () => ["apps/web"],
  }));

  expect(await found.execute(root)).toEqual([]);
  const missing = new FindSuspectProceduresUseCase(repository({ readProcedures }));
  expect(await missing.execute(root)).toHaveLength(3);
});

it("refuses a rule conformance record without a known change", async () => {
  await expect(repository({ readRules: async () => [{ rule: "code-breathes", change: "renamed", files: [] }] })
    .inferRuleConformance(root)).rejects.toBeInstanceOf(MaintenanceException);
});

it("reads the rule conformance the command reports", async () => {
  const record = { rule: "code-breathes", change: "added", files: ["src/a.ts"] };

  expect(await repository({ readRules: async () => [record] }).inferRuleConformance(root)).toEqual([record]);
});

it("reads the checkpoints the configuration declares and the variables they lack, and tells apart what cannot be read", async () => {
  const read = { declared: [{ name: "scan", run: "pnpm scan", keys: ["SCAN_TOKEN"] }], unset: [{ checkpoint: "scan", variable: "SCAN_TOKEN" }] };
  const readCheckpoints = vi.fn(async () => read);
  const equipment = new EquipmentRepositoryImplementation(Object.assign(resources(), { readCheckpoints }));

  expect(await equipment.readCheckpoints(root, {})).toEqual(read);
  expect(readCheckpoints).toHaveBeenCalledWith(root, {});

  readCheckpoints.mockRejectedValue(new Error("it is no configuration"));
  await expect(equipment.readCheckpoints(root)).rejects.toBeInstanceOf(MaintenanceException);
});

it.each([
  { declares: "a checkpoint with a fault and a variable that is unset", listed: [{ name: "scan", keys: ["SCAN_TOKEN"] }], read: { faults: [{ checkpoint: "scan", fault: "it names no command", repair: "give it `run`" }], unset: [{ checkpoint: "scan", variable: "SCAN_TOKEN" }] } },
  { declares: "none", listed: [], read: undefined },
])("gives the setup what the checkpoints lack in a project that declares $declares", async ({ listed, read }) => {
  seedEquipment();
  const checkpointFaults = vi.fn(async () => read?.faults ?? []);
  const equipment = repository({ listCheckpoints: async () => listed, environment: () => ({}), checkpointFaults });
  const { checkpoints } = await equipment.inspectEquipment(root, EquipmentEntity.from(equipment.findEquipment(root)!));

  expect(checkpoints).toEqual(read);
  expect(checkpointFaults.mock.calls).toEqual(listed.length ? [[listed]] : []);
});

/** The adapter as the command composes it: a real git and file system, over products that read their key from `variable`. */
const composed = (variable = "OPEN_CODE_API_KEY") => new EquipmentRepositoryImplementation(EquipmentAdapter.forProject({
  legacyProducts: async () => [],
  readProjectConfig: async () => undefined,
  projectProducts: async () => ["api", "web"].map((name) => ({
    name, root: `apps/${name}`, config: { platform: { name: "node" }, modulePackages: false, modules: "src/*", review: { keyVariable: variable } },
  })),
}, () => new Map(), () => true, async () => NOTHING_BUILT));

it.each([
  ["OPEN_CODE_API_KEY", "in .env", "OPEN_CODE_API_KEY=made-up\n", {}, { held: true, retiredHeld: false }],
  ["OPEN_CODE_API_KEY", "in the environment", undefined, { OPEN_CODE_API_KEY: "made-up" }, { held: true, retiredHeld: false }],
  ["OPEN_CODE_API_KEY", "nowhere", undefined, {}, { held: false, retiredHeld: false }],
  ["OPEN_CODE_API_KEY", "nowhere, beside the retired one", "OPENAI_API_KEY=made-up\n", {}, { held: false, retiredHeld: true }],
  ["OPENAI_API_KEY", "in .env, under the retired name", "OPENAI_API_KEY=made-up\n", {}, { held: true, retiredHeld: true }],
])("reads the key of the decision model, %s, once for its products, %s", async (variable, _place, file, env, expected) => {
  seedEquipment();
  if (file) write(".env", file);
  const equipment = EquipmentEntity.from(composed().findEquipment(root)!);
  const { decisionKeys } = await composed(variable).readNotes(root, equipment, env);

  expect(decisionKeys).toEqual([{ variable, ...expected }]);
});

it.each([
  ["a worktree", undefined, "MADE_UP=original\n", "missing", "MADE_UP=original\n"],
  ["a worktree", "MADE_UP=own\n", "MADE_UP=original\n", "not reported", "MADE_UP=own\n"],
  ["a worktree", undefined, undefined, "not reported", undefined],
  ["the original checkout", undefined, undefined, "not reported", undefined],
])("brings the environment file into %s that holds %j while the original checkout holds %j: %s", async (checkout, own, original, report, left) => {
  seedEquipment();
  const git = (...args: string[]) => expect(pnpm("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], root).status).toBe(0);
  git("init", "-q");
  git("add", ".");
  git("commit", "-qm", "seed");
  const linked = mkdtempSync(join(tmpdir(), "equipment-worktree-"));
  const tree = checkout === "a worktree" ? join(linked, "checkout") : root;
  if (tree !== root) git("worktree", "add", "-q", tree);
  if (original) writeFileSync(join(root, ".env"), original, { mode: 0o600 });
  if (own) writeFileSync(join(tree, ".env"), own);

  try {
    const records = composed();
    const equipment = EquipmentEntity.from(records.findEquipment(tree)!);

    const finding = new EquipmentInspectionService().findings(equipment, await records.inspectEquipment(tree, equipment))
      .find(({ requirement }) => requirement === "the environment file of a worktree");

    expect(finding?.kind ?? "not reported").toBe(report);
    if (finding) records.repairEquipment(tree, equipment, finding.repair!);
    expect(existsSync(join(tree, ".env")) ? readFileSync(join(tree, ".env"), "utf8") : undefined).toBe(left);
    if (finding) expect(statSync(join(tree, ".env")).mode & 0o777).toBe(0o600);
  } finally {
    rmSync(linked, { recursive: true, force: true });
  }
});

const GUARD_WIRING = JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ type: "command", command: "pnpm exec factory write authorize" }] }] } });
const FLOW_SECTION = `<!-- apm:start -->\n${FLOW}\n<!-- apm:end -->\n`;

const DEPLOYMENTS = [
  "lockfile_version: '1'",
  "dependencies:",
  "- repo_url: aquine-kujaruk/openspec-schemas",
  "  deployed_files:",
  "  - .agents/skills/plan",
  "  - .agents/skills/plan/SKILL.md",
  "  - .agents/skills/plan/references/questions.md",
  "  - .claude/skills/plan/SKILL.md",
  "",
].join("\n");

const MANIFEST = "name: test\n# the agents\ntargets:\n  - claude\n  - codex\ncompilation:\n  agents_md:\n    mode: managed_section\n";

/** What each leftover is on disk, in a project an earlier release installed for Codex. */
const LEFTOVERS: Record<string, () => void> = {
  "the target codex in apm.yml": () => write("apm.yml", MANIFEST),
  "the flow instruction's section in AGENTS.md": () => write("AGENTS.md", `Project rule.\n\n${FLOW_SECTION}`),
  "deployed skills under .agents/skills": () => {
    write(".agents/skills/plan/SKILL.md", "# Plan\n");
    write(".agents/skills/plan/references/questions.md", "# Questions\n");
  },
  "guards under .codex that call the command": () => write(".codex/hooks.json", GUARD_WIRING),
  "a .codex/hooks.json that holds no guard": () => write(".codex/hooks.json", "{}\n"),
  "a .codex/hooks.json whose events hold no guard": () => write(".codex/hooks.json", JSON.stringify({ hooks: { Stop: [] } })),
  "a file of its own under .codex": () => write(".codex/config.toml", "model = \"own\"\n"),
  "a .codex/hooks.json of its own": () => write(".codex/hooks.json", JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: "command", command: "say done" }] }] } })),
  "a .codex/hooks.json it cannot read": () => write(".codex/hooks.json", "{ // mine\n"),
  "a skill of its own under .agents/skills": () => write(".agents/skills/deploy/SKILL.md", "# Deploy\n"),
  "nothing of that agent": () => undefined,
};

/** A project with a leftover, and what setup says of a retired agent in it. */
async function retiredAgentIn(leftover: string, fix: boolean) {
  seedEquipment();
  write("apm.lock.yaml", DEPLOYMENTS);
  LEFTOVERS[leftover]!();
  const run = () => ({ status: 0, stdout: "", stderr: "" });
  const report = await new MaintainEquipmentUseCase(repository({ run })).execute(root, { fix });

  return report!.items.filter(({ requirement }) => requirement === "a retired agent");
}

it.each([
  ["the target codex in apm.yml", ["drift"]],
  ["the flow instruction's section in AGENTS.md", ["drift"]],
  ["deployed skills under .agents/skills", ["drift"]],
  ["guards under .codex that call the command", ["drift"]],
  ["a .codex/hooks.json that holds no guard", ["drift"]],
  ["a .codex/hooks.json whose events hold no guard", ["drift"]],
  ["a file of its own under .codex", []],
  ["a .codex/hooks.json of its own", []],
  ["a .codex/hooks.json it cannot read", []],
  ["a skill of its own under .agents/skills", []],
  ["nothing of that agent", []],
])("reads %s as left of a retired agent: %j", async (leftover, reports) => {
  const found = await retiredAgentIn(leftover, false);

  expect(found.map((item) => item.report)).toEqual(reports);
  for (const item of found) expect(item.agent).toBe("codex");
});

it.each([
  ["the target codex in apm.yml", "repaired", () => {
    expect(read("apm.yml")).toBe("name: test\n# the agents\ntargets:\n  - claude\n");
  }],
  ["the flow instruction's section in AGENTS.md", "repaired", () => {
    expect(read("AGENTS.md")).toBe("Project rule.\n");
  }],
  ["a .codex/hooks.json that holds no guard", "repaired", () => {
    expect(existsSync(join(root, ".codex"))).toBe(false);
  }],
  ["deployed skills under .agents/skills", "drift", () => {
    expect(read(".agents/skills/plan/SKILL.md")).toBe("# Plan\n");
  }],
  ["guards under .codex that call the command", "drift", () => {
    expect(read(".codex/hooks.json")).toBe(GUARD_WIRING);
  }],
])("leaves %s %s after the repair", async (leftover, report, left) => {
  const found = await retiredAgentIn(leftover, true);

  expect(found.map((item) => item.report)).toEqual([report]);
  if (report === "drift") expect(found[0]!.detail).toContain("install the package again");
  left();
});

it("removes an instruction file that held only the section, and keeps what the project wrote beside an empty guards file", async () => {
  seedEquipment();
  write("AGENTS.md", FLOW_SECTION);
  write(".codex/hooks.json", "{}");
  write(".codex/config.toml", "model = \"own\"\n");
  const run = () => ({ status: 0, stdout: "", stderr: "" });
  await new MaintainEquipmentUseCase(repository({ run })).execute(root, { fix: true });

  expect(existsSync(join(root, "AGENTS.md"))).toBe(false);
  expect(existsSync(join(root, ".codex/hooks.json"))).toBe(false);
  expect(read(".codex/config.toml")).toBe("model = \"own\"\n");
});

it("reads the setup of a project installed for a retired agent alone, and leaves it the agents the package installs for", async () => {
  seedEquipment();
  const installed = read(`${ASSETS}/manifest.json`).replace('["claude"]', '["claude","codex"]');
  rmSync(join(root, ".claude"), { recursive: true });
  write(".agents/skills/setup/assets/manifest.json", installed);
  write("apm.yml", "targets: [codex]\n");
  const run = () => ({ status: 0, stdout: "", stderr: "" });
  const report = await new MaintainEquipmentUseCase(repository({ run })).execute(root, { fix: true });

  expect(report!.items.filter(({ agent }) => agent).map(({ requirement, agent, report }) => [requirement, agent, report])).toEqual([
    ["a retired agent", "codex", "repaired"],
    ["the phase skills", "claude", "missing"],
    ["the flow instruction", "claude", "missing"],
  ]);

  expect(parse(read("apm.yml"))).toEqual({ targets: ["claude"] });
});

it.each([
  ['import { codex } from "@e2e-dev/acp";', ["codex"]],
  ["import {\n  codex as steps,\n} from '@e2e-dev/acp';", ["codex"]],
  ['import { claudeCode } from "@e2e-dev/acp";', []],
  ['import { claudeCode } from "@e2e-dev/acp"; // was codex', []],
  ['// import { codex } from "@e2e-dev/acp";', []],
  ['import { web } from "@e2e-dev/web";', []],
])("reads the agent the end-to-end steps of a web product run on from %j", async (line, executors) => {
  seedEquipment();
  const configuration = `${line}\nexport default {};\n`;
  write("apps/web/e2e.config.ts", configuration);
  const records = repository({ listWebRoots: async () => ["apps/web"] });
  const { installed, assets } = records.findEquipment(root)!;
  const equipment = EquipmentEntity.from({ assets, installed: { ...installed, project: { ...installed.project, e2e: { packages: {}, node: "22.18.0" } } } });
  const reading = await records.inspectEquipment(root, equipment);

  expect(reading.foreignExecutors).toEqual(executors.map((executor) => ({ file: "apps/web/e2e.config.ts", executor })));
  expect(read("apps/web/e2e.config.ts")).toBe(configuration);
});

const KEPT = "apps/api/src/billing/vite.config.ts";

it("reads the kept check of each module, and removes the ones nobody edited", async () => {
  seedEquipment();
  write(KEPT, "generated");
  write("apps/api/src/orders/vite.config.ts", "edited");
  write("apps/api/vite.config.ts", "generated");

  const adapter = EquipmentAdapter.forProject({
    legacyProducts: async () => [],
    readProjectConfig: async () => undefined,
    projectProducts: async () => [{ name: "api", root: "apps/api", config: { platform: { name: "node" }, modulePackages: true, modules: "apps/api/src/*", review: { keyVariable: "OPEN_CODE_API_KEY" } } }],
  }, () => new Map(), (text) => text === "generated", async () => NOTHING_BUILT);

  const equipment = EquipmentEntity.from(new EquipmentRepositoryImplementation(adapter).findEquipment(root)!);
  const { keptChecks } = await adapter.inspectEquipment(root, equipment);

  expect(keptChecks.sort((one, other) => one.file.localeCompare(other.file))).toEqual([
    { file: KEPT, generated: true }, { file: "apps/api/src/orders/vite.config.ts", generated: false },
  ]);

  adapter.repairEquipment(root, equipment, { kind: "kept-checks", files: [KEPT] });
  expect(existsSync(join(root, KEPT))).toBe(false);
  expect(existsSync(join(root, "apps/api/src/orders/vite.config.ts"))).toBe(true);
});

it("reads that a clone lacks commits of its history, and fetches them", async () => {
  seedEquipment();
  const origin = join(root, "origin");
  const clone = join(root, "clone");
  const git = (cwd: string, ...args: string[]) => expect(spawnSync("git", args, { cwd, encoding: "utf8" }).status).toBe(0);
  mkdirSync(origin);
  git(origin, "init", "--quiet");
  for (const message of ["one", "two"]) git(origin, "-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "--quiet", "--allow-empty", "-m", message);
  git(root, "clone", "--quiet", "--depth", "1", `file://${origin}`, clone);

  const adapter = EquipmentAdapter.forProject({ legacyProducts: async () => [], readProjectConfig: async () => undefined, projectProducts: async () => [] }, () => new Map(), () => true, async () => NOTHING_BUILT);
  const equipment = EquipmentEntity.from(new EquipmentRepositoryImplementation(adapter).findEquipment(root)!);

  expect((await adapter.inspectEquipment(origin, equipment)).shallow).toBe(false);
  expect((await adapter.inspectEquipment(clone, equipment)).shallow).toBe(true);
  adapter.repairEquipment(clone, equipment, { kind: "history" });
  expect((await adapter.inspectEquipment(clone, equipment)).shallow).toBe(false);
});

describe("what the build of a change needs in the project", () => {
  const BUILDER = ".claude/agents/factory-app-domain.md";
  const STEP = ".claude/agents/factory-step.md";
  const WORKFLOW = ".claude/workflows/factory-implement.js";
  const SCRIPT = "export const meta = {};\n";
  const NEEDED = "2.1.271";
  const built = { declared: false, products: [{ name: "", root: ".", workstreams: ["app-domain"] }], models: { default: "sonnet" } };

  function seedBuild(): void {
    seedEquipment();
    const manifest = `${ASSETS}/manifest.json`;
    write(manifest, JSON.stringify({ ...JSON.parse(read(manifest)), builders: { "app-domain": "Build the core.", step: "Run it." }, workflows: { "factory-implement": SCRIPT }, claudeCode: NEEDED }));
  }

  function over({ claude = "", left = [] as ReturnType<WorktreeAdapter["left"]> } = {}) {
    const calls: string[] = [];

    const repo = repository({
      readBuilt: async () => built,
      worktrees: () => ({
        left: () => left,
        putAway: (path) => calls.push(`put away ${path}`) > 0,
        remove: (path, branch, keepBranch) => { calls.push(`remove ${path}${keepBranch ? ` keeping ${branch}` : ""}`); },
      }),
      run: (command) => ({ status: 0, stdout: command === "claude" ? claude : "", stderr: "" }),
    });

    return { repo, calls };
  }

  const found = async (repo: EquipmentRepositoryImplementation, fix: boolean) =>
    (await new MaintainEquipmentUseCase(repo).execute(root, { fix }))!.items
      .filter(({ requirement }) => ["the builders", "the saved workflows", "Claude Code", "phase checkouts"].includes(requirement))
      .map(({ requirement, kind, repaired }) => ({ requirement, kind, repaired }));

  it("is written where it is absent, each builder with the model the project names", async () => {
    seedBuild();
    const { repo } = over();

    expect(await found(repo, false)).toEqual([
      { requirement: "the builders", kind: "missing", repaired: false }, { requirement: "the saved workflows", kind: "missing", repaired: false },
    ]);

    expect((await found(repo, true)).every(({ repaired }) => repaired)).toBe(true);
    expect(read(WORKFLOW)).toBe(SCRIPT);
    expect(read(BUILDER)).toContain("model: sonnet\n---\n\nBuild the core.\n");
    expect(read(STEP)).toContain("tools: Bash\n");
    expect(await found(repo, true)).toEqual([]);
  });

  it("is written again where it differs, and removed where the package ships no such file", async () => {
    seedBuild();
    const { repo } = over();
    await found(repo, true);
    write(BUILDER, "edited");
    write(".claude/agents/factory-old.md", "old");
    write(".claude/agents/mine.md", "mine");

    expect(await found(repo, false)).toEqual([{ requirement: "the builders", kind: "drift", repaired: false }]);
    await found(repo, true);
    expect(read(BUILDER)).toContain("Build the core.");
    expect(existsSync(join(root, ".claude/agents/factory-old.md"))).toBe(false);
    expect(read(".claude/agents/mine.md")).toBe("mine");
  });

  it.each([
    ["2.1.200 (Claude Code)", ["Claude Code"]],
    ["2.1.271 (Claude Code)", []],
    ["", []],
  ])("needs a Claude Code the builders run on, over %j", async (claude, reported) => {
    seedBuild();
    await found(over().repo, true);

    expect((await found(over({ claude }).repo, false)).map(({ requirement }) => requirement)).toEqual(reported);
  });

  it("puts away the checkout a build left, keeping the branch that holds work", async () => {
    seedBuild();
    await found(over().repo, true);
    const { repo, calls } = over({ left: [{ checkout: "/home/ana/orders--2", branch: "orders--2", reason: "no checkout holds orders open" }] });

    expect(await found(repo, false)).toEqual([{ requirement: "phase checkouts", kind: "drift", repaired: false }]);
    expect(calls).toEqual([]);
    await found(repo, true);
    expect(calls).toEqual(["put away /home/ana/orders--2", "remove /home/ana/orders--2 keeping orders--2"]);
  });

  it("asks which rules of the project's own build by hand, and never the one the package installs", async () => {
    seedBuild();
    write(".claude/rules/flow.md", "Run factory stage start by hand.\n");
    write(".claude/rules/ours.md", "Run `pnpm exec factory stage start` yourself.\n");
    const { repo } = over();

    expect(repo.listOwnRules(root).map(({ file }) => file)).toEqual([".claude/rules/ours.md"]);
    expect((await new FindSuspectProceduresUseCase(repo).execute(root)).filter((line) => line.includes(".claude/rules"))).toHaveLength(1);
  });
});
