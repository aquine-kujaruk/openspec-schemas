import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { WorktreeAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/worktree.adapter-interface.ts";
import { z } from "zod";
import type { CertificationResponse } from "./stage-start.adapter-interface.ts";

export { headingsOf } from "../../../shared/domain/schemas/plan-document.schema.ts";

export type RouteResponse = RouteParams;

/** What `stage certify <change> 0 --json` answers of the commit it wrote. */
export const SeamsClosingResponseSchema = z.object({
  phases: z.array(z.object({ number: z.number(), commit: z.string().optional() })),
  refused: z.array(z.string()),
});

/** Where the phases of a change are built, beside the checkout of the change. */
export interface StageCheckoutAdapterInterface {
  readonly worktrees: WorktreeAdapterInterface;
  declaresProducts(): Promise<boolean>;
  /** The route of a change, each phase with its product and the mark of its issue. */
  routeOf(change: string): Promise<RouteResponse | undefined>;
  /** What the history of a checkout certifies of each phase, as the command answers it without running a check. */
  certification(change: string, checkout?: string): Promise<CertificationResponse>;
  /** What validation says of the plan; none when it is ready. */
  findings(change: string): Promise<string[]>;
  /** The builders the project holds, by their type. */
  builders(): string[];
  /** Each workstream of the project, alone and after its product. */
  kinds(): Promise<string[]>;
  /** Installs, brings what git does not carry and starts the phase in a checkout just made. */
  prepare(path: string, change: string, phase: number, repair: boolean): { status: number; output: string };
  planOf(path: string, change: string): string;
  /** What was raised in a checkout and the change does not hold. */
  raisedIn(path: string, change: string): RaisedResponse[];
  /** Raises it on the change and leaves none in the checkout. */
  takeFeedback(path: string, change: string): Promise<void>;
  raise(change: string, phase: number, says: string): Promise<void>;
  /** Asks the closing command, in that checkout, for the commit of the seams. */
  closeSeams(path: string, change: string): { commit: string } | { refused: string[] };
  /** Takes the text of a phase to the plan of the change, where git does not carry it. */
  bringPhase(path: string, change: string, phase: number): void;
  /** Takes the mark that says it is being built off the issue of a phase. */
  release(change: string, phase: number): void;
}
