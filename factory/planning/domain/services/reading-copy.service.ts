import { posix } from "node:path";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { PieceLinkParams } from "../schemas/plan-pieces.schema.ts";

const NO_TEXT = /\.(?:png|jpe?g|gif|webp|mp3|wav|ogg|m4a|mp4|webm|mov)$/i;
// The plan of a change, open or archived in the folder; the archive itself is no change.
const PLAN = /^openspec\/changes\/(?!archive\/plan\.md$)(?:archive\/)?[^/]+\/plan\.md$/;

export class ReadingCopyService {
  artifactPath(source: string): string {
    const path = source.replaceAll("\\", "/").replace(/^(?:\.\/)+/, "");

    if (!path.startsWith("openspec/") || path.split("/").includes(".."))
      throw new PlanningException(`${source} is not an artifact of openspec/: only what the specification tool keeps gets a reading copy`);

    return path;
  }

  shownAsIs(path: string): boolean {
    return NO_TEXT.test(path);
  }

  language({ person, project }: { person?: string; project?: string }): string | undefined {
    const language = person?.trim() || project?.trim();

    return !language || /^en(?:[-_]|$)/i.test(language) ? undefined : language;
  }

  isPlan(path: string): boolean {
    return PLAN.test(path);
  }

  /** The copy of a phase sits beside the plan's, which keeps the place of the plan. */
  phaseCopy(plan: string, phase: number): string {
    return plan.replace(/\.md$/, `.phase-${phase}.md`);
  }

  /** A link from the plan's copy to the copy of another piece: both sit under the change, so its path starts there. */
  linkTo(plan: string, piece: string, title?: string): PieceLinkParams {
    const path = piece.slice(plan.lastIndexOf("/") + 1);

    return { title: title ?? path.replace(/^specs\/|\/spec\.md$/g, ""), path };
  }

  /** The path in the project of what the plan names by its path from there. */
  besidePlan(plan: string, path: string): string {
    return posix.join(posix.dirname(plan), path);
  }

  fresh(written: boolean, saved: { fingerprint?: string } | null, fingerprint: string): boolean {
    return saved !== null && (written || saved.fingerprint === fingerprint);
  }

  /** Told written, every copy has to be in place: each one that is not is named. */
  requireInPlace(missing: { source: string; copy: string }[]): void {
    if (missing.length)
      throw new PlanningException(missing.map(({ source, copy }) => `the copy of ${source} was not written at ${copy}`).join("\n"));
  }
}
