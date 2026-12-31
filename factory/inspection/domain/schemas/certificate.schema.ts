import { z } from "zod";
import { RouteSchema } from "../../../shared/domain/schemas/route.schema.ts";

/** What a commit attests: a workstream in one module, or what is proved over a whole product, with no module. */
export const CertificateSubjectSchema = z.object({
  product: z.string().optional(),
  module: z.string().optional(),
  // Its name identifies a subject inside its product and its module.
  name: z.string().regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/),
});

export type CertificateSubjectParams = z.infer<typeof CertificateSubjectSchema>;

/** The kinds of test a workstream proves itself with. */
export const TestKindSchema = z.enum(["acceptance", "integration", "unit", "e2e"]);

/** The parts of what decides a result: nothing of their paths is digested. */
const CertificatePartSchema = z.enum(["files", "reached", "rules", "packages", "settings"]);
export type CertificatePartParams = z.infer<typeof CertificatePartSchema>;

const PassedTestSchema = z.object({ file: z.string(), group: z.string(), title: z.string() });
export type PassedTestParams = z.infer<typeof PassedTestSchema>;

/** A check and how many things it proved: the rules it ran, or the tests that passed. */
const PassedCheckSchema = z.object({ check: z.string(), count: z.number(), tests: z.array(PassedTestSchema).optional() });
export type PassedCheckParams = z.infer<typeof PassedCheckSchema>;

const AttestedSchema = z.object({
  /** Absent while only this checkout remembers the run. */
  commit: z.string().optional(),
  passed: z.array(PassedCheckSchema),
  /** The parts git answers as changed between what was proved and the checkout. */
  moved: z.array(CertificatePartSchema),
});

export type AttestedParams = z.infer<typeof AttestedSchema>;

export const ClosingCommitSchema = z.object({
  /** Absent in a commit that only attests. */
  closes: z.object({ change: z.string(), phase: z.number(), title: z.string() }).optional(),
  /** The checkpoint of a change it attests, with the id of each reading; `attests` is empty then. */
  checkpoint: z.object({ change: z.string(), name: z.string(), reads: z.record(z.string(), z.string()) }).optional(),
  attests: z.array(z.object({ subject: CertificateSubjectSchema, passed: z.array(PassedCheckSchema) })),
  rules: z.string(),
  node: z.string(),
  tree: z.string(),
});

export type ClosingCommitParams = z.infer<typeof ClosingCommitSchema>;

const ZoneSchema = z.object({
  subject: CertificateSubjectSchema,
  workstream: z.string().optional(),
  /** Its rules are run. */
  rules: z.boolean(),
  kinds: z.array(TestKindSchema),
  /** The checks of the whole product are run. */
  wholeChecks: z.boolean(),
});

export type ZoneParams = z.infer<typeof ZoneSchema>;

/** What running the checks of a zone came to: it passed when nothing was found. */
const ZoneRunSchema = z.object({
  passed: z.array(PassedCheckSchema),
  failed: z.array(PassedTestSchema),
  findings: z.array(z.string()),
});

export type ZoneRunParams = z.infer<typeof ZoneRunSchema>;

const ZoneReadingSchema = ZoneRunSchema.extend({
  subject: CertificateSubjectSchema,
  kinds: ZoneSchema.shape.kinds,
  wholeChecks: ZoneSchema.shape.wholeChecks,
  state: z.enum(["current", "stale", "missing", "failed"]),
  commit: z.string().optional(),
  moved: z.array(CertificatePartSchema),
  /** The phase of the change that builds it; absent when none does. */
  phase: z.number().optional(),
  /** Its checks ran now; false when its result was kept. */
  ran: z.boolean(),
});

export type ZoneReadingParams = z.infer<typeof ZoneReadingSchema>;

export const ZoneCertificateSchema = z.object({
  // The subject of its zone identifies the certificate.
  zone: ZoneSchema,
  /** What the newest commit that attests it says. */
  attested: AttestedSchema.optional(),
  /** What the last run that passed in this checkout says. */
  remembered: AttestedSchema.optional(),
  /** What running it now came to. */
  run: ZoneRunSchema.optional(),
  /** It ran in this certification and was read again since. */
  ran: z.boolean().optional(),
});

export type ZoneCertificateParams = z.infer<typeof ZoneCertificateSchema>;

/** What became of the label `closed` on the issue of a phase; none in a project that keeps its changes in the folder. */
const CloseMarkSchema = z.enum(["written", "unreachable", "none"]);
export type CloseMarkParams = z.infer<typeof CloseMarkSchema>;

export const StageCertificationSchema = z.object({
  change: z.string(),
  phases: z.array(z.object({
    number: z.number(),
    title: z.string(),
    closed: z.boolean(),
    certified: z.boolean(),
    commit: z.string().optional(),
    zones: z.array(ZoneReadingSchema),
    /** What the phases it waits for lack. */
    demands: z.array(ZoneReadingSchema),
  })),
  unowned: z.array(ZoneReadingSchema),
  /** What was asked, one phase or the whole change, is certified. */
  certified: z.boolean(),
  /** Why the closing commit was not written though every check passed. */
  refused: z.array(z.string()),
  marks: z.array(z.object({ phase: z.number(), mark: CloseMarkSchema })),
  mayStart: RouteSchema.shape.mayStart,
});

export type StageCertificationParams = z.infer<typeof StageCertificationSchema>;

const LineCertificationSchema = z.object({
  /** Each part as it stands. */
  zones: z.array(ZoneReadingSchema),
  /** What a commit attests and does not pass. */
  unheld: z.array(CertificateSubjectSchema),
  certified: z.boolean(),
  /** The commit that attests what ran. */
  commit: z.string().optional(),
  refused: z.array(z.string()),
});

export type LineCertificationParams = z.infer<typeof LineCertificationSchema>;

/** A change as its certification sees it: its route, the zones of the products it builds and the closing commit of each phase the history holds. */
export const CertifiedChangeSchema = z.object({
  route: RouteSchema,
  zones: z.array(ZoneSchema),
  closings: z.record(z.string(), z.string()),
});

export type CertifiedChangeParams = z.infer<typeof CertifiedChangeSchema>;
