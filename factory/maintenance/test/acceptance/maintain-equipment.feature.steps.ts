// Synced by feat2test. Matching step implementations are preserved.

import { declareProducts } from "factory/sdk";
import { products as catalog } from "../../../plant.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect } from "vitest";
import { MaintainEquipmentUseCase } from "../../application/use-cases/maintain-equipment.use-case.ts";
import { EquipmentEntity } from "../../domain/entities/equipment.entity.ts";
import type { MaintenanceReportAggregate } from "../../domain/aggregates/maintenance-report.aggregate.ts";
import { MaintenanceKind } from "../../domain/schemas/maintenance-item.schema.ts";
import { NeedKind } from "../../domain/schemas/procedure-reading.schema.ts";
import { EquipmentInstallationService, SECTION } from "../../domain/services/equipment-installation.service.ts";
import type { BuiltProjectParams } from "../../domain/schemas/builder-type.schema.ts";
import { BuilderTypeValueObject } from "../../domain/value-objects/builder-type.value-object.ts";
import type { EquipmentReadingParams, HarnessFileParams, LeftCheckoutParams, RetiredAgentReadingParams } from "../../domain/schemas/equipment-reading.schema.ts";
import { RuleChange, type RuleConformanceParams } from "../../domain/schemas/rule-conformance.schema.ts";

import { InMemoryEquipmentRepository } from "./repositories/in-memory-equipment.repository.ts";

const WORKSTREAM_TEXTS = { "app-domain": "How the core is built.", infrastructure: "How the resources are read." };
const TEXTS = { ...WORKSTREAM_TEXTS, step: "Run the one command.", seams: "Write the signatures.", phase: "Build the phase.", finder: "Look for it.", refuter: "Judge it.", walker: "Walk it." };
const SCRIPT = "export const meta = { name: 'factory-implement' };";
const AGENT_TYPES = ".claude/agents";
const STEP_FILE = `${AGENT_TYPES}/factory-step.md`;
const OLD_FILE = `${AGENT_TYPES}/factory-old.md`;
const REVIEWER = `${AGENT_TYPES}/reviewer.md`;
const WORKFLOW = ".claude/workflows/factory-implement.js";
const VERIFY_SCRIPT = "export const meta = { name: 'factory-verify' };";
const VERIFY_WORKFLOW = ".claude/workflows/factory-verify.js";
const WORKFLOWS: [string, string][] = [[WORKFLOW, SCRIPT], [VERIFY_WORKFLOW, VERIFY_SCRIPT]];
const FLOW = "Every intention that changes something enters through the plan skill.";
const E2E = { e2e: "0.22.0", "@e2e-dev/web": "0.15.4", "@e2e-dev/acp": "0.1.0", "@agentclientprotocol/claude-agent-acp": "0.120.1" };
const PHASES = ["plan", "implement", "verify", "archive", "feedback"];
const SCRATCH = [".playwright-cli/", ".impeccable/", "test-results/"];
const SCRATCH_BLOCK = new EquipmentInstallationService().withIgnoreSection(undefined, SCRATCH).trim();
const ORIGINAL = "/original/.env";
const ORIGINAL_ENVIRONMENT = "MADE_UP=SECRET-of-the-original\n";
const OWN_ENVIRONMENT = "MADE_UP=SECRET-of-its-own\n";
const INSTRUCTION_FILE = "AGENTS.md";
const EMPTY_GUARDS = ".codex/hooks.json";
const OWN_IGNORE = /^own-\d+\/$/;

export function createSteps() {
  const repository = new InMemoryEquipmentRepository();
  const setup = new MaintainEquipmentUseCase(repository);
  const lacking = new Set<string>();
  const env: Record<string, string | undefined> = {};
  let version = "1.2.0";
  let pin: string | undefined;
  let installedSchemas = ["clean-cli"];
  let alreadyLinked = true;
  let initialDefault = "clean-cli";
  let targets = ["claude"];
  let lackForAgent: { piece: string; agent: string } | undefined;
  const retired: RetiredAgentReadingParams[] = [];
  const foreignExecutors: { file: string; executor: string }[] = [];
  let productPlatform: string | undefined;
  let keptChecks: { file: string; generated: boolean }[] = [];
  let shallow = false;
  let heldLeftover = "";
  let projectPackages: Record<string, string> = {};
  let outcome: MaintenanceReportAggregate | null = null;
  let ignoreOwn = 0;
  let ignoreBlock = "current";
  let workingCopy: string[] = [];
  let linked = false;
  let built: BuiltProjectParams = { declared: false, products: [] };
  /** The files of the harness the project holds, by their path; absent in a row that says nothing of them. */
  let harness: Map<string, string> | undefined;
  const claudeCode: { needed?: string; found?: string } = {};
  const leftCheckouts: LeftCheckoutParams[] = [];
  let branchesBefore: string[] = [];
  let heldOfBuild = false;
  let checkpoints: EquipmentReadingParams["checkpoints"];

  /** What the package ships and what the project holds under its names. */
  const harnessFiles = (): HarnessFileParams[] => {
    if (!harness) return [];
    const builders = BuilderTypeValueObject.allOf(TEXTS, built).map(({ name, file }) => ({ part: "the builders" as const, file: `${AGENT_TYPES}/${name}.md`, expected: file }));
    const shipped = [...builders, ...WORKFLOWS.map(([file, expected]) => ({ part: "the saved workflows" as const, file, expected }))];
    const others = [...harness.keys()].filter((file) => file.includes("/factory-") && !shipped.some((ship) => ship.file === file)).map((file) => ({ part: "the builders" as const, file }));

    return [...shipped, ...others].map((file) => ({ ...file, held: harness!.get(file.file) }));
  };

  const project = () => {
    repository.equipment = new EquipmentEntity({
      name: "backend",
      version,
      processes: installedSchemas,
      workInstructions: PHASES,
      controls: ["guards.json"],
      builders: TEXTS,
      workflows: { "factory-implement": SCRIPT, "factory-verify": VERIFY_SCRIPT },
      claudeCode: claudeCode.needed,
      command: `factory-${version}.tgz`,
      assets: ".claude/skills/setup/assets",
      agents: targets,
      instructions: { flow: FLOW },
      packageManager: { name: "apm", version: "0.35.1" },
      project: {
        testRunner: "vitest",
        typeChecker: { name: "typescript", version: "7.0.2" },
        types: { "@types/node": "22.20.7" },
        ...(productPlatform ? { e2e: { packages: E2E, node: "22.22.3" } } : {}),
      },
    });

    const depends = pin ?? version;
    repository.lockfileVersion = depends === "none" || lacking.has("the pinned command") ? undefined : depends;
    repository.defaultSchema = initialDefault === "none" ? undefined : initialDefault;
    const lacks = (piece: string, agent: string) => lackForAgent?.piece === piece && lackForAgent.agent === agent;

    repository.reading = {
      pinned: repository.lockfileVersion,
      links: installedSchemas.map((schema, i) => ({
        schema,
        path: `openspec/schemas/${schema}`,
        holds: Boolean(repository.lockfileVersion) && alreadyLinked && !(i === 0 && lacking.has("a schema link")),
        ownFolder: false,
      })),
      hasDefault: repository.defaultSchema !== undefined,
      missingRoots: lacking.has("the consolidated roots") ? ["openspec/specs", "openspec/adr", "openspec/runbooks"] : [],
      declared: {
        ...(!lacking.has("a test runner") ? { vitest: "4.1.0" } : {}),
        ...(!lacking.has("a type checker") ? { typescript: "7.0.2" } : {}),
        ...(!lacking.has("the type definitions") ? { "@types/node": "22.20.7" } : {}),
        ...projectPackages,
      },
      web: productPlatform === "web",
      keptChecks,
      shallow,
      node: "22.22.3",
      agents: targets.map((name) => ({
        name,
        skills: `.${name}/skills`,
        missingSkills: lacks("the phase skills", name) ? ["plan"] : [],
        rules: `.${name}/rules`,
        missingRules: lacks("the flow instruction", name) ? ["flow"] : [],
        unwiredGuards: lacks("the guards", name) ? ["factory write authorize"] : [],
        hooks: `.${name}/hooks.json`,
      })),
      retired,
      foreignExecutors,
      scratch: { file: ".gitignore", expected: [...SCRATCH, ...workingCopy], text: ignoreText() },
      environmentFile: {
        held: repository.environmentFiles.has(".env"),
        ...(linked && repository.environmentFiles.has(ORIGINAL) ? { original: ORIGINAL } : {}),
      },
      harnessFiles: harnessFiles(),
      claudeCode: claudeCode.found,
      leftCheckouts,
      checkpoints,
    };
  };

  const ignoreText = (): string | undefined => {
    const own = Array.from({ length: ignoreOwn }, (_item, i) => `own-${i + 1}/`).join("\n");
    const block = lacking.has("the scratch ignore block") ? "absent" : ignoreBlock;
    if (block === "absent") return own ? `${own}\n` : undefined;
    const installation = new EquipmentInstallationService();

    return installation.withIgnoreSection(own, block === "outdated" ? SCRATCH.slice(0, 1) : SCRATCH);
  };

  const ignored = () => repository.reading.scratch.text ?? "";

  const instruction = () => repository.instructionFiles.get(INSTRUCTION_FILE) ?? "";

  /** The instruction file as an earlier release left it: the project's lines, then the marked section. */
  const holdSection = (own: string[]) => {
    const text = [...own, ...(own.length ? [""] : []), SECTION.start, FLOW, SECTION.end, ""].join("\n");
    repository.instructionFiles.set(INSTRUCTION_FILE, text);
    retired[0]!.section = { file: INSTRUCTION_FILE, text };
  };

  /** The report of the only item a row speaks of, or that there is none. */
  const reportedAs = (report: string, isAbout: (item: MaintenanceReportAggregate["items"][number]) => boolean): void => {
    expect(outcome!.items.filter(isAbout).map((item) => item.report)).toEqual(report === "not reported" ? [] : [report]);
  };

  return {
    // Context
    skillsNameCommandVersion(skillsVersion: string): void {
      version = skillsVersion;
    },
    commandDependencyBefore(before: string): void {
      pin = before;
    },
    installedPackageHolds(schemas: string): void {
      installedSchemas = schemas.split(", ");
      alreadyLinked = false;
    },
    defaultSchemaBefore(defaultBefore: string): void {
      initialDefault = defaultBefore;
    },
    projectLacking(requirement: string): void {
      lacking.add(requirement);
    },
    installedPackageNamesAgents(agents: string): void {
      targets = agents.split(", ");
    },
    projectLacksPieceForAgent(piece: string, agent: string): void {
      lackForAgent = { piece, agent };
    },
    runbookNeedsKey(slug: string, key: string): void {
      repository.procedures.set(slug, {
        file: `openspec/runbooks/access/${slug}.md`,
        body: `**Requires** ${key} in .env.`,
        keys: [key],
      });
    },
    keyPresence(key: string, presence: string): void {
      if (presence === "in .env") repository.dotenvKeys.add(key);
      else if (presence === "in the environment") env[key] = "present";
      else expect(presence).toBe("absent");
    },
    productOfPlatform(platform: string): void {
      productPlatform = platform;
    },
    projectDeclaresPackages(declared: string): void {
      if (declared === "nothing") return;

      projectPackages = Object.fromEntries(declared.split(", ").map((entry) => {
        const separator = entry.lastIndexOf("@");

        return [entry.slice(0, separator), entry.slice(separator + 1)];
      }));
    },
    runbookRuns(slug: string, command: string): void {
      repository.procedures.set(slug, {
        file: `openspec/runbooks/setup/${slug}.md`,
        body: ["```bash", "# from the repository root", command, "```"].join("\n"),
      });
    },
    projectHolds(holding: string): void {
      const [, kind, name] = /^the (script|binary|file) (\S+)$/.exec(holding) ?? [];

      if (kind === NeedKind.Script) repository.scripts.add(name!);
      else if (kind === NeedKind.Binary) repository.binaries.add(name!);
      else if (kind === NeedKind.File) repository.files.add(name!);
      else expect(holding).toBe("nothing");
    },
    recordedLedger(rule: string, before: string): void {
      expect(["absent", "present"]).toContain(before);
      repository.ruleConformance = [{ rule, change: RuleChange.Unchanged, files: [] }];
    },
    installedLedger(rule: string, change: string): void {
      repository.ruleConformance = [{ rule, change: change as RuleConformanceParams["change"], files: [] }];
    },
    codeAgainstRule(state: string, rule: string): void {
      const files = state === "breaks" ? [`src/orders/${rule}.ts`] : [];

      repository.ruleConformance = repository.ruleConformance.map((conformance) =>
        conformance.rule === rule && conformance.change !== RuleChange.Removed ? { ...conformance, files } : conformance);
    },
    async projectDeclaresProducts(products: string): Promise<void> {
      const root = mkdtempSync(join(tmpdir(), "legacy-equipment-"));

      try {
        const declarations = products.split(", ").map((product) =>
          product.endsWith(" marked legacy") ? product : `${product} with clean-cli`,
        ).join(", ");

        declareProducts(root, declarations);
        repository.legacyProducts = (await catalog.legacyProducts(root)).map(({ name }) => name);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    },
    ignoreFileWithOwnLines(ownLines: string): void {
      ignoreOwn = Number(ownLines);
    },
    scratchBlockIs(section: string): void {
      expect(["absent", "current", "outdated"]).toContain(section);
      ignoreBlock = section;
    },
    artifactsLiveIn(place: string): void {
      expect(["GitHub", "the local folder"]).toContain(place);
      workingCopy = place === "GitHub" ? HarnessAdapter.paths.commits.workingCopy : [];
    },
    decisionModelReadsFrom(variable: string): void {
      repository.decisionVariables = [variable];

      // A runbook names the same key: setup reports it once.
      repository.procedures.set("decision-model", { file: "openspec/runbooks/access/decision-model.md", body: "", keys: [variable] });
    },
    checkoutHoldsKeys(held: string): void {
      if (held === "no key") return;
      const [, name, place] = /^(\S+) in (\.env|the environment)$/.exec(held)!;

      if (place === ".env") repository.dotenvKeys.add(name!);
      else env[name!] = "present";
    },
    setupRunsIn(checkout: string): void {
      expect(["a worktree", "the original checkout"]).toContain(checkout);
      linked = checkout === "a worktree";
    },
    ownEnvironmentFile(own: string): void {
      expect(["absent", "a file of its own"]).toContain(own);
      if (own !== "absent") repository.environmentFiles.set(".env", OWN_ENVIRONMENT);
    },
    originalEnvironmentFile(original: string): void {
      expect(["a .env", "no .env"]).toContain(original);
      if (original === "a .env") repository.environmentFiles.set(ORIGINAL, ORIGINAL_ENVIRONMENT);
    },
    projectInstalledForRetiredAgent(): void {
      retired.push({ name: "codex", deployedSkills: [], wiredGuards: [] });
    },
    projectStillHolds(leftover: string): void {
      const agent = retired[0]!;

      const holds: Record<string, () => unknown> = {
        "the target codex in apm.yml": () => agent.targetIn = "apm.yml",
        "the flow instruction's section in AGENTS.md": () => holdSection([]),
        "deployed skills under .agents/skills": () => agent.deployedSkills.push(".agents/skills/plan/SKILL.md"),
        "guards under .codex that call the command": () => agent.wiredGuards.push(EMPTY_GUARDS),
        "a .codex/hooks.json that holds no guard": () => {
          agent.emptyGuards = EMPTY_GUARDS;
          repository.files.add(EMPTY_GUARDS);
        },
        "a file of its own under .codex": () => repository.files.add(".codex/config.toml"),
        "a skill of its own under .agents/skills": () => repository.files.add(".agents/skills/deploy/SKILL.md"),
        "nothing of that agent": () => undefined,
      };

      expect(Object.keys(holds)).toContain(leftover);
      holds[leftover]!();
    },
    retiredInstructionFileWithOwnLines(ownLines: string): void {
      holdSection(Array.from({ length: Number(ownLines) }, (_item, i) => `Project rule ${i + 1}.`));
    },
    projectWroteFile(ownFile: string): void {
      repository.files.add(ownFile);
    },
    webProduct(): void {
      productPlatform = "web";
      projectPackages = E2E;
    },
    e2eConfigurationRunsOn(executor: string): void {
      expect(["codex", "claudeCode", "no executor"]).toContain(executor);
      if (executor === "codex") foreignExecutors.push({ file: "e2e.config.ts", executor });
    },
    projectHoldsLeftover(leftover: string): void {
      const file = "apps/api/src/billing/vite.config.ts";

      const holds: Record<string, () => unknown> = {
        "the vite.config.ts an earlier release generated": () => keptChecks = [{ file, generated: true }],
        "a vite.config.ts edited by hand": () => keptChecks = [{ file, generated: false }],
        "a clone made with only its last commit": () => shallow = true,
        "its whole history and no vite.config.ts": () => undefined,
        "no commit that attests anything and no vite.config.ts": () => undefined,
        "no declaration of vite-plus and no vite.config.ts": () => undefined,
      };

      expect(Object.keys(holds)).toContain(leftover);
      heldLeftover = leftover;
      holds[leftover]!();
    },
    projectWithProductsInstalled(products: string): void {
      const named = /^the product (\S+)$/.exec(products)?.[1];
      if (!named) expect(products).toBe("no product declared");
      built = { declared: named !== undefined, products: [{ name: named ?? "", root: named ? `apps/${named}` : ".", workstreams: Object.keys(WORKSTREAM_TEXTS) }] };
    },
    projectHoldsHarnessFiles(held: string): void {
      const builders = (project: BuiltProjectParams) => BuilderTypeValueObject.allOf(TEXTS, project).map(({ name, file }): [string, string] => [`${AGENT_TYPES}/${name}.md`, file]);
      const every = () => [...builders(built), ...WORKFLOWS];
      const undeclared = { ...built, declared: false };

      const holds: Record<string, () => [string, string][]> = {
        "no builder and no workflow": () => [],
        "every builder, named factory-app-domain and the like": () => builders(undeclared),
        "every builder, factory-step edited by hand": () => [...every(), [STEP_FILE, "edited"]],
        "every builder and a file factory-old.md": () => [...every(), [OLD_FILE, "old"]],
        "every builder, the workflow and its own agent reviewer.md": () => [...every(), [REVIEWER, "reviewer"]],
      };

      expect(Object.keys(holds)).toContain(held);
      harness = new Map(holds[held]!());
    },
    projectHoldsModels(products: string, models: string): void {
      this.projectWithProductsInstalled(products);

      built.models = models === "nothing" ? {} : Object.fromEntries(models.split(", ").map((entry) => {
        const [, key, model] = /^(\S+?)(?:: (\S+)| left empty)$/.exec(entry)!;

        return [key!, model ?? ""];
      }));

      harness = new Map();
    },
    packageNeedsClaudeCode(needed: string): void {
      claudeCode.needed = needed;
    },
    pathHoldsClaudeCode(found: string): void {
      claudeCode.found = found === "nothing" ? undefined : found;
    },
    projectWithEveryBuilder(): void {
      this.projectWithProductsInstalled("no product declared");
      this.projectHoldsHarnessFiles("every builder, the workflow and its own agent reviewer.md");
    },
    projectHoldsLeft(left: string): void {
      const branch = "add-orders--2";

      const leave = (reason: string, holdsWork: boolean) => {
        repository.branches.set(branch, holdsWork);
        leftCheckouts.push({ checkout: `/home/ana/.worktrees/shop/${branch}`, branch, reason });
      };

      const procedure = (body: string) => repository.procedures.set("build-a-phase", { file: "openspec/runbooks/operate/build-a-phase.md", body });

      const holds: Record<string, () => unknown> = {
        "the checkout of phase 2 of a change that is archived": () => leave("its change is archived", true),
        "the checkout of a merged phase, holding nothing": () => leave("its phase is merged", false),
        "the checkout of a phase that is being built": () => repository.branches.set(branch, true),
        "a procedure whose step runs git worktree add for a phase": () => procedure("1. Cut a worktree for each phase: `git worktree add <path>`."),
        "a rule of its own that says to run factory stage start by hand": () => repository.rules.set(".claude/rules/build.md", "Run `pnpm exec factory stage start <change> <phase>` in it."),
        "the flow instruction the package installs": () => repository.rules.set(".claude/rules/flow.md", "Run `pnpm exec factory stage start <change> <phase>` in it."),
      };

      expect(Object.keys(holds)).toContain(left);
      holds[left]!();
      branchesBefore = [...repository.branches.keys()];
      heldOfBuild = true;
    },
    projectWhereState(state: string): void {
      this.projectWithEveryBuilder();
      const lose = (file: string) => harness!.delete(file);

      const declares = (fault: string, repair: string, checkpoint = "security-scan") =>
        checkpoints = { faults: [{ checkpoint, fault, repair }], unset: [] };

      const states: Record<string, () => unknown> = {
        "everything of verification is as setup writes it": () => undefined,
        "the agent type factory-finder is absent": () => lose(`${AGENT_TYPES}/factory-finder.md`),
        "the agent type factory-walker was edited by hand": () => harness!.set(`${AGENT_TYPES}/factory-walker.md`, "edited"),
        "the saved workflow factory-verify is absent": () => lose(VERIFY_WORKFLOW),
        "the configuration declares a checkpoint that waits for an unknown one": () => declares("it waits for lint, which nobody declares", "wait for one of: certificates"),
        "the configuration declares a checkpoint named certificates": () => declares("the name certificates is taken", "give it another name", "certificates"),
        "a declared checkpoint needs SCAN_TOKEN, which is unset": () => checkpoints = { faults: [], unset: [{ checkpoint: "security-scan", variable: "SCAN_TOKEN" }] },
      };

      expect(Object.keys(states)).toContain(state);
      states[state]!();
      heldOfBuild = true;
    },

    // Action
    async runSetupWithRepair(): Promise<void> {
      project();
      outcome = await setup.execute(".", { fix: true, env });
    },
    async runSetupWithoutRepair(): Promise<void> {
      project();
      outcome = await setup.execute(".", { env });
    },
    async runSetupThenRepair(): Promise<void> {
      project();
      outcome = await setup.execute(".", { env });
      await setup.execute(".", { fix: true, env });
    },

    // Outcome
    commandDependencyAfter(after: string): void {
      expect(repository.reading.pinned).toBe(after);
    },
    lockfileRecordsCommand(after: string): void {
      expect(repository.lockfileVersion).toBe(after);
    },
    projectResolvesSchema(schema: string): void {
      expect(repository.reading.links.find((link) => link.schema === schema)?.holds).toBe(true);
    },
    defaultSchemaAfter(defaultAfter: string): void {
      expect(repository.defaultSchema).toBe(defaultAfter);
    },
    reportsRequirementAs(requirement: string, report: string): void {
      reportedAs(report, (item) => requirement === "the key of a runbook" ? item.detail.startsWith("the key ") : item.requirement === requirement);
    },
    setupExitStatus(status: string): void {
      expect(outcome!.status, JSON.stringify(outcome!.items)).toBe(Number(status));
    },
    projectFilesChanged(changedFiles: string): void {
      expect(repository.repairs).toHaveLength(Number(changedFiles));
    },
    reportsDrift(before: string, skillsVersion: string): void {
      const drift = outcome!.items.filter((item) => item.kind === MaintenanceKind.Drift);
      expect(drift).toHaveLength(1);
      expect(drift[0]!.detail).toContain(before);
      expect(drift[0]!.detail).toContain(skillsVersion);
    },
    reportsPieceMissingForAgent(piece: string, agent: string): void {
      const found = outcome!.items.filter((item) => item.requirement === piece && item.agent === agent);
      expect(found.map((item) => item.kind)).toEqual([MaintenanceKind.Missing]);
    },
    setupNotes(note: string): void {
      const notes = outcome!.items.filter(({ kind }) => kind === MaintenanceKind.Note).map(({ detail }) => detail);

      if (note === "nothing about a legacy product") expect(notes.join("\n")).not.toContain("is legacy");
      else expect(notes.join("\n")).toContain(note);
    },
    ignoreFileHoldsScratchBlock(copies: string): void {
      expect(ignored().split(SCRATCH_BLOCK)).toHaveLength(Number(copies) + 1);
      expect(ignored().split("# factory:start")).toHaveLength(Number(copies) + 1);
    },
    ignoreFileOwnLines(ownLinesAfter: string): void {
      expect(ignored().split("\n").filter((line) => OWN_IGNORE.test(line))).toHaveLength(Number(ownLinesAfter));
    },
    fileIsTracked(file: string, tracked: string): void {
      // Git itself judges the ignore file setup leaves.
      const root = mkdtempSync(join(tmpdir(), "ignored-working-copy-"));

      try {
        execFileSync("git", ["init", "-q"], { cwd: root });
        writeFileSync(join(root, ".gitignore"), ignored());
        const judged = spawnSync("git", ["check-ignore", "-q", "--no-index", file], { cwd: root });
        expect(judged.status === 0 ? "ignored" : "in the history", ignored()).toBe(tracked);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    },
    reportsDecisionModelKeyAs(report: string): void {
      reportedAs(report, ({ requirement, detail }) => requirement === "the key of the decision model" || detail.startsWith("the key "));
    },
    findingSays(detail: string): void {
      const said = outcome!.items.find(({ requirement }) => requirement === "the key of the decision model")?.detail;

      const expected: Record<string, string[]> = {
        "where the key is set": [".env", "original checkout", "cloud environment"],
        "the model moved, and the guide": ["moved", "OPENAI_API_KEY", "upgrading.md"],
        "the line of the configuration": ["factory.config.ts", "review.keyVariable", "remove that line"],
      };

      if (detail === "nothing") expect(said).toBeUndefined();
      else for (const part of expected[detail]!) expect(said).toContain(part);
    },
    reportsEnvironmentFileAs(report: string): void {
      const reported = outcome!.items.filter(({ requirement }) => requirement === "the environment file of a worktree");
      expect(reported.map((item) => item.report)).toEqual(report === "not reported" ? [] : [report]);
      expect(JSON.stringify(outcome!.items)).not.toContain("SECRET");
    },
    repairLeaves(repaired: string): void {
      const { harnessFiles: files } = repository.reading;
      const holds = (file: string) => files.find((harness) => harness.file === file)?.held;

      const written: Record<string, () => void> = {
        "factory-app-domain and the others written": () => expect(files.filter(({ held, expected }) => held !== expected || !holds(`${AGENT_TYPES}/factory-app-domain.md`))).toEqual([]),
        "factory-implement written": () => expect(holds(WORKFLOW)).toBe(SCRIPT),
        "factory-api-app-domain and the others written": () => expect([holds(`${AGENT_TYPES}/factory-api-app-domain.md`), files.filter(({ held, expected }) => held !== expected)]).toEqual([expect.stringContaining("apps/api"), []]),
        "factory-step written again": () => expect(holds(STEP_FILE)).toContain(TEXTS.step),
        "written again": () => expect([repository.repairs.length, files.filter(({ held, expected }) => held !== expected)]).toEqual([1, []]),
        "factory-old.md removed": () => expect(files.map(({ file }) => file)).not.toContain(OLD_FILE),
        "reviewer.md as it was": () => expect(repository.repairs).toEqual([]),
        "no checkout, its branch kept": () => expect([repository.reading.leftCheckouts, [...repository.branches.keys()]]).toEqual([[], branchesBefore]),
        "no checkout and no branch": () => expect([repository.reading.leftCheckouts, repository.branches.size]).toEqual([[], 0]),
      };

      if (written[repaired]) return written[repaired]();
      if (heldOfBuild) return expect([repaired, repository.repairs, [...repository.branches.keys()]]).toEqual(["as it was", [], branchesBefore]);

      if (heldLeftover) {
        const { reading, repairs } = repository;

        const left: Record<string, () => void> = {
          removed: () => expect([reading.keptChecks, repairs.length]).toEqual([[], 1]),
          "left and named": () => {
            expect([reading.keptChecks.length, repairs]).toEqual([1, []]);
            expect(outcome!.items.find(({ requirement }) => requirement === "module packages")?.detail).toContain(reading.keptChecks[0]!.file);
          },
          "fetched whole": () => expect([reading.shallow, repairs.length]).toEqual([false, 1]),
          "as it was": () => expect(repairs).toEqual([]),
        };

        expect(Object.keys(left)).toContain(repaired);
        left[repaired]!();

        return;
      }

      const contents: Record<string, string | undefined> = {
        "a copy of the original's .env": ORIGINAL_ENVIRONMENT, "its own file as it was": OWN_ENVIRONMENT, "no .env": undefined,
      };

      expect(Object.keys(contents)).toContain(repaired);
      expect(repository.environmentFiles.get(".env")).toBe(contents[repaired]);
    },
    retiredInstructionFileIs(fileAfter: string): void {
      expect(repository.instructionFiles.has(INSTRUCTION_FILE) ? "present" : "absent").toBe(fileAfter);
    },
    instructionFileHoldsFlowInstruction(copies: string): void {
      expect(instruction().split(FLOW)).toHaveLength(Number(copies) + 1);
    },
    instructionFileOwnLines(ownLinesAfter: string): void {
      expect(instruction().split("\n").filter((line) => /^Project rule \d+\.$/.test(line))).toHaveLength(Number(ownLinesAfter));
    },
    projectFileIs(ownFile: string, fileAfter: string): void {
      expect(repository.files.has(EMPTY_GUARDS)).toBe(false);
      expect(repository.files.has(ownFile) ? "present" : "absent").toBe(fileAfter);
    },
    builderWrittenWithModel(builder: string, model: string): void {
      const written = repository.reading.harnessFiles.find(({ file }) => file === `${AGENT_TYPES}/${builder}.md`)?.held;
      const line = /^model: (\S+)$/m.exec(written!)?.[1];
      expect(line).toBe(model === "no line of a model" ? undefined : model.replace("the model ", ""));
    },
    reportsClaudeCodeAs(report: string): void {
      const [reported, named] = report.split(", naming ");
      reportedAs(reported!, ({ requirement }) => requirement === "Claude Code");
      if (named) expect(outcome!.items.find(({ requirement }) => requirement === "Claude Code")!.detail).toContain(named);
    },
    leftReported(report: string): void {
      reportedAs(report, ({ requirement }) => ["phase checkouts", "a suspect runbook"].includes(requirement));
    },
  };
}
