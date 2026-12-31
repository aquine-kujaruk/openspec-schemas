import { RuleComparisonResponseSchema } from "../adapter-interfaces/equipment.adapter-interface.ts";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { WorktreeAdapter } from "../../../shared/infrastructure/adapters/worktree.adapter.ts";
import { CHANGES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { EquipmentInstallationService } from "../../domain/services/equipment-installation.service.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { dirname, join, relative } from "node:path";
import { parse, parseAllDocuments, parseDocument } from "yaml";
import { MaintenanceException } from "../../domain/exceptions/maintenance.exceptions.ts";

import { BuilderTypeValueObject, CompilationRecordSchema, DeclaredCheckpointRecordSchema, DEFAULTS, DeploymentLockRecordSchema, EquipmentManifestSchema, GuardsFileRecordSchema, InstalledRecordSchema, PackageVersionRecordSchema, RepairKind, RETIRED_KEY,
  SchemaConfigurationRecordSchema, SECTION, TargetsRecordSchema, VerificationRecordSchema, VersionLockSchema, type DeclaredCheckpointsResponse, type EquipmentAdapterInterface, type EquipmentAuthority, type EquipmentInstallationResponse, type HarnessFileResponse, type OwnRuleResponse, type RetiredAgentReadingResponse, type RuleConformanceRecordResponse } from "../adapter-interfaces/equipment.adapter-interface.ts";

const runtime = new ProcessAdapter();
const { capture } = runtime;

const { copyFileSync, existsSync, globSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } = new FileSystemAdapter();

const COMMAND = "factory";
const SETUP_ASSETS = "setup/assets";
const INSTALLED = "manifest.json";
const SCHEMAS = HarnessAdapter.paths.installedSchemas;
const CONFIG = HarnessAdapter.paths.configuration;
const IGNORE_FILE = ".gitignore";
const ENVIRONMENT_FILE = ".env";

/** The mode of a copy that never writes over a file: `COPYFILE_EXCL`. */
const NEVER_OVER = 1;
const ROOTS = [HarnessAdapter.paths.specifications, HarnessAdapter.paths.decisions, HarnessAdapter.paths.procedures];
export const PLACES = HarnessAdapter.paths.agents;
const RETIRED = HarnessAdapter.paths.retired;
const KEPT_CHECK = "vite.config.ts";
const E2E_CONFIGURATION = "e2e.config.ts";
const EXECUTOR_IMPORT = /^\s*import\s*\{([^}]*)\}\s*from\s*["']@e2e-dev\/acp["']/gm;
const GUARDS = [`${COMMAND} write authorize`, `${COMMAND} commit authorize`, `${COMMAND} stage hold`];

const text = (path: string): string | undefined => existsSync(path) ? readFileSync(path, "utf8") : undefined;

const manifest = (root: string) => EquipmentManifestSchema.parse(JSON.parse(text(join(root, "package.json")) ?? "{}"));

const fromYAML = (path: string): unknown => parse(text(path) ?? "") ?? {};

type DeclaresCheckpoints = { verification?: unknown };

const checkpointsOf = ({ verification }: DeclaresCheckpoints): unknown[] =>
  VerificationRecordSchema.parse(verification ?? {}).checkpoints ?? [];

type ProjectProducts = {
  legacyProducts(root: string): Promise<Array<{ name: string }>>;
  readProjectConfig(root: string): Promise<DeclaresCheckpoints & { products?: Record<string, DeclaresCheckpoints & { root: string }>; artifacts?: { place: string } } | undefined>;
  projectProducts(root: string): Promise<{ name: string; root: string; config: { platform: { name: string }; modulePackages: boolean; modules: string; review: { keyVariable: string } } }[]>;
};

export class EquipmentAdapter implements EquipmentAdapterInterface {
  static forProject(products: ProjectProducts, readProcedures: EquipmentAuthority["readProcedures"], isKeptCheck: (text: string) => boolean, readBuilt: EquipmentAuthority["readBuilt"]): EquipmentAdapter {
    const environment = new EnvironmentAdapter();
    const installation = new EquipmentInstallationService();

    return new EquipmentAdapter({
      readProcedures,
      readBuilt,
      worktrees: (root) => new WorktreeAdapter(root),
      listLegacyProducts: async (root) => (await products.legacyProducts(root)).map(({ name }) => name),
      listProductRoots: async (root) => Object.values((await products.readProjectConfig(root))?.products ?? {}).map((product) => product.root),
      listWebRoots: async (root) => (await products.projectProducts(root)).filter(({ config }) => config.platform.name === "web").map((product) => product.root),
      listKeptChecks: async (root) => (await products.projectProducts(root)).filter(({ config }) => config.modulePackages)
        .flatMap(({ config }) => globSync(`${config.modules}/${KEPT_CHECK}`, { cwd: root }))
        .map((file) => ({ file, generated: isKeptCheck(readFileSync(join(root, file), "utf8")) })),
      hasGithubArtifacts: async (root) => (await products.readProjectConfig(root))?.artifacts?.place === "github",
      listDecisionVariables: async (root) => {
        const configured = (await products.projectProducts(root)).map(({ config }) => config.review.keyVariable);

        return [...new Set(configured.length ? configured : [DEFAULTS.keyVariable])];
      },
      listCheckpoints: async (root) => {
        const config = await products.readProjectConfig(root) ?? {};

        const ofProducts = Object.values(config.products ?? {}).flatMap((product) =>
          checkpointsOf(product).map((checkpoint) => typeof checkpoint === "object" ? { ...checkpoint, root: product.root } : checkpoint));

        return [...checkpointsOf(config), ...ofProducts];
      },
      originalCheckout: (root) => {
        const git = (...args: string[]) => {
          const result = capture("git", args, { cwd: root });

          return result.status === 0 ? result.stdout.trim() : undefined;
        };

        const original = /^worktree (.+)$/m.exec(git("worktree", "list", "--porcelain") ?? "")?.[1];
        const own = git("rev-parse", "--show-toplevel");
        if (!original || !own || !existsSync(original) || realpathSync(original) === realpathSync(own)) return undefined;

        return join(original, relative(realpathSync(own), realpathSync(root)));
      },
      copyFile: (from, into) => copyFileSync(from, into, NEVER_OVER),
      environment: runtime.environment,
      nodeVersion: runtime.nodeVersion,
      loadEnv: environment.loadEnv,
      run: (command, args, cwd) => capture(command, args, { cwd }),
      withoutSection: (own) => installation.withoutSection(own),
      withIgnoreSection: (own, entries) => installation.withIgnoreSection(own, entries),
      pinnedVersion: (command, manifest, lock) => installation.pinnedVersion(command, manifest, lock),
      readRules: async (root) => {
        const named = (await products.projectProducts(root)).map((product) => product.name);

        return named.flatMap((product) => {
          const result = capture("pnpm", ["exec", "factory", "standard", "compare", "--json", ...(product ? ["--product", product] : [])], { cwd: root });
          const last = result.stdout.trim().split("\n").at(-1) ?? "";

          if (result.status !== 0) return [];
          const records = RuleComparisonResponseSchema.parse(JSON.parse(last));

          return records.map((record) => product ? { ...record, product } : record);
        });
      },
    });
  }

  private readonly authority: EquipmentAuthority;

  constructor(authority: EquipmentAuthority) {
    this.authority = authority;
  }

  readInstalled(root: string): EquipmentInstallationResponse | undefined {
    // A release installed for a retired agent alone still has its setup to run, which reports it.
    for (const { skills } of [...Object.values(PLACES), ...Object.values(RETIRED)]) {
      const assets = join(skills, SETUP_ASSETS);
      const record = text(join(root, assets, INSTALLED));
      if (!record) continue;
      const installed = InstalledRecordSchema.parse(JSON.parse(record));

      // The manifest of an earlier release names them too, and nothing is asked in their place.
      return { installed: { ...installed, agents: installed.agents.filter((agent) => !(agent in RETIRED)) }, assets };
    }

    return undefined;
  }

  pinnedVersion(root: string): string | undefined {
    const lock = join(root, "pnpm-lock.yaml");
    const own = manifest(root);
    if (!own.devDependencies?.[COMMAND] || !existsSync(lock)) return undefined;

    return this.authority.pinnedVersion(COMMAND, own, VersionLockSchema.parse(this.lockOf(lock)));
  }

  private lockOf(path: string): unknown {
    const documents = parseAllDocuments(text(path) ?? "");
    const contents = (Array.isArray(documents) ? documents : [documents]).map((document) => document.toJS());

    return contents.find((content) => typeof content === "object" && content !== null && "importers" in content) ?? {};
  }

  schemaLinkHolds(root: string, schema: string): boolean {
    const link = join(root, SCHEMAS, schema);
    const inside = join(root, HarnessAdapter.paths.dependencies, COMMAND, SCHEMAS, schema);

    return existsSync(join(link, "schema.yaml")) && existsSync(inside) &&
      realpathSync(link) === realpathSync(inside);
  }

  unwiredGuards(root: string, agent: string): string[] {
    const place = PLACES[agent];
    const wiring = place ? text(join(root, place.hooks)) ?? "" : "";

    return GUARDS.filter((guard) => !wiring.includes(guard));
  }

  async inspectEquipment(
    root: string,
    equipment: Parameters<EquipmentAdapterInterface["inspectEquipment"]>[1],
    node = this.authority.nodeVersion,
  ): ReturnType<EquipmentAdapterInterface["inspectEquipment"]> {
    const own = manifest(root);
    const inRoot = (path: string) => join(root, path);
    const webRoots = equipment.project.e2e ? await this.authority.listWebRoots(root) : [];

    const reading = {
      pinned: this.pinnedVersion(root),
      links: equipment.processes.map((schema) => {
        const path = join(SCHEMAS, schema);
        const link = inRoot(path);

        return {
          schema, path,
          holds: this.schemaLinkHolds(root, schema),
          ownFolder: existsSync(link) && !lstatSync(link).isSymbolicLink(),
        };
      }),
      hasDefault: SchemaConfigurationRecordSchema.safeParse(fromYAML(inRoot(CONFIG))).data?.schema !== undefined,
      missingRoots: ROOTS.filter((path) => !existsSync(inRoot(path))),
      declared: { ...own.dependencies, ...own.devDependencies },
      web: webRoots.length > 0,
      keptChecks: await this.authority.listKeptChecks(root),
      shallow: this.authority.run("git", ["rev-parse", "--is-shallow-repository"], root).stdout.trim() === "true",
      node,
      agents: equipment.agents.map((name) => {
        const place = PLACES[name];
        if (!place) return { name };
        const { rules } = place.instruction;

        return {
          name,
          skills: place.skills,
          missingSkills: equipment.workInstructions.filter((phase) =>
            !existsSync(inRoot(join(place.skills, phase, "SKILL.md")))),
          rules,
          missingRules: Object.keys(equipment.instructions).filter((key) =>
            !existsSync(inRoot(join(rules, `${key}.md`)))),
          hooks: place.hooks,
          unwiredGuards: equipment.controls.length ? this.unwiredGuards(root, name) : [],
        };
      }),
      retired: this.retiredAgentsOf(root, `${equipment.packageManager.name}.yml`, `${equipment.packageManager.name}.lock.yaml`),
      foreignExecutors: this.foreignExecutorsOf(root, webRoots),
      scratch: {
        file: IGNORE_FILE,
        // The working copy of a change that lives in GitHub stays out of the history.
        expected: [
          ...HarnessAdapter.paths.commits.scratch,
          ...(await this.authority.hasGithubArtifacts(root) ? HarnessAdapter.paths.commits.workingCopy : []),
        ],
        text: text(inRoot(IGNORE_FILE)),
      },
      environmentFile: this.environmentFileOf(root),
      harnessFiles: await this.harnessFilesOf(root, equipment),
      claudeCode: equipment.claudeCode ? /^\d+(?:\.\d+)+/.exec(this.authority.run("claude", ["--version"], root).stdout.trim())?.[0] : undefined,
      leftCheckouts: this.authority.worktrees(root).left((checkout, change) => existsSync(join(checkout, CHANGES, change, "plan.md"))),
    };

    return reading;
  }

  repairEquipment(
    root: string,
    equipment: Parameters<EquipmentAdapterInterface["repairEquipment"]>[1],
    repair: Parameters<EquipmentAdapterInterface["repairEquipment"]>[2],
  ): void {
    const inRoot = (path: string) => join(root, path);

    switch (repair.kind) {
      case RepairKind.Pin: {
        const tarball = `./${join(equipment.assets, equipment.command)}`;

        const run = (args: string[]) => {
          const result = this.authority.run("pnpm", args, root);

          if (result.status !== 0)
            throw new MaintenanceException(`pnpm ${args.join(" ")} failed:\n${result.stdout}\n${result.stderr}`, { cause: result });
        };

        if (!repair.hadPin) run(["add", "-D", tarball]);
        else {
          run(["pkg", "set", `devDependencies.${COMMAND}=file:${tarball}`]);
          run(["install", "--no-frozen-lockfile"]);
        }

        break;
      }
      case RepairKind.Link: {
        const link = inRoot(join(SCHEMAS, repair.schema));
        const inside = inRoot(join(HarnessAdapter.paths.dependencies, COMMAND, SCHEMAS, repair.schema));
        rmSync(link, { force: true });
        mkdirSync(dirname(link), { recursive: true });
        symlinkSync(relative(dirname(link), inside), link);
        break;
      }
      case RepairKind.Default: {
        const path = inRoot(CONFIG);
        const document = parseDocument(text(path) ?? "");
        document.set("schema", equipment.processes[0]);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, String(document));
        break;
      }
      case RepairKind.Roots:
        for (const path of repair.paths) {
          mkdirSync(inRoot(path), { recursive: true });
          writeFileSync(inRoot(join(path, ".gitkeep")), "");
        }

        break;
      case RepairKind.Ignore:
        writeFileSync(inRoot(repair.file), this.authority.withIgnoreSection(repair.before, repair.entries));
        break;
      case RepairKind.Environment:
        this.authority.copyFile(repair.from, inRoot(ENVIRONMENT_FILE));
        break;
      case RepairKind.Target: {
        const document = parseDocument(text(inRoot(repair.file)) ?? "");
        const kept = this.targetsOf(document.toJS()).filter((target) => target !== repair.agent);

        // A project installed for that agent alone is left with the agents the package installs for.
        document.set("targets", document.createNode(kept.length ? kept : equipment.agents));
        if (document.hasIn(["compilation", "agents_md"])) document.deleteIn(["compilation", "agents_md"]);
        if (!Object.keys(CompilationRecordSchema.parse(document.toJS()).compilation ?? {}).length) document.delete("compilation");
        writeFileSync(inRoot(repair.file), String(document));
        break;
      }
      case RepairKind.Section: {
        const kept = this.authority.withoutSection(repair.before);

        if (kept === undefined) rmSync(inRoot(repair.file));
        else writeFileSync(inRoot(repair.file), kept);

        break;
      }
      case RepairKind.KeptChecks:
        for (const file of repair.files) rmSync(inRoot(file));
        break;
      case RepairKind.History: {
        const result = this.authority.run("git", ["fetch", "--unshallow"], root);
        if (result.status !== 0) throw new MaintenanceException(`git fetch --unshallow failed:\n${result.stderr}`, { cause: result });
        break;
      }
      case RepairKind.HarnessFile:
        for (const { file, expected } of repair.files) {
          if (expected === undefined) {
            rmSync(inRoot(file));
            continue;
          }

          mkdirSync(dirname(inRoot(file)), { recursive: true });
          writeFileSync(inRoot(file), expected);
        }

        break;
      case RepairKind.Checkout: {
        const worktrees = this.authority.worktrees(root);
        worktrees.remove(repair.checkout, repair.branch, worktrees.putAway(repair.checkout, repair.branch, `chore: put ${repair.branch} away unfinished`));
        break;
      }
      case RepairKind.EmptyGuards: {
        const folder = dirname(inRoot(repair.file));
        rmSync(inRoot(repair.file));
        if (!readdirSync(folder).length) rmSync(folder, { recursive: true });
        break;
      }
    }
  }

  /** Every builder and saved workflow the package ships, and every other file there that bears its name, as the project holds each. */
  private async harnessFilesOf(root: string, { builders, workflows }: Parameters<EquipmentAdapterInterface["inspectEquipment"]>[1]): Promise<HarnessFileResponse[]> {
    const { agentTypes, workflows: saved } = PLACES.claude!;
    const types = Object.keys(builders).length ? BuilderTypeValueObject.allOf(builders, await this.authority.readBuilt(root)) : [];

    const shipped: HarnessFileResponse[] = [
      ...types.map(({ name, file }) => ({ part: "the builders" as const, file: `${agentTypes}/${name}.md`, expected: file })),
      ...Object.entries(workflows).map(([name, script]) => ({ part: "the saved workflows" as const, file: `${saved}/${name}.js`, expected: script })),
    ];

    const others = [{ part: "the builders" as const, folder: agentTypes }, { part: "the saved workflows" as const, folder: saved }].flatMap(({ part, folder }) =>
      globSync(`${folder}/${COMMAND}-*`, { cwd: root }).filter((file) => !shipped.some((ship) => ship.file === file)).sort().map((file) => ({ part, file })));

    return [...shipped, ...others].map((file) => ({ ...file, held: text(join(root, file.file)) }));
  }

  listOwnRules(root: string): OwnRuleResponse[] {
    const { instructions } = this.readInstalled(root)?.installed ?? { instructions: {} };
    const { rules } = PLACES.claude!.instruction;

    return globSync(`${rules}/**/*.md`, { cwd: root }).filter((file) => !Object.keys(instructions).some((name) => file === `${rules}/${name}.md`)).sort()
      .map((file) => ({ file, body: readFileSync(join(root, file), "utf8") }));
  }

  private targetsOf(record: unknown): string[] {
    return TargetsRecordSchema.safeParse(record).data?.targets ?? [];
  }

  /** What the project still holds of each agent an earlier release installed for; nothing for one that left no trace. */
  private retiredAgentsOf(root: string, manifestFile: string, lockFile: string): RetiredAgentReadingResponse[] {
    const holds = (path: string) => existsSync(join(root, path));
    const targets = this.targetsOf(fromYAML(join(root, manifestFile)));
    const { dependencies = [] } = DeploymentLockRecordSchema.safeParse(fromYAML(join(root, lockFile))).data ?? {};
    const deployed = dependencies.flatMap((dependency) => dependency.deployed_files ?? []);

    return Object.entries(RETIRED).flatMap(([name, { target, skills, section, guards }]) => {
      const instruction = text(join(root, section)) ?? "";
      const start = instruction.indexOf(SECTION.start);
      const emptyGuards = guards.find((file) => this.holdsNoGuard(join(root, file)));

      const agent = {
        name,
        ...(targets.includes(target) ? { targetIn: manifestFile } : {}),
        ...(start !== -1 && instruction.includes(SECTION.end, start) ? { section: { file: section, text: instruction } } : {}),
        // The lock lists each skill's folder and its files: the project holds the skill while one of its files stands.
        deployedSkills: [...new Set(deployed
          .filter((path) => path.startsWith(`${skills}/`) && holds(path) && !lstatSync(join(root, path)).isDirectory())
          .map((path) => path.split("/").slice(0, skills.split("/").length + 1).join("/")))],
        wiredGuards: guards.filter((file) => GUARDS.some((guard) => text(join(root, file))?.includes(guard))),
        ...(emptyGuards ? { emptyGuards } : {}),
      };

      const left = agent.targetIn ?? agent.section ?? agent.emptyGuards ?? agent.deployedSkills[0] ?? agent.wiredGuards[0];

      return left ? [agent] : [];
    });
  }

  /** True for a guards file with no hook and nothing else in it; a file that is not one is the project's. */
  private holdsNoGuard(path: string): boolean {
    try {
      const { hooks = {} } = GuardsFileRecordSchema.parse(JSON.parse(text(path) ?? ""));

      return Object.values(hooks).every((handlers) => !handlers.length);
    } catch {
      return false;
    }
  }

  private foreignExecutorsOf(root: string, webRoots: string[]) {
    const foreign = new Set(Object.values(RETIRED).map(({ executor }) => executor));

    return webRoots.flatMap((folder) => {
      const file = join(folder, E2E_CONFIGURATION);
      const imported = [...(text(join(root, file)) ?? "").matchAll(EXECUTOR_IMPORT)].flatMap(([, names]) => names!.split(","));

      return imported.map((name) => name.trim().split(/\s+/)[0]!).filter((name) => foreign.has(name))
        .map((executor) => ({ file, executor }));
    });
  }

  private environmentFileOf(root: string) {
    if (existsSync(join(root, ENVIRONMENT_FILE))) return { held: true };
    const checkout = this.authority.originalCheckout(root);
    const original = checkout && join(checkout, ENVIRONMENT_FILE);

    return { held: false, ...(original && existsSync(original) ? { original } : {}) };
  }

  async readNotes(
    root: string,
    equipment: Parameters<EquipmentAdapterInterface["readNotes"]>[1],
    env = this.authority.environment(),
  ): ReturnType<EquipmentAdapterInterface["readNotes"]> {
    const held = this.authority.loadEnv(root, env);

    const missingKeys = [...this.listProcedures(root)].flatMap(([slug, { file, keys = [] }]) =>
      keys.filter((name) => !held[name]).map((name) => ({ name, slug, file })));

    const { name } = equipment.packageManager;
    const lock = VersionLockSchema.safeParse(fromYAML(join(root, `${name}.lock.yaml`))).data;
    const pending = this.authority.run(name, ["approve", "--pending"], root);
    const tool = text(join(root, HarnessAdapter.paths.dependencies, equipment.project.typeChecker.name, "package.json"));

    return {
      legacyProducts: await this.authority.listLegacyProducts(root),
      missingKeys,
      decisionKeys: (await this.authority.listDecisionVariables(root)).map((variable) => ({
        variable, held: Boolean(held[variable]), retiredHeld: Boolean(held[RETIRED_KEY]),
      })),
      packageManagerVersion: lock?.apm_version,
      pendingApprovals: pending.status === 0 && /unapproved/.test(pending.stdout),
      typeCheckerVersion: tool ? PackageVersionRecordSchema.parse(JSON.parse(tool)).version : undefined,
    };
  }

  async readCheckpoints(root: string, env = this.authority.environment()): Promise<DeclaredCheckpointsResponse> {
    const held = this.authority.loadEnv(root, env);

    try {
      const declared = DeclaredCheckpointRecordSchema.array().parse(await this.authority.listCheckpoints?.(root) ?? []);

      return {
        declared,
        unset: declared.flatMap(({ name, keys = [] }) => keys.filter((key) => !held[key]).map((variable) => ({ checkpoint: name, variable }))),
      };
    } catch (cause) {
      throw new MaintenanceException("Unable to read the checkpoints that factory.config.ts declares under verification.checkpoints", { cause });
    }
  }

  listProcedures(root: string) {
    return this.authority.readProcedures(root);
  }

  async readHoldings(root: string): ReturnType<EquipmentAdapterInterface["readHoldings"]> {
    const folders = [...new Set([".", ...await this.authority.listProductRoots(root)])];

    return this.holdingsOf(root, folders);
  }

  async readRuleConformance(root: string): Promise<RuleConformanceRecordResponse[]> {
    try {
      return RuleComparisonResponseSchema.parse(await this.authority.readRules(root));
    } catch (cause) {
      throw new MaintenanceException("Unable to read rule conformance", { cause });
    }
  }

  holdingsOf(root: string, roots: string[]): Awaited<ReturnType<EquipmentAdapterInterface["readHoldings"]>> {
    const folders = [...new Set([".", ...roots])].map((path) => join(root, path));

    return {
      scripts: new Set(folders.flatMap((folder) => Object.keys(manifest(folder).scripts ?? {}))),
      binaries: (name) => folders.some((folder) => existsSync(join(folder, HarnessAdapter.paths.dependencies, ".bin", name))),
      file: (path) => folders.some((folder) => existsSync(join(folder, path))),
    };
  }
}
