import { z } from "zod";
import { RouteSchema } from "../../../shared/domain/schemas/route.schema.ts";

const PassedCheckResponseSchema = z.object({
  check: z.string(),
  count: z.number(),
  tests: z.array(z.object({ file: z.string(), group: z.string(), title: z.string() })).optional(),
});

/** A run that passed in this checkout, over the tree it ran on. */
export const RememberedResponseSchema = z.object({ tree: z.string(), rules: z.string(), node: z.string(), passed: z.array(PassedCheckResponseSchema) });
export type RememberedResponse = z.infer<typeof RememberedResponseSchema>;

const RouteResponseSchema = RouteSchema;
export type RouteResponse = z.infer<typeof RouteResponseSchema>;
export type CloseMarkResponse = "written" | "unreachable" | "none";

type Proved = {
  closes?: { change: string; phase: number; title: string };
  /** The checkpoint of a change it attests, with the id of each reading; `attests` is empty then. */
  checkpoint?: { change: string; name: string; reads: Record<string, string> };
  attests: { subject: { product?: string; module?: string; name: string }; passed: RememberedResponse["passed"] }[];
  rules: string;
  node: string;
};

/** A closing commit of the history: it attests nothing when its message names another tree than its own. */
export type ClosingResponse = Proved & { id: string };

export interface ClosingCommitAdapterInterface {
  /** The tree of every file git does not ignore; undefined where there is no repository. */
  checkoutTree(): string | undefined;
  /** The tree of the last commit; undefined before the first one. */
  headTree(): string | undefined;
  /** The commits of the history that name a trailer of the factory, newest first. */
  attesting(): ClosingResponse[];
  /** The paths that differ between two commits or trees; undefined when one of them is gone. */
  changed(from: string, until: string): string[] | undefined;
  /** Whether a file is the same in both, without the lines that name `leaveOut`. */
  same(from: string, until: string, path: string, leaveOut: string): boolean;
  uncommitted(): string[];
  /** What the commit guard says of those files. */
  refusedOf(files: string[]): Promise<string[]>;
  /** Stages those files and commits; with none, the commit holds no file, whatever the person staged. */
  commit(closing: Proved & { tree: string }, files: string[]): { id: string; tree: string };
  /** What this checkout remembers of each subject. */
  remembered(): Record<string, RememberedResponse>;
  remember(subject: string, kept: RememberedResponse): void;
  /** The release of the rules and the major version of Node. */
  ran(): { rules: string; node: string };
  /** The route of a change, each phase with the product it builds. */
  routeOf(change: string): Promise<RouteResponse | undefined>;
  markClosed(change: string, phase: number): Promise<CloseMarkResponse>;
}
