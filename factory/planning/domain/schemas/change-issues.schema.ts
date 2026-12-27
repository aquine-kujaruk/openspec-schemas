import { z } from "zod";

// The text may come from an issue anyone with access wrote, so a path names only a file a change holds.
const FILE = /^(?:plan\.md|\.openspec\.yaml|feedback\.json|specs\/(?:(?!\.\.?\/)[^/\\\s]+\/)*[^/\\\s]+\.md)$/;

const ChangeFileSchema = z.object({ path: z.string().regex(FILE), text: z.string() });
// `phase` numbers the phase an issue holds and `spec` is the path of its delta spec; the plan's own issue has neither.
const IssueTextSchema = z.object({ phase: z.number().int().positive().nullable(), spec: z.string().nullable(), title: z.string(), body: z.string() });
const PublishedIssueSchema = IssueTextSchema.extend({ number: z.number().int(), id: z.number().int(), open: z.boolean(), labels: z.array(z.string()) });

// Where links lead: the files of the default branch, the issues, the number of the plan each linked change has, and the standing specs
// the default branch has in GitHub, by their path under openspec/specs/.
const AddressesSchema = z.object({
  files: z.string(),
  issues: z.string(),
  plans: z.record(z.string(), z.number().int()),
  standing: z.array(z.string()),
});

// A file of a change that no issue holds: its address, whether a commit holds it as it is and whether GitHub has that commit.
const OtherFileSchema = z.object({ path: z.string(), url: z.string(), committed: z.boolean(), pushed: z.boolean() });
// What an issue says besides its files: `origin` is the name the change was archived under.
const SurroundingsSchema = z.object({ addresses: AddressesSchema, others: z.array(OtherFileSchema).default([]), origin: z.string().optional() });

// A piece of a file of a change, with the number of the issue that holds it once there is one.
const LinkedPieceSchema = z.object({ path: z.string(), text: z.string(), number: z.number().int().optional() });

export const ChangeLinksSchema = z.object({
  change: z.string(),
  pieces: z.array(LinkedPieceSchema),
  others: z.array(OtherFileSchema),
  addresses: AddressesSchema,
});

export const ChangeIssuesSchema = z.object({
  change: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  issues: z.array(IssueTextSchema),
  files: z.array(ChangeFileSchema),
  surroundings: SurroundingsSchema.optional(),
});

export type ChangeFileParams = z.infer<typeof ChangeFileSchema>;
export type IssueTextParams = z.infer<typeof IssueTextSchema>;
export type PublishedIssueParams = z.infer<typeof PublishedIssueSchema>;
export type ChangeIssuesParams = z.infer<typeof ChangeIssuesSchema>;
export type AddressesParams = z.infer<typeof AddressesSchema>;
export type OtherFileParams = z.infer<typeof OtherFileSchema>;
export type SurroundingsParams = z.input<typeof SurroundingsSchema>;
export type LinkedPieceParams = z.infer<typeof LinkedPieceSchema>;
export type ChangeLinksParams = z.infer<typeof ChangeLinksSchema>;
