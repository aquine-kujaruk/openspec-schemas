import { z } from "zod";

/** A checkout made for a phase, as the checkout of its change records it. */
export const OpenedCheckoutResponseSchema = z.object({
  change: z.string(),
  // 0 is the signatures the phases read of each other.
  phase: z.number(),
  title: z.string(),
  product: z.string().optional(),
  workstream: z.string().optional(),
  agentType: z.string(),
  checkout: z.string(),
  branch: z.string(),
  repair: z.boolean(),
  session: z.string().optional(),
  model: z.string().optional(),
});

export type OpenedCheckoutResponse = z.infer<typeof OpenedCheckoutResponseSchema>;

/** The worktrees of the repository a checkout belongs to, whose branch takes the work of the others. */
export interface WorktreeAdapterInterface {
  /** The home folder of whoever runs the command, and the name of the folder of the original checkout. */
  place(): { home: string; repository: string };
  /** As `git worktree list` gives them, the original checkout first; one with no branch is left out. */
  worktrees(): { path: string; branch: string }[];
  /** What was opened and still has its worktree, for one change or for every one of the repository. */
  opened(change?: string): OpenedCheckoutResponse[];
  keep(checkout: OpenedCheckoutResponse): void;
  /** Makes a worktree over a branch, or takes up the branch that kept its work. */
  add(path: string, branch: string): { status: number; output: string };
  /** What a checkout has uncommitted; this one when it names none. */
  uncommitted(path?: string): string[];
  /** Commits what a worktree holds, with no trailer, and says whether its branch holds work no other branch has. */
  putAway(path: string, branch: string, message: string): boolean;
  /** A merge commit over the commits of the branch, undone when both sides changed a file. */
  merge(branch: string, message: string): { commit: string } | { conflict: string[] };
  /** Takes a worktree away with its record and what the factory remembered of it. */
  remove(path: string, branch: string, keepBranch: boolean): void;
  /** The phases the history of a checkout holds a closing commit of; this one when it names none. */
  closings(change: string, checkout?: string): number[];
  /** The checkouts of phases nobody builds any more, and why. `holds` says whether a checkout holds a change open. */
  left(holds: (checkout: string, change: string) => boolean): { checkout: string; branch: string; reason: string }[];
}
