import { z } from "zod";
import type { BlockParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { OriginSchema } from "./origin.schema.ts";

const DecisionRevisionSchema = z.custom<BlockParams>((block) => typeof block === "object" && block !== null && "slug" in block && typeof block.slug === "string");

export const StandardizationSchema = z.object({
  workOrder: z.string().min(1),
  origin: OriginSchema,
  // The products the change builds; none when the project declares none.
  lines: z.array(z.string()).default([]),
  decisions: z.array(DecisionRevisionSchema),
  procedures: z.array(DecisionRevisionSchema),
});

export type StandardizationParams = z.input<typeof StandardizationSchema>;
export type StandingChange = { path: string; before: string | null; after: string | null };
export type ArchiveFinding = { rule: string; message: string; block?: string };
/** What verification says of a change, and the checkpoints that do not hold. */
export type Certificate = { verdict: "verified" | "not verified"; lacking: string[] };
