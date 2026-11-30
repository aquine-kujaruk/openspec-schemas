import { describe, expect, it } from "vitest";
import { RubricEntity } from "../../../../../factory/audit/domain/entities/rubric.entity.ts";

const RUBRIC = `# Doc

### Reviewer rubric (not lintable)

Product vocabulary (each word is matched at the start of a word): \`payment\`, \`cart\`.

| ID | Rule | Question (yes/no) | Layers |
| --- | --- | --- | --- |
| S09 | A domain name says what happens in the business. Never the technology | Does this file name a technology, library or provider? | domain, application |
| S11 | An aggregate exists only by need | Does an aggregate exist by obligation? | across files |
| S14 | An emergent object moves to shared | Is an emergent object kept in one module? | across files |
`;

const load = (markdown = RUBRIC, packages: string[] = []) =>
  RubricEntity.fromDocuments([{ path: "rubric.md", markdown }], packages, (content) => content);

describe("rubric", () => {
  it("selects schemas owned by entities for identity review", () => {
    expect(load().entitySchemas([
      { path: "src/orders/domain/entities/order.entity.ts", content: "" },
      { path: "src/clients/domain/entities/contact.entity.ts", content: 'import { PersonSchema } from "../schemas/person.schema.ts";\n\nclass ContactEntity { constructor(props) { validateSchema(this, PersonSchema, props); } }' },
      { path: "src/orders/domain/value-objects/scenario-result.value-object.ts", content: "" },
    ], {
      domainFolder: "domain", coreFolders: ["domain"],
      roles: {
        entity: { folder: "entities", suffix: "entity.ts" },
        schema: { folder: "schemas", suffix: "schema.ts" },
      },
    })).toEqual(new Set(["src/orders/domain/schemas/order.schema.ts", "src/clients/domain/schemas/person.schema.ts"]));
  });

  it("parses every row into id, title, question, folders and cross-file flag", () => {
    expect(load().rows).toMatchObject([
      {
        id: "S09",
        title: "A domain name says what happens in the business",
        question: "Does this file name a technology, library or provider?",
        folders: ["domain", "application"],
        crossFile: false,
      },
      {
        id: "S11",
        title: "An aggregate exists only by need",
        question: "Does an aggregate exist by obligation?",
        folders: [],
        crossFile: true,
      },
      {
        id: "S14",
        title: "An emergent object moves to shared",
        question: "Is an emergent object kept in one module?",
        folders: [],
        crossFile: true,
      },
    ]);
  });
  it.each([
    ["names a technology, library or provider", undefined],
    ["does this domain file import pg directly", "names `pg`"],
    ["is the state kept through a pg-pool connection", "names `pg`, `pg-pool`"],
    [
      "does this file name the payment provider of the product",
      "names `payment`",
    ],
    ["does it move a pgroup of cards", "names `pg`"],
    ["is the cartography loaded", "names `cart`"],
  ])("checks genericity of %j → %j", (question, reason) => {
    expect(
      load(RUBRIC.replace("Does this file name a technology, library or provider?", question), ["pg", "@scope/pg-pool"]).rows[0].reason,
    ).toBe(reason);
  });
  it("rejects a row whose question names a package and accepts the rest", () => {
    const rows = load(
      RUBRIC.replace("library or provider?", "library such as zod?"),
      ["zod"],
    ).rows;
    expect(rows.map((r) => [r.id, r.verdict, r.reason])).toEqual([
      ["S09", "rejected", "names `zod`"],
      ["S11", "accepted", undefined],
      ["S14", "accepted", undefined],
    ]);
  });
  it("rejects a row without a question", () => {
    const rows = load(
      RUBRIC.replace("Does an aggregate exist by obligation?", ""),
      [],
    ).rows;
    expect(rows[1]).toMatchObject({
      id: "S11",
      verdict: "rejected",
      reason: "has no question",
    });
  });

  it("rejects a row id present in two rubric documents", () => {
    expect(() => RubricEntity.fromDocuments([
      { path: "a.md", markdown: RUBRIC },
      { path: "b.md", markdown: RUBRIC },
    ], [], (content) => content)).toThrow(
      /rubric row S09 is in a\.md and in b\.md: a row id belongs to one rubric/,
    );
  });

  it("reads the Where it hides column into the row's checklist", () => {
    const withChecklist = RUBRIC
      .replace("| ID | Rule | Question (yes/no) | Layers |\n| --- | --- | --- | --- |", "| ID | Rule | Question (yes/no) | Layers | Where it hides |\n| --- | --- | --- | --- | --- |")
      .replace("| domain, application |", "| domain, application | a library named in a class; a provider named in a method |");
    const [row] = load(withChecklist).rows;

    expect(row).toMatchObject({ id: "S09", checklist: ["a library named in a class", "a provider named in a method"] });
  });

  it("finds an inventory row by its declared kind", () => {
    const withKind = RUBRIC
      .replace("| Layers |", "| Layers | Kind |")
      .replace("| S11 |", "| inventory-check |")
      .replace("obligation? | across files |", "obligation? | across files | inventory |");

    const rubric = load(withKind);
    const path = "src/orders/model/values/key.value.ts";

    expect(rubric.inventoryRow()).toMatchObject({ id: "inventory-check", checklist: [] });
    expect(rubric.missingEntities([path], { domainFolder: "model", coreFolders: ["model"], roles: {} })).toEqual([]);
    expect(rubric.missingEntities([path], {
      domainFolder: "model",
      coreFolders: ["model"],
      roles: { entity: { folder: "records", suffix: "record.ts" } },
    })).toMatchObject([{ row: "inventory-check", file: "src/orders" }]);
  });

  it("yields no checklist for a table without the column", () => {
    expect(load().rows.map((row) => row.checklist)).toEqual([[], [], []]);
  });
});

