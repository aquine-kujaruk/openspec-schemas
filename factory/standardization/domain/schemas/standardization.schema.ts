import { z } from "zod";
import type { Block } from "../../../shared/domain/schemas/plan-document.schema.ts";

const DecisionRevisionSchema = z.custom<Block>((block) => typeof block === "object" && block !== null && "slug" in block && typeof block.slug === "string");

export const StandardizationSchema = z.object({
  workOrder: z.string().min(1),
  origin: z.string().min(1),
  line: z.string().default(""),
  decisions: z.array(DecisionRevisionSchema),
  procedures: z.array(DecisionRevisionSchema),
});

export type StandardizationProps = z.input<typeof StandardizationSchema>;
export type StandingChange = { path: string; before: string | null; after: string | null };
export type ArchiveFinding = { rule: string; message: string; block?: string };
export type Certificate = { verdict: string; digest: string };
