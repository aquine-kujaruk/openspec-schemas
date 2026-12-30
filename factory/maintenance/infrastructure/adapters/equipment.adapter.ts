import { RuleComparisonResponseSchema } from "../adapter-interfaces/equipment.adapter-interface.ts";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { EquipmentInstallationService } from "../../domain/services/equipment-installation.service.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { dirname, join, relative } from "node:path";
import { parse, parseAllDocuments, parseDocument } from "yaml";
import { MaintenanceException } from "../../domain/exceptions/maintenance.exceptions.ts";

import { DEFAULTS, EquipmentManifestSchema, InstalledRecordSchema, PackageVersionRecordSchema, RepairKind, RETIRED_KEY,
  SchemaConfigurationRecordSchema, SECTION, VersionLockSchema, type EquipmentAdapterInterface, type EquipmentAuthority, type EquipmentInstallationResponse, type RuleConformanceRecordResponse } from "../adapter-interfaces/equipment.adapter-interface.ts";

const runtime = new ProcessAdapter();
const { capture } = runtime;

const { copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } = new FileSystemAdapter();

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
const GUARDS = [`${COMMAND} write authorize`, `${COMMAND} commit authorize`, `${COMMAND} stage hold`];

const text = (path: string): string | undefined => existsSync(path) ? readFileSync(path, "utf8") : undefined;

const manifest = (root: string) => EquipmentManifestSchema.parse(JSON.parse(text(join(root, "package.json")) ?? "{}"));

const fromYAML = (path: string): unknown => parse(text(path) ?? "") ?? {};

type ProjectProducts = {
  legacyProducts(root: string): Promise<Array<{ name: string }>>;
  readProjectConfig(root: string): Promise<{ products?: Record<string, { root: string }>; artifacts?: { place: string } } | undefined>;
  projectProducts(root: string): Promise<{ name: string; config: { platform: { name: string }; modulePackages: boolean; review: { keyVariable: string } } }[]>;
};

export class EquipmentAdapter implements EquipmentAdapterInterface {
  static forProject(products: ProjectProducts, readProcedures: EquipmentAuthority["readProcedures"]): EquipmentAdapter {
    const environment = new EnvironmentAdapter();
    const installation = new EquipmentInstallationService();

    return new EquipmentAdapter({
      readProcedures,
      listLegacyProducts: async (root) => (await products.legacyProducts(root)).map(({ name }) => name),
      listProductRoots: async (root) => Object.values((await products.readProjectConfig(root))?.products ?? {}).map((product) => product.root),
      hasWebProduct: async (root) => (await products.projectProducts(root)).some((product) => product.config.platform.name === "web"),
      hasModulePackages: async (root) => (await products.projectProducts(root)).some((product) => product.config.modulePackages),
      hasGithubArtifacts: async (root) => (await products.readProjectConfig(root))?.artifacts?.place === "github",
      listDecisionVariables: async (root) => {
        const configured = (await products.projectProducts(root)).map(({ config }) => config.review.keyVariable);

        return [...new Set(configured.length ? configured : [DEFAULTS.keyVariable])];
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
      withSection: (own, instructions) => installation.withSection(own, instructions),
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
    for (const place of Object.values(PLACES)) {
      const assets = join(place.skills, SETUP_ASSETS);
      const record = text(join(root, assets, INSTALLED));
      if (record) return { installed: InstalledRecordSchema.parse(JSON.parse(record)), assets };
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
      web: equipment.project.e2e ? await this.authority.hasWebProduct(root) : false,
      modulePackages: equipment.project.workspace ? await this.authority.hasModulePackages(root) : false,
      node,
      agents: equipment.agents.map((name) => {
        const place = PLACES[name];
        if (!place) return { name };
        const instruction = place.instruction;

        return {
          name,
          skills: place.skills,
          missingSkills: equipment.workInstructions.filter((phase) =>
            !existsSync(inRoot(join(place.skills, phase, "SKILL.md")))),
          ...("rules" in instruction ? {
            rules: instruction.rules,
            missingRules: Object.keys(equipment.instructions).filter((key) =>
              !existsSync(inRoot(join(instruction.rules, `${key}.md`)))),
          } : {
            instructionFile: instruction.file,
            instructionText: text(inRoot(instruction.file)),
          }),
          hooks: place.hooks,
          unwiredGuards: equipment.controls.length ? this.unwiredGuards(root, name) : [],
        };
      }),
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
      case RepairKind.Instruction: {
        const bodies = Object.values(equipment.instructions);
        writeFileSync(inRoot(repair.file), this.authority.withSection(repair.before, bodies));
        const manifestPath = inRoot("apm.yml");
        const before = text(manifestPath);
        if (!before) break;
        const document = parseDocument(before);

        document.setIn(["compilation", "agents_md"], {
          mode: "managed_section",
          start_marker: SECTION.start,
          end_marker: SECTION.end,
        });

        writeFileSync(manifestPath, String(document));
        break;
      }
      case RepairKind.Ignore:
        writeFileSync(inRoot(repair.file), this.authority.withIgnoreSection(repair.before, repair.entries));
        break;
      case RepairKind.Environment:
        this.authority.copyFile(repair.from, inRoot(ENVIRONMENT_FILE));
        break;
    }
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
