import { MaintenanceException } from "../../domain/exceptions/maintenance.exceptions.ts";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { FindSuspectProceduresUseCase } from "../../application/use-cases/find-suspect-procedures.use-case.ts";
import { MaintainEquipmentUseCase } from "../../application/use-cases/maintain-equipment.use-case.ts";
import { EquipmentEntity } from "../../domain/entities/equipment.entity.ts";
import { MaintenanceKind } from "../../domain/schemas/maintenance-item.schema.ts";
import { EquipmentInspectionService } from "../../domain/services/equipment-inspection.service.ts";
import { EquipmentInstallationService } from "../../domain/services/equipment-installation.service.ts";
import type { EquipmentAuthority } from "../../infrastructure/adapter-interfaces/equipment.adapter-interface.ts";
import { EquipmentAdapter } from "../../infrastructure/adapters/equipment.adapter.ts";
import { EquipmentRepositoryImplementation } from "../../infrastructure/repository-implementations/equipment.repository-implementation.ts";

const VERSION = "1.2.0";
const ASSETS = ".agents/skills/setup/assets";
const FACTORY_SCHEMA = "node_modules/factory/openspec/schemas/clean-cli";
const SCHEMA = "openspec/schemas/clean-cli";
const FLOW = "Enter through the plan skill.";
const installation = new EquipmentInstallationService();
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
    agents: ["codex"],
    schemas: ["clean-cli"],
    phases: ["plan"],
    instructions: { flow: FLOW },
    guards: [],
    packageManager: { name: "apm", version: "0.35.1" },
    project: { testRunner: "factory", typeChecker: { name: "factory", version: VERSION } },
  }));

  write(".agents/skills/plan/SKILL.md", "# Plan\n");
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

function repository(overrides: Partial<EquipmentAuthority> = {}) {
  return new EquipmentRepositoryImplementation(new EquipmentAdapter({
    readProcedures: () => new Map(),
    listLegacyProducts: async () => [],
    listProductRoots: async () => [],
    hasWebProduct: async () => false,
    environment: () => ({}),
    hasModulePackages: async () => false,
    hasGithubArtifacts: async () => false,
    listDecisionVariables: async () => [],
    originalCheckout: () => undefined,
    copyFile: () => {},
    nodeVersion: "22.22.3",
    loadEnv: (_root, env) => env,
    run: (command, args, cwd) =>
      command === "pnpm" ? pnpm(command, args, cwd) : { status: 0, stdout: "", stderr: "" },
    withSection: (own, instructions) => installation.withSection(own, instructions),
    withIgnoreSection: (own, entries) => installation.withIgnoreSection(own, entries),
    pinnedVersion: (command, manifest, lock) => installation.pinnedVersion(command, manifest, lock),
    readRules: async () => [],
    ...overrides,
  }));
}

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
    listLegacyProducts: async () => [],
    listProductRoots: async () => [],
    hasWebProduct: async () => false,
    environment: () => ({}),
    hasModulePackages: async () => false,
    hasGithubArtifacts: async () => false,
    listDecisionVariables: async () => [],
    originalCheckout: () => undefined,
    copyFile: () => {},
    nodeVersion: "22.22.3",
    loadEnv: (_root, env) => env,
    run: () => ({ status: 0, stdout: "", stderr: "" }),
    withSection: (own, instructions) => installation.withSection(own, instructions),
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
      Array.from({ length: 6 }, () => "repaired"),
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

    expect(read("AGENTS.md")).toBe(`Project rule.\n\n<!-- apm:start -->\n${FLOW}\n<!-- apm:end -->\n`);
    expect(read(".gitignore")).toContain("# factory:start\n.playwright-cli/\n");

    expect(parse(read("apm.yml")).compilation.agents_md).toEqual({
      mode: "managed_section",
      start_marker: "<!-- apm:start -->",
      end_marker: "<!-- apm:end -->",
    });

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
  expect(run).toHaveBeenCalledExactlyOnceWith("apm", ["approve", "--pending"], root);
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

/** The adapter as the command composes it: a real git and file system, over products that read their key from `variable`. */
const composed = (variable = "OPEN_CODE_API_KEY") => new EquipmentRepositoryImplementation(EquipmentAdapter.forProject({
  legacyProducts: async () => [],
  readProjectConfig: async () => undefined,
  projectProducts: async () => ["api", "web"].map((name) => ({
    name, config: { platform: { name: "node" }, modulePackages: false, review: { keyVariable: variable } },
  })),
}, () => new Map()));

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
