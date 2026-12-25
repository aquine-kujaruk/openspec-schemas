import { z } from "zod";

// The text may come from an issue anyone with access wrote, so a path names only a file a change holds.
const FILE = /^(?:plan\.md|\.openspec\.yaml|feedback\.json|specs\/(?:(?!\.\.?\/)[^/\\\s]+\/)*[^/\\\s]+\.md)$/;

const ChangeFileSchema = z.object({ path: z.string().regex(FILE), text: z.string() });
// `phase` numbers the phase an issue holds and `spec` is the path of its delta spec; the plan's own issue has neither.
const IssueTextSchema = z.object({ phase: z.number().int().positive().nullable(), spec: z.string().nullable(), title: z.string(), body: z.string() });
const PublishedIssueSchema = IssueTextSchema.extend({ number: z.number().int(), id: z.number().int(), open: z.boolean(), labels: z.array(z.string()) });

export const ChangeIssuesSchema = z.object({
  change: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  issues: z.array(IssueTextSchema),
  files: z.array(ChangeFileSchema),
});

export type ChangeFileParams = z.infer<typeof ChangeFileSchema>;
export type IssueTextParams = z.infer<typeof IssueTextSchema>;
export type PublishedIssueParams = z.infer<typeof PublishedIssueSchema>;
export type ChangeIssuesParams = z.infer<typeof ChangeIssuesSchema>;
