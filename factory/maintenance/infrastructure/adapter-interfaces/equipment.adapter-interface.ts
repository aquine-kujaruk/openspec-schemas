import { z } from "zod";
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
  packageManager: NameAndVersion,
  project: z.object({
    testRunner: z.string(), typeChecker: NameAndVersion,
    types: VersionRecords.optional(),
    e2e: z.object({ packages: VersionRecords, node: z.string() }).optional(),
    workspace: z.object({ packages: VersionRecords, node: z.string() }).optional(),
  }),
});

export const VersionLockSchema = z.object({
  apm_version: z.string().optional(),
  importers: z.record(z.string(), z.object({
    devDependencies: z.record(z.string(), z.object({ version: z.string().optional() })).optional(),
  })).optional(),
  packages: z.record(z.string(), z.object({ version: z.string().optional() })).optional(),
});

export const SchemaConfigurationRecordSchema = z.object({ schema: z.string().optional() });
export const PackageVersionRecordSchema = z.object({ version: z.string() });

export type RuleConformanceRecordResponse = RuleConformanceParams;

import type {
  EquipmentNotesParams,
  EquipmentReadingParams,
  EquipmentRepairParams,
} from "../../domain/schemas/equipment-reading.schema.ts";

import type { EquipmentHoldings, EquipmentProcedureParams } from "../../domain/schemas/procedure-reading.schema.ts";

export { DEFAULTS, RETIRED_KEY } from "../../../shared/domain/schemas/review.schema.ts";
export { RepairKind } from "../../domain/schemas/equipment-reading.schema.ts";
export { SECTION } from "../../domain/services/equipment-installation.service.ts";
export type EquipmentInstallationResponse = { installed: Installed; assets: string };

export type EquipmentAuthority = {
  readProcedures(root: string): Map<string, EquipmentProcedureParams>;
  listLegacyProducts(root: string): Promise<string[]>;
  listProductRoots(root: string): Promise<string[]>;
  hasWebProduct(root: string): Promise<boolean>;
  hasModulePackages(root: string): Promise<boolean>;
  hasGithubArtifacts(root: string): Promise<boolean>;
  /** The variables the products read the key of the decision model from, or the default one when none is declared. */
  listDecisionVariables(root: string): Promise<string[]>;
  /** The folder of the original checkout that stands for `root`, when `root` is in a linked worktree. */
  originalCheckout(root: string): string | undefined;
  /** Copies a file with its mode, and fails when `into` exists. */
  copyFile(from: string, into: string): void;
  environment(): Record<string, string | undefined>;
  nodeVersion: string;
  loadEnv(root: string, env: Record<string, string | undefined>): Record<string, string | undefined>;
  run(command: string, args: string[], cwd: string): { status: number; stdout: string; stderr: string };
  withSection(own: string | undefined, instructions: string[]): string;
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
  readHoldings(root: string): Promise<EquipmentHoldings>;
  readRuleConformance(root: string): Promise<RuleConformanceRecordResponse[]>;
}

export const RuleComparisonResponseSchema = z.array(RuleConformanceSchema);
