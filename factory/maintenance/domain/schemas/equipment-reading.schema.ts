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
  HarnessFile: "harness-file",
  Checkout: "checkout",
} as const;

const RepairKindSchema = z.enum(RepairKind);

/** A file of the harness setup owns, `expected` as the installed command would write it and `held` as the project holds it. */
const HarnessFileSchema = z.object({
  part: z.enum(["the builders", "the saved workflows"]),
  // Its path in the project identifies it.
  file: z.string(),
  /** Absent when the package does not ship it. */
  expected: z.string().optional(),
  /** Absent when the project lacks it. */
  held: z.string().optional(),
});

export type HarnessFileParams = z.infer<typeof HarnessFileSchema>;

/** The checkout of a phase nobody builds any more, and why. */
const LeftCheckoutSchema = z.object({ checkout: z.string(), branch: z.string(), reason: z.string() });
export type LeftCheckoutParams = z.infer<typeof LeftCheckoutSchema>;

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
  // Each is written as expected, and removed when the package does not ship it.
  z.object({ kind: RepairKindSchema.extract(["HarnessFile"]), files: z.array(HarnessFileSchema.pick({ file: true, expected: true })) }),
  z.object({ kind: RepairKindSchema.extract(["Checkout"]), checkout: z.string(), branch: z.string() }),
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

/** What the checkpoints the project declares lack: what is wrong with each, and the variables they need that the environment lacks. */
const DeclaredCheckpointsReadingSchema = z.object({
  faults: z.array(z.object({ checkpoint: z.string(), fault: z.string(), repair: z.string() })),
  unset: z.array(z.object({ checkpoint: z.string(), variable: z.string() })),
});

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
  /** Every builder and saved workflow the package ships, and every other file there that bears its name. */
  harnessFiles: z.array(HarnessFileSchema),
  /** The version of the Claude Code on the path; absent when there is none. */
  claudeCode: z.string().optional(),
  leftCheckouts: z.array(LeftCheckoutSchema),
  /** Absent when the project declares none. */
  checkpoints: DeclaredCheckpointsReadingSchema.optional(),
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
