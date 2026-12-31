import { z } from "zod";
import { DomainException } from "../exceptions/domain.exceptions.ts";

const CROSS_FILE = "across files";
const HEADING = /^### Reviewer rubric/m;
const NAME = /^\w[\w.-]*$/;
const FEWEST_CELLS = 4;

/** A row of the table of a rubric, as it is written; `folders` is empty in one that crosses files. */
const RubricTableRowSchema = z.object({
  id: z.string(), rule: z.string(), question: z.string(),
  folders: z.array(z.string()), crossFile: z.boolean(),
  checklist: z.array(z.string()), kind: z.string().optional(),
});

type RubricTableRowParams = z.infer<typeof RubricTableRowSchema>;

const cellsOf = (line: string): string[] | undefined =>
  /^\|(.*)\|\s*$/.exec(line)?.[1]?.split(/(?<!\\)\|/).map((cell) => cell.trim());

const listed = (cell: string, separator: string): string[] => cell.split(separator).map((part) => part.trim()).filter(Boolean);

/** The rows under the heading of the rubric, in their order. */
export const rubricRowsOf = (markdown: string): RubricTableRowParams[] => {
  const start = markdown.search(HEADING);
  const rows: RubricTableRowParams[] = [];
  let kindColumn = -1;
  let checklistColumn = FEWEST_CELLS;

  for (const line of start === -1 ? [] : markdown.slice(start).split("\n")) {
    const cells = cellsOf(line);
    const [id = "", rule = "", question = "", layers = ""] = cells ?? [];

    if (cells && id === "ID") {
      kindColumn = cells.indexOf("Kind");
      checklistColumn = cells.indexOf("Where it hides");
    }

    if (!cells || id === "ID" || !NAME.test(id)) continue;
    if (cells.length < FEWEST_CELLS) throw new DomainException(`rubric row ${id}: expected ID, rule, question and layers (${cells.length} cells)`);

    const crossFile = layers === CROSS_FILE;

    rows.push({
      id, rule, question, crossFile, folders: crossFile ? [] : listed(layers, ","),
      checklist: listed(cells[checklistColumn] ?? "", ";"), kind: cells[kindColumn] || undefined,
    });
  }

  return rows;
};

/** A row as whoever judges it is asked: its question and where the fault hides. */
export const askedOf = ({ question, checklist }: Pick<RubricTableRowParams, "question" | "checklist">): string =>
  checklist.length ? `${question} Look for: ${checklist.join("; ")}.` : question;
