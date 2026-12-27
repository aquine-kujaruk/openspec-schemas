import { z } from "zod";
import { tagsOf, tagsShownIn, withoutLinks } from "./plan-document.schema.ts";

const StandingSchema = z.object({
  file: z.string(),
  origin: z.string().optional(),
  keys: z.array(z.string()).optional(),
  body: z.string(),
});

export type StandingParams = z.infer<typeof StandingSchema>;

const ConsolidatedSchema = z.object({
  decisions: z.map(z.string(), StandingSchema),
  procedures: z.map(z.string(), StandingSchema),
});

export type ConsolidatedParams = z.infer<typeof ConsolidatedSchema>;

export function indexStanding(
  documents: { file: string; document: string }[],
  kind: "Decision" | "Procedure",
): Map<string, StandingParams> {
  const blocks = new Map<string, StandingParams>();
  const heading = new RegExp(`^### ${kind}: (\\S+)`);

  for (const { file, document } of documents) {
    let current: StandingParams | undefined;
    let fenced = false;

    for (const line of document.split("\n")) {
      const slug = fenced ? undefined : heading.exec(line)?.[1];

      if (slug) {
        current = { file, body: "" };
        blocks.set(slug, current);
        continue;
      }

      if (!fenced && line.startsWith("#")) {
        current = undefined;
        continue;
      }

      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      if (current) current.body += `${line}\n`;

      if (current && !fenced && withoutLinks(tagsShownIn(line)).trim().startsWith("@")) {
        const tags = tagsOf(tagsShownIn(line));
        current.origin ??= tags.find((tag) => tag.name === "origin")?.value;
        const keys = tags.find((tag) => tag.name === "keys")?.value;
        if (keys) current.keys ??= keys.split(",").filter(Boolean);
      }
    }
  }

  return blocks;
}
