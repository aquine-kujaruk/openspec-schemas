import { z } from "zod";
import type { MaintenanceItemParams } from "./maintenance-item.schema.ts";

export const RepairKind = {
  Pin: "pin",
  Link: "link",
  Default: "default",
  Roots: "roots",
  Ignore: "ignore",
  Environment: "environment",
  Target: "target",
  Section: "section",
  EmptyGuards: "empty-guards",
  KeptChecks: "kept-checks",
  History: "history",
} as const;

const RepairKindSchema = z.enum(RepairKind);

const EquipmentRepairSchema = z.discriminatedUnion("kind", [
  z.object({ kind: RepairKindSchema.extract(["Pin"]), hadPin: z.boolean() }),
  z.object({ kind: RepairKindSchema.extract(["Link"]), schema: z.string() }),
  z.object({ kind: RepairKindSchema.extract(["Default"]) }),
  z.object({ kind: RepairKindSchema.extract(["Roots"]), paths: z.array(z.string()) }),
  z.object({ kind: RepairKindSchema.extract(["Ignore"]), file: z.string(), before: z.string().optional(), entries: z.array(z.string()) }),
  z.object({ kind: RepairKindSchema.extract(["Environment"]), from: z.string() }),
  z.object({ kind: RepairKindSchema.extract(["Target"]), file: z.string(), agent: z.string() }),
  z.object({ kind: RepairKindSchema.extract(["Section"]), file: z.string(), before: z.string() }),
  z.object({ kind: RepairKindSchema.extract(["EmptyGuards"]), file: z.string() }),
  z.object({ kind: RepairKindSchema.extract(["KeptChecks"]), files: z.array(z.string()) }),
  z.object({ kind: RepairKindSchema.extract(["History"]) }),
]);

export type EquipmentRepairParams = z.infer<typeof EquipmentRepairSchema>;

export type EquipmentFinding = MaintenanceItemParams & { repair?: EquipmentRepairParams };

const AgentReadingSchema = z.object({
  name: z.string(),
  skills: z.string().optional(),
  missingSkills: z.array(z.string()).optional(),
  rules: z.string().optional(),
  missingRules: z.array(z.string()).optional(),
  unwiredGuards: z.array(z.string()).optional(),
  hooks: z.string().optional(),
});

/** What a project still holds of an agent the package installed for in an earlier release. */
const RetiredAgentReadingSchema = z.object({
  name: z.string(),
  // The manifest of the package manager whose targets still name it.
  targetIn: z.string().optional(),
  // The instruction file that holds the marked section, with all its text.
  section: z.object({ file: z.string(), text: z.string() }).optional(),
  // What the lock of the package manager lists for it and the project holds.
  deployedSkills: z.array(z.string()),
  wiredGuards: z.array(z.string()),
  // Its guards file, when it holds no guard.
  emptyGuards: z.string().optional(),
});

export type RetiredAgentReadingParams = z.infer<typeof RetiredAgentReadingSchema>;

const ForeignExecutorReadingSchema = z.object({ file: z.string(), executor: z.string() });

const EquipmentReadingSchema = z.object({
  pinned: z.string().optional(),
  links: z.array(z.object({ schema: z.string(), path: z.string(), holds: z.boolean(), ownFolder: z.boolean() })),
  hasDefault: z.boolean(),
  missingRoots: z.array(z.string()),
  declared: z.record(z.string(), z.string()),
  web: z.boolean(),
  // The kept check an earlier release wrote in each module; `generated` while nobody edited it.
  keptChecks: z.array(z.object({ file: z.string(), generated: z.boolean() })),
  // The clone lacks commits of its history.
  shallow: z.boolean(),
  node: z.string(),
  agents: z.array(AgentReadingSchema),
  retired: z.array(RetiredAgentReadingSchema),
  // The end-to-end configurations whose steps run on another agent.
  foreignExecutors: z.array(ForeignExecutorReadingSchema),
  scratch: z.object({ file: z.string(), expected: z.array(z.string()), text: z.string().optional() }),
  // `original` is the `.env` of the original checkout, when this one is a worktree of it.
  environmentFile: z.object({ held: z.boolean(), original: z.string().optional() }),
});

export type EquipmentReadingParams = z.infer<typeof EquipmentReadingSchema>;

const EquipmentNotesSchema = z.object({
  legacyProducts: z.array(z.string()),
  missingKeys: z.array(z.object({ name: z.string(), slug: z.string(), file: z.string() })),
  decisionKeys: z.array(z.object({ variable: z.string(), held: z.boolean(), retiredHeld: z.boolean() })),
  packageManagerVersion: z.string().optional(),
  pendingApprovals: z.boolean(),
  typeCheckerVersion: z.string().optional(),
});

export type EquipmentNotesParams = z.infer<typeof EquipmentNotesSchema>;
