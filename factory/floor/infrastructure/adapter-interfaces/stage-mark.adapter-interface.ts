import { z } from "zod";

export interface StageMarkAdapterInterface {
  /** The labels of the issue of each phase, by its number, read in one call; "unreachable" with no answer; undefined when the changes live in the folder. */
  labelsOf(change: string): Record<number, string[]> | "unreachable" | undefined;
  /** Writes the labels of the issue of one phase; false when GitHub did not answer. */
  setLabels(change: string, phase: number, labels: string[]): boolean;
}

export const LabelledIssuesResponseSchema = z.array(z.object({
  number: z.number().int(),
  labels: z.array(z.union([z.string(), z.object({ name: z.string() }).transform(({ name }) => name)])),
}));
