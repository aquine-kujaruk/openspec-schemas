import { z } from "zod";
import { DeclaredCheckpointSchema, type DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { Installed } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { MaintenanceOptions } from "../../application/repository-interfaces/equipment.repository-interface.ts";
import type { EquipmentEntity } from "../../domain/entities/equipment.entity.ts";
import { RuleConformanceSchema, type RuleConformanceParams } from "../../domain/schemas/rule-conformance.schema.ts";

const VersionRecords = z.record(z.string(), z.string());
const NameAndVersion = z.object({ name: z.string(), version: z.string() });

export const EquipmentManifestSchema = z.object({
  dependencies: VersionRecords.optional(),
  devDependencies: VersionRecords.optional(),
  scripts: VersionRecords.optional(),
});

export const InstalledRecordSchema: z.ZodType<Installed> = z.object({
  package: z.string(), version: z.string(), command: z.string(),
  agents: z.array(z.string()), schemas: z.array(z.string()), phases: z.array(z.string()),
  guards: z.array(z.string()), instructions: VersionRecords,
  builders: VersionRecords.default({}), workflows: VersionRecords.default({}), claudeCode: z.string().optional(),
  packageManager: NameAndVersion,
  project: z.object({
    testRunner: z.string(), typeChecker: NameAndVersion,
    types: VersionRecords.optional(),
    e2e: z.object({ packages: VersionRecords, node: z.string() }).optional(),
  }),
});

export const VersionLockSchema = z.object({
  apm_version: z.string().optional(),
  importers: z.record(z.string(), z.object({
    devDependencies: z.record(z.string(), z.object({ version: z.string().optional() })).optional(),
  })).optional(),
  packages: z.record(z.string(), z.object({ version: z.string().optional() })).optional(),
});

export const TargetsRecordSchema = z.object({ targets: z.array(z.string()).optional() });
export const CompilationRecordSchema = z.object({ compilation: z.record(z.string(), z.unknown()).optional() });

/** What the package manager's lock says it deployed, by dependency. */
export const DeploymentLockRecordSchema = z.object({
  dependencies: z.array(z.object({ deployed_files: z.array(z.string()).optional() })).optional(),
});

/** A guards file, whose hooks are lists by event. */
export const GuardsFileRecordSchema = z.strictObject({ hooks: z.record(z.string(), z.array(z.unknown())).optional() });

export const SchemaConfigurationRecordSchema = z.object({ schema: z.string().optional() });
export const DeclaredCheckpointRecordSchema = DeclaredCheckpointSchema;
export const PackageVersionRecordSchema = z.object({ version: z.string() });

export type RuleConformanceRecordResponse = RuleConformanceParams;

import type {
  EquipmentNotesParams,
  EquipmentReadingParams,
  EquipmentRepairParams,
  HarnessFileParams,
  RetiredAgentReadingParams,
} from "../../domain/schemas/equipment-reading.schema.ts";

import type { EquipmentHoldings, EquipmentProcedureParams, InstructionTextParams } from "../../domain/schemas/procedure-reading.schema.ts";

import type { WorktreeAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/worktree.adapter-interface.ts";
import type { BuiltProjectParams } from "../../domain/schemas/builder-type.schema.ts";

export { BuilderTypeValueObject } from "../../domain/value-objects/builder-type.value-object.ts";
export { declaredCheckpointsOf } from "../../../shared/domain/schemas/configuration.schema.ts";
export { DEFAULTS, RETIRED_KEY } from "../../../shared/domain/schemas/review.schema.ts";
export { RepairKind } from "../../domain/schemas/equipment-reading.schema.ts";
export { SECTION } from "../../domain/services/equipment-installation.service.ts";
export type RetiredAgentReadingResponse = RetiredAgentReadingParams;
export type EquipmentInstallationResponse = { installed: Installed; assets: string };

/** The checkpoints the configuration declares, as its author wrote them, and the variables they need that the environment lacks. */
export type DeclaredCheckpointsResponse = { declared: DeclaredCheckpointParams[]; unset: { checkpoint: string; variable: string }[] };

export type OwnRuleResponse = Pick<InstructionTextParams, "file" | "body">;
export type HarnessFileResponse = HarnessFileParams;
type CheckpointFaultsResponse = NonNullable<EquipmentReadingParams["checkpoints"]>["faults"];

export type EquipmentAuthority = {
  /** What the project builds, with the model it names for each builder. */
  readBuilt(root: string): Promise<BuiltProjectParams>;
  worktrees(root: string): Pick<WorktreeAdapterInterface, "left" | "putAway" | "remove">;
  readProcedures(root: string): Map<string, EquipmentProcedureParams>;
  listLegacyProducts(root: string): Promise<string[]>;
  listProductRoots(root: string): Promise<string[]>;
  /** The folder of each product whose platform is `web`. */
  listWebRoots(root: string): Promise<string[]>;
  /** The kept checks an earlier release wrote in the modules. */
  listKeptChecks(root: string): Promise<{ file: string; generated: boolean }[]>;
  hasGithubArtifacts(root: string): Promise<boolean>;
  /** The variables the products read the key of the decision model from, or the default one when none is declared. */
  listDecisionVariables(root: string): Promise<string[]>;
  /** The checkpoints of the project and of each product, these with the folder of theirs. */
  listCheckpoints?(root: string): Promise<unknown[]>;
  /** What is wrong with declared checkpoints, said by whoever knows the ones of the package; absent where nobody asks. */
  checkpointFaults?(declared: DeclaredCheckpointsResponse["declared"]): Promise<CheckpointFaultsResponse>;
  /** The folder of the original checkout that stands for `root`, when `root` is in a linked worktree. */
  originalCheckout(root: string): string | undefined;
  /** Copies a file with its mode, and fails when `into` exists. */
  copyFile(from: string, into: string): void;
  environment(): Record<string, string | undefined>;
  nodeVersion: string;
  loadEnv(root: string, env: Record<string, string | undefined>): Record<string, string | undefined>;
  run(command: string, args: string[], cwd: string): { status: number; stdout: string; stderr: string };
  withoutSection(own: string): string | undefined;
  withIgnoreSection(own: string | undefined, entries: string[]): string;
  pinnedVersion(command: string, manifest: { devDependencies?: Record<string, string> }, lock: object): string | undefined;
  readRules(root: string): Promise<unknown[]>;
};

export interface EquipmentAdapterInterface {
  readInstalled(root: string): EquipmentInstallationResponse | undefined;
  inspectEquipment(root: string, equipment: EquipmentEntity, node?: string): Promise<EquipmentReadingParams>;
  repairEquipment(root: string, equipment: EquipmentEntity, repair: EquipmentRepairParams): void;
  readNotes(root: string, equipment: EquipmentEntity, env?: MaintenanceOptions["env"]): Promise<EquipmentNotesParams>;
  listProcedures(root: string): Map<string, EquipmentProcedureParams>;
  readCheckpoints(root: string, env?: MaintenanceOptions["env"]): Promise<DeclaredCheckpointsResponse>;
  /** Undefined where nobody knows the checkpoints of the package. */
  readCheckpointFaults(declared: DeclaredCheckpointsResponse["declared"]): Promise<CheckpointFaultsResponse | undefined>;
  /** The rules of the harness the project wrote itself. */
  listOwnRules(root: string): OwnRuleResponse[];
  readHoldings(root: string): Promise<EquipmentHoldings>;
  readRuleConformance(root: string): Promise<RuleConformanceRecordResponse[]>;
}

export const RuleComparisonResponseSchema = z.array(RuleConformanceSchema);
