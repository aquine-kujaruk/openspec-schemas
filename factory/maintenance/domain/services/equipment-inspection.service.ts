import { DEFAULTS, RETIRED_KEY } from "../../../shared/domain/schemas/review.schema.ts";
import type { EquipmentEntity } from "../entities/equipment.entity.ts";

import {
  RepairKind,
  type EquipmentFinding,
  type EquipmentNotesParams,
  type EquipmentReadingParams,
  type HarnessFileParams,
  type RetiredAgentReadingParams,
} from "../schemas/equipment-reading.schema.ts";

import { MaintenanceKind } from "../schemas/maintenance-item.schema.ts";
import { EquipmentInstallationService } from "./equipment-installation.service.ts";

const GUIDE = "node_modules/factory/docs/upgrading.md";
const AGAIN = "install the package again with the agent package manager";

export class EquipmentInspectionService {
  /** The keys of the decision model the checkout cannot reach: nothing repairs one but the person, or the file of the original checkout. */
  keyFindings({ decisionKeys }: EquipmentNotesParams): EquipmentFinding[] {
    return decisionKeys.flatMap(({ variable, held, retiredHeld }) => {
      const detail = EquipmentInspectionService.keyDetail(variable, held, retiredHeld);

      return detail ? [{ kind: MaintenanceKind.Missing, requirement: "the key of the decision model", detail }] : [];
    });
  }

  findings(equipment: EquipmentEntity, reading: EquipmentReadingParams): EquipmentFinding[] {
    const found: EquipmentFinding[] = [];

    const missing = (
      requirement: string,
      detail: string,
      props?: Pick<EquipmentFinding, "agent" | "repair">,
    ) => found.push({ kind: MaintenanceKind.Missing, requirement, detail, ...props });

    if (reading.pinned !== equipment.version) {
      const pinned = reading.pinned;

      found.push({
        kind: pinned ? MaintenanceKind.Drift : MaintenanceKind.Missing,
        requirement: "the pinned command",
        detail: pinned
          ? `the skills name factory ${equipment.version} and the project depends on ${pinned}`
          : `the project does not depend on factory ${equipment.version}`,
        repair: { kind: RepairKind.Pin, hadPin: Boolean(pinned) },
      });
    }

    for (const link of reading.links) {
      if (link.holds) continue;

      missing("a schema link", link.ownFolder
        ? `${link.path} is a folder of the project: remove it so the schema of the installed command takes its place`
        : `${link.path} does not lead to the schema inside the installed command`,
      link.ownFolder ? {} : { repair: { kind: RepairKind.Link, schema: link.schema } });
    }

    if (!reading.hasDefault)
      missing("the default schema", "openspec/config.yaml names no schema", {
        repair: { kind: RepairKind.Default },
      });

    const roots = reading.missingRoots;

    if (roots.length)
      missing("the consolidated roots", `${roots.join(", ")} ${roots.length > 1 ? "do" : "does"} not exist`, {
        repair: { kind: RepairKind.Roots, paths: roots },
      });

    const { scratch } = reading;
    const section = new EquipmentInstallationService().ignoreSectionOf(scratch.text);
    const ignoreRepair = { kind: RepairKind.Ignore, file: scratch.file, before: scratch.text, entries: scratch.expected };

    if (!section)
      missing("the scratch ignore block", `\`${scratch.file}\` does not hold the package's scratch section`, { repair: ignoreRepair });
    else if (section.join("\n") !== scratch.expected.join("\n"))
      found.push({
        kind: MaintenanceKind.Drift,
        requirement: "the scratch ignore block",
        detail: `the scratch section of \`${scratch.file}\` differs from the package's list`,
        repair: ignoreRepair,
      });

    const { e2e, testRunner, typeChecker, types } = equipment.project;

    if (reading.web && e2e) {
      const off = EquipmentInspectionService.missingPackages(e2e.packages, reading.declared);

      if (off.length)
        missing("the end-to-end tool", `a web product runs its end-to-end tests with ${off.join(", ")}: add ${off.length > 1 ? "them" : "it"} at that version to the project's development dependencies`);

      const node = reading.node;

      if (!(EquipmentInspectionService.atLeast(node, e2e.node) &&
        (node.replace(/^v/, "").startsWith("22.") || EquipmentInspectionService.atLeast(node, "24.8.0"))))
        missing("the end-to-end tool", `Node ${node} is older than the end-to-end tool needs: use Node ${e2e.node} or 24.8 and later`);
    }

    found.push(...EquipmentInspectionService.moduleLeftovers(reading.keptChecks));

    if (reading.shallow)
      found.push({
        kind: MaintenanceKind.Drift, requirement: "history",
        detail: "this clone lacks commits of its history, so what they attest cannot be read and every check would run again: fetch it whole with `git fetch --unshallow`",
        repair: { kind: RepairKind.History },
      });

    if (!(testRunner in reading.declared))
      missing("a test runner", `add ${testRunner} to the project's development dependencies`);

    if (!(typeChecker.name in reading.declared))
      missing("a type checker", `add ${typeChecker.name} ${typeChecker.version} to the project's development dependencies`);

    if (types) {
      const off = Object.entries(types).filter(([name]) => !(name in reading.declared));

      if (off.length)
        missing("the type definitions", `add ${off.map(([name, version]) => `${name} ${version}`).join(", ")} to the project's development dependencies`);
    }

    const { held, original } = reading.environmentFile;

    if (!held && original)
      missing("the environment file of a worktree", `this worktree holds no \`.env\` and its original checkout does: ${original}`, {
        repair: { kind: RepairKind.Environment, from: original },
      });

    for (const readingForAgent of reading.agents) {
      const { name: agent, skills, missingSkills, rules, missingRules, unwiredGuards, hooks } = readingForAgent;

      if (!skills) {
        missing("the phase skills", `the command does not know where ${agent} reads its skills`, { agent });
        continue;
      }

      if (missingSkills?.length)
        missing("the phase skills", `${missingSkills.join(", ")} not under ${skills}: ${AGAIN}`, { agent });

      if (missingRules?.length)
        missing("the flow instruction", `${missingRules.map((name) => `${name}.md`).join(", ")} not under ${rules}: ${AGAIN}`, { agent });

      if (equipment.controls.length && unwiredGuards?.length)
        missing("the guards", `${hooks} does not call ${unwiredGuards.join(" or ")}: ${AGAIN}`, { agent });
    }

    for (const { file, executor } of reading.foreignExecutors)
      missing("the end-to-end tool", `${file} runs its steps on \`${executor}\`: use \`claudeCode\` of \`@e2e-dev/acp\` in its place`);

    found.push(...EquipmentInspectionService.buildFindings(equipment, reading), ...EquipmentInspectionService.checkpointFindings(reading));

    return [...found, ...reading.retired.flatMap((retired) => EquipmentInspectionService.leftoversOf(retired))];
  }

  notes(equipment: EquipmentEntity, reading: EquipmentNotesParams): string[] {
    const judged = new Set(reading.decisionKeys.map(({ variable }) => variable));

    const found = reading.missingKeys.filter(({ name }) => !judged.has(name)).map(({ name, slug, file }) =>
      `the key ${name} that the procedure ${slug} (${file}) needs is in neither the environment nor .env: only the person can add it`,
    );

    for (const product of reading.legacyProducts)
      found.push(`the product ${product} is legacy: no check runs over it; delete it from factory.config.ts and its folder when its migration ends, or keep it on purpose while it serves production`);

    const { name, version } = equipment.packageManager;

    if (reading.packageManagerVersion && reading.packageManagerVersion !== version)
      found.push(`the package was installed with ${name} ${reading.packageManagerVersion} and built against ${version}`);

    if (reading.pendingApprovals)
      found.push(`${name} lists approvals as pending; review them with \`${name} approve --pending\``);

    const { typeChecker } = equipment.project;
    const have = reading.typeCheckerVersion;
    const major = (version: string) => Number(version.split(".")[0]);

    if (have && major(have) < major(typeChecker.version))
      found.push(`${typeChecker.name} ${have} is older than ${typeChecker.version}: the language server the package declares will not start`);

    return found;
  }

  /** One finding per thing left of a retired agent: setup repairs what setup wrote, and the package manager removes what it deployed. */
  private static leftoversOf({ name, targetIn, section, deployedSkills, wiredGuards, emptyGuards }: RetiredAgentReadingParams): EquipmentFinding[] {
    const found: EquipmentFinding[] = [];

    const left = (detail: string, repair?: EquipmentFinding["repair"]) =>
      found.push({ kind: MaintenanceKind.Drift, requirement: "a retired agent", detail, agent: name, ...(repair ? { repair } : {}) });

    if (targetIn)
      left(`${targetIn} still names ${name} among its targets`, { kind: RepairKind.Target, file: targetIn, agent: name });

    if (section)
      left(`${section.file} still holds the section of the flow instruction, which nothing writes any more`, {
        kind: RepairKind.Section, file: section.file, before: section.text,
      });

    if (deployedSkills.length) {
      const more = deployedSkills.length > 3 ? ` and ${deployedSkills.length - 3} more` : "";
      left(`${deployedSkills.slice(0, 3).join(", ")}${more} were deployed for ${name}: ${AGAIN}, which removes what it deployed`);
    }

    if (wiredGuards.length)
      left(`${wiredGuards.join(", ")} still call the command for ${name}: ${AGAIN}, which removes what it deployed`);

    if (emptyGuards)
      left(`${emptyGuards} holds no guard`, { kind: RepairKind.EmptyGuards, file: emptyGuards });

    return found;
  }

  /** What the build of a change needs in the project: its builders, its workflow and a Claude Code they run on, with no checkout left behind. */
  private static buildFindings({ claudeCode }: EquipmentEntity, { harnessFiles, claudeCode: found, leftCheckouts }: EquipmentReadingParams): EquipmentFinding[] {
    const parts = [...new Set(harnessFiles.map(({ part }) => part))];

    return [
      ...parts.flatMap((part) => this.harnessFinding(part, harnessFiles.filter((file) => file.part === part && file.held !== file.expected)) ?? []),
      ...(claudeCode && found && !this.atLeast(found, claudeCode) ? [{
        kind: MaintenanceKind.Missing, requirement: "Claude Code", detail: `Claude Code ${found} is on the path and the builders need ${claudeCode} or later: update it with \`claude update\``,
      }] : []),
      ...leftCheckouts.map(({ checkout, branch, reason }): EquipmentFinding => ({
        kind: MaintenanceKind.Drift, requirement: "phase checkouts", detail: `${checkout} is left of a build: ${reason}`, repair: { kind: RepairKind.Checkout, checkout, branch },
      })),
    ];
  }

  /** What the checkpoints of the project lack: nothing repairs one, because the configuration is the person's. */
  private static checkpointFindings({ checkpoints }: EquipmentReadingParams): EquipmentFinding[] {
    if (!checkpoints) return [];

    return [
      ...checkpoints.faults.map(({ checkpoint, fault, repair }) => ({
        kind: MaintenanceKind.Missing, requirement: "a checkpoint",
        detail: `\`${checkpoint}\` is badly declared in factory.config.ts, so verification refuses to run: ${fault}; ${repair}`,
      })),
      ...checkpoints.unset.map(({ checkpoint, variable }) => ({
        kind: MaintenanceKind.Note, requirement: variable,
        detail: `the checkpoint \`${checkpoint}\` needs \`${variable}\`, which is in neither the environment nor \`.env\`: only the person can add it`,
      })),
    ];
  }

  /** One finding for all the files of a part that are not as the command would write them. */
  private static harnessFinding(requirement: string, files: HarnessFileParams[]): EquipmentFinding | undefined {
    if (!files.length) return undefined;

    const said = Object.entries({
      "not in the project": files.filter(({ held }) => held === undefined),
      "not as the installed command writes it": files.filter(({ held, expected }) => held !== undefined && expected !== undefined),
      "not of this package": files.filter(({ expected }) => expected === undefined),
    }).filter(([, named]) => named.length).map(([state, named]) => `${state}: ${named.map(({ file }) => file).join(", ")}`);

    return {
      kind: files.some(({ held }) => held === undefined) ? MaintenanceKind.Missing : MaintenanceKind.Drift,
      requirement, detail: said.join("; "), repair: { kind: RepairKind.HarnessFile, files: files.map(({ file, expected }) => ({ file, expected })) },
    };
  }

  /** The kept checks of the modules: setup removes what the package generated, and names what somebody edited. */
  private static moduleLeftovers(keptChecks: EquipmentReadingParams["keptChecks"]): EquipmentFinding[] {
    const left = (files: string[], said: string, repair?: EquipmentFinding["repair"]): EquipmentFinding[] => files.length
      ? [{ kind: MaintenanceKind.Drift, requirement: "module packages", detail: `${files.join(", ")} ${said}`, ...(repair ? { repair } : {}) }] : [];

    const generated = keptChecks.filter((check) => check.generated).map(({ file }) => file);

    return [
      ...left(generated, "held the kept check of a module, which the closing commits replace", { kind: RepairKind.KeptChecks, files: generated }),
      ...left(keptChecks.filter((check) => !check.generated).map(({ file }) => file), "held the kept check of a module and was edited by hand: delete it, or keep what you wrote without its task `check`"),
    ];
  }

  private static keyDetail(variable: string, held: boolean, retiredHeld: boolean): string | undefined {
    if (variable === RETIRED_KEY)
      return `factory.config.ts names \`${RETIRED_KEY}\` as \`review.keyVariable\`, the key of the old provider: remove that line, and the decision model reads \`${DEFAULTS.keyVariable}\``;

    if (held) return undefined;

    if (retiredHeld)
      return `the decision model moved, and its key is no longer \`${RETIRED_KEY}\` but \`${variable}\`: follow «The decision model on OpenCode» in ${GUIDE}`;

    return `\`${variable}\` is in neither the environment nor \`.env\`: the person writes it in the \`.env\` of the original checkout, or in the environment variables of a cloud environment`;
  }

  private static missingPackages(required: Record<string, string>, declared: Record<string, string>): string[] {
    return Object.entries(required).flatMap(([name, version]) =>
      declared[name]?.replace(/^[\^~=]/, "") === version ? [] : [name + "@" + version],
    );
  }

  private static atLeast(version: string, least: string): boolean {
    const [current, minimum] = [version, least].map((value) =>
      value.replace(/^v/, "").split(".").map(Number),
    );

    for (let i = 0; i < 3; i++) {
      if ((current[i] ?? 0) !== (minimum[i] ?? 0)) return (current[i] ?? 0) > (minimum[i] ?? 0);
    }

    return true;
  }
}
