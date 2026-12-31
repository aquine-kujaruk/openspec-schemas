import { z } from "zod";

export interface ArchivedPlanAdapterInterface {
  /** Writes a change of the archive to GitHub as the closed plan of that name; null when the project lives in the folder. */
  publish(change: string, origin: string): Promise<{ url: string } | null>;
}

const ChangeVerdictResponseSchema = z.object({
  verdict: z.enum(["verified", "not verified"]),
  /** The checkpoints that do not hold. */
  lacking: z.array(z.string()),
});

export type ChangeVerdictResponse = z.infer<typeof ChangeVerdictResponseSchema>;

export interface ChangeVerdictAdapterInterface {
  /** What verification says of a change asked only to check: it runs nothing and writes nothing. */
  verdictOf(change: string): Promise<ChangeVerdictResponse>;
  /** Removes what the checkout keeps of the checkpoints of a change. */
  dropRecords(change: string): Promise<void>;
}
