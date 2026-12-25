import { describe, expect, it } from "vitest";
import { PlanningException } from "../../../../../factory/planning/domain/exceptions/planning.exceptions.ts";
import { ChangeIssuesValueObject } from "../../../../../factory/planning/domain/value-objects/change-issues.value-object.ts";

type File = { path: string; text: string };

const SPEC = "## ADDED Requirements\n\n### Requirement: Orders are listed\n\n`@by:person`\n\n- **WHEN** listed <!-- listOrders -->\n";
const METADATA = "schema: clean-backend\ncreated: 2026-12-07\n";

const plan = (phases: string[], body = "A goal.") => [
  "---\nname: add-orders\n---\n", "# Add orders\n", "## Goal\n", `${body}\n`, "## Phases\n",
  ...phases, "## Feedback\n", "## Next step\n", "Approve.\n",
].join("\n");

const phase = (number: number, proves?: string) =>
  `### Phase ${number}: Step ${number}\n\n${proves ? `**Proves** ${proves}\n\n` : ""}- [ ] app-domain: build it\n`;

const files = (text: string, specs: string[] = []): File[] => [
  { path: "plan.md", text },
  { path: ".openspec.yaml", text: METADATA },
  ...specs.map((name) => ({ path: `specs/${name}/spec.md`, text: SPEC })),
];

const sorted = (list: File[]) => [...list].sort((left, right) => left.path.localeCompare(right.path));

const STANDING = "https://example.test/blob/main/openspec/specs";

const roundTrip = (change: string, given: File[], others: { path: string; url: string }[] = [], origin?: string) => {
  const published = ChangeIssuesValueObject.fromFiles(change, given, { standing: STANDING, others, origin });
  const fetched = ChangeIssuesValueObject.fromIssues(published.issues);
  expect(fetched.change).toBe(change);
  expect(sorted(fetched.files)).toEqual(sorted(given));

  return published;
};

describe("the issues of a change", () => {
  it("puts each phase and each delta spec in an issue of its own, whatever the phase says it proves", () => {
    const given = files(plan([phase(1, "orders/list-orders"), phase(2)]), ["orders/list-orders", "orders/cancel-order"]);
    const { issues } = roundTrip("add-orders", given);

    expect(issues.map(({ phase: number, spec, title }) => [number, spec, title])).toEqual([
      [null, null, "Add orders"], [1, null, "Phase 1: Step 1"], [2, null, "Phase 2: Step 2"],
      [null, "specs/orders/list-orders/spec.md", "Spec: orders/list-orders"],
      [null, "specs/orders/cancel-order/spec.md", "Spec: orders/cancel-order"],
    ]);

    for (const { spec, body } of issues.slice(0, 3)) {
      expect(spec).toBeNull();
      expect(body).not.toContain("<!-- factory:file specs/");
    }
  });

  it("holds a plan without phases in one issue, with the spikes linked", () => {
    const spike = { path: "spikes/orders.html", url: "https://example.test/blob/add-orders/spikes/orders.html" };
    const { issues } = roundTrip("add-orders", files(plan([]), ["orders/list-orders"]), [spike]);

    expect(issues).toHaveLength(2);
    expect(issues[0]!.body).toContain(`[${spike.path}](${spike.url})`);
  });

  it("lists its phases and specs in the plan, with the number of each one an issue already holds", () => {
    const published = roundTrip("add-orders", files(plan([phase(1), phase(2)]), ["orders/list-orders"]));
    const held = (index: number, number: number) => ({ ...published.issues[index]!, number, id: number * 10, open: true, labels: [] });
    const linked = published.linkedTo([held(0, 46), held(1, 47), held(3, 49)]);

    expect(published.issues[0]!.body).toContain("- Phase 1: Step 1\n- Phase 2: Step 2\n");
    expect(linked.issues[0]!.body).toContain("**Phases, in order**\n\n- #47\n- Phase 2: Step 2\n\n**Specs**\n\n- #49\n");
    expect(linked.files).toEqual(published.files);
    expect(sorted(ChangeIssuesValueObject.fromIssues(linked.issues).files)).toEqual(sorted(published.files));
  });

  it("takes for its own the plan a publication cut short left without links", () => {
    const published = roundTrip("add-orders", files(plan([phase(1)])));
    const held = published.issues.map((issue, index) => ({ ...issue, number: 46 + index, id: index, open: true, labels: [] }));

    expect(() => published.requireUnedited(held, null)).not.toThrow();
    expect(() => published.requireUnedited([{ ...held[0]!, body: `${held[0]!.body} edited` }], null)).toThrow(/#46 changed/);
  });

  it("says the name it was archived under, and is open when only its plan says so", () => {
    const given = files(plan([phase(1)], "Archived as `2026-12-01-other`."));

    expect(roundTrip("add-orders", given).origin).toBeNull();

    const archived = roundTrip("add-orders", given, [], "2026-12-08-add-orders");
    expect(archived.origin).toBe("2026-12-08-add-orders");
    expect(archived.labels(["plan", "building", "urgent"])).toEqual(["plan", "archived", "urgent"]);
  });

  it("cuts the label of a module to what GitHub holds", () => {
    const module = `api/${"orders-".repeat(10)}x`;
    const [, label] = roundTrip("add-orders", files(plan([]), [`${module}/list-orders`])).labels([]);

    expect(label).toHaveLength(50);
    expect(`spec:${module}`.startsWith(label!)).toBe(true);
  });

  it.each([
    ["a tag", "Taken @by:person today.", "@<span></span>by:person"],
    ["a table", "| by | pull request |\n| --- | --- |\n| @name | #12 |", "| @<span></span>name | #<span></span>12 |"],
    ["an empty comment", "Write @<!-- -->name as it is.", "Write @<!-- -->name as it is."],
    ["a number", "See pull request #12 and owner/repo#4.", "#<span></span>12 and owner/repo#<span></span>4"],
    ["a tag in code", "The tag `@by:person` and `#12`.", "`@by:person` and `#12`"],
    ["a fenced block", "```\n@someone #12\n### Phase 9: not one\n```", "@someone #12"],
    ["an already neutral text", "Write @<span></span>name as it is.", "@<span></span><span></span>name"],
    ["an address and a link", "mail a@example.test or [this](./notes.md#1-intro).", "a@example.test or [this](./notes.md#1-intro)"],
    ["nested folds", "<details><summary>a</summary>\n\n<details>\n\n@x\n\n</details>\n</details>", "@<span></span>x"],
    ["a line that reads like a marker", "<!-- factory:note -->\n<!-- factory:file plan.md 9 -->", "\\<!-- factory:note -->"],
  ])("gives back %s as written and publishes it neutral", (_, body, published) => {
    const { issues } = roundTrip("add-orders", files(plan([phase(1)], body)));

    expect(issues[0]!.body).toContain(published);
  });

  it("gives back files with carriage returns, without a final newline and with fences in a record", () => {
    roundTrip("add-orders", [
      { path: "plan.md", text: "# Add orders\r\n\r\n## Phases\r\n\r\n### Phase 1: One\r\n- [x] done" },
      { path: "feedback.json", text: '[{"says":"```"}]\n```\n' },
    ]);
  });

  it("reads a body the web editor saved with carriage returns", () => {
    const given = files(plan([phase(1)]));
    const { issues } = ChangeIssuesValueObject.fromFiles("add-orders", given, { standing: STANDING });
    const edited = issues.map((issue) => ({ ...issue, body: issue.body.replaceAll("\n", "\r\n") }));

    expect(sorted(ChangeIssuesValueObject.fromIssues(edited).files)).toEqual(sorted(given));
  });

  it("refuses a text longer than an issue holds, naming its phase", () => {
    const long = `${phase(2)}\n${"x".repeat(66_000)}\n`;

    expect(() => ChangeIssuesValueObject.fromFiles("add-orders", files(plan([phase(1), long])), { standing: STANDING }))
      .toThrow(/phase 2 of add-orders/);

    const spec = { path: "specs/orders/list-orders/spec.md", text: "x".repeat(66_000) };

    expect(() => ChangeIssuesValueObject.fromFiles("add-orders", [...files(plan([phase(1)])), spec], { standing: STANDING }))
      .toThrow(/specs\/orders\/list-orders\/spec\.md of add-orders/);
  });

  it("takes no path outside a change from an issue", () => {
    const issue = { phase: null, spec: null, title: "x", body: "<!-- factory:change add-orders -->\n<!-- factory:file specs/../../x.md 1 -->\ny\n<!-- factory:note -->" };

    expect(() => ChangeIssuesValueObject.fromIssues([issue])).toThrow();
  });

  it("reads no plan in an issue without its marker", () => {
    expect(() => ChangeIssuesValueObject.fromIssues([{ phase: null, spec: null, title: "x", body: "A bug." }])).toThrow(PlanningException);
  });
});
