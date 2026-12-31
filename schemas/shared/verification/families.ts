import { readFileSync } from "node:fs";
import { askedOf, rubricRowsOf, type FamilyDeclaration } from "factory/sdk";
import { parse } from "yaml";

/** The families every schema ships. */
const EVERY_SCHEMA = ["spec-gap", "interleaving", "input-boundary", "hollow-test", "weakened-test", "double-diverges", "walk-step"];
/** Its questions are the rows of the rubrics of a schema, so one with no rubric does not ship it. */
const RUBRIC = "rubric";
const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n/;

type Written = Omit<FamilyDeclaration, "text" | "layers" | "questions"> & Partial<Pick<FamilyDeclaration, "layers" | "questions">>;

const read = (name: string): FamilyDeclaration => {
  const markdown = readFileSync(new URL(`./families/${name}.md`, import.meta.url), "utf8");
  const [head = "", front = ""] = FRONT_MATTER.exec(markdown) ?? [];

  return { layers: [], questions: [], ...(parse(front) as Written), text: markdown.slice(head.length).trim() };
};

/** The rows that name the layers they are asked over: one that crosses files is for a person. */
const rowsOf = (rubrics: URL[]): FamilyDeclaration["questions"] =>
  rubrics.flatMap((rubric) => rubricRowsOf(readFileSync(rubric, "utf8"))).filter(({ crossFile }) => !crossFile)
    .map((row) => ({ question: row.id, asks: askedOf(row), layers: row.folders }));

/** The families a schema ships: the ones of every schema, `rubric` over its rubrics, and its own. A schema that extends another declares them all again. */
export const familiesOf = ({ own = [], rubrics = [] }: { own?: string[]; rubrics?: URL[] } = {}): FamilyDeclaration[] => [
  ...EVERY_SCHEMA.map(read),
  ...(rubrics.length ? [{ ...read(RUBRIC), questions: rowsOf(rubrics) }] : []),
  ...own.map(read),
];

/** The rubric of the core both products are built on. */
export const coreRubric: URL = new URL("../cores/clean-core/review/RUBRIC.md", import.meta.url);
