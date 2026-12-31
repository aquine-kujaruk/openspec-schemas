import { describe, expect, it } from "vitest";
import { PlanningException } from "../../../../domain/exceptions/planning.exceptions.ts";
import { ChangeLinksValueObject } from "../../../../domain/value-objects/change-links.value-object.ts";
import { ChangeIssuesValueObject } from "../../../../domain/value-objects/change-issues.value-object.ts";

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

const ADDRESSES = { files: "https://example.test/blob/main", issues: "https://example.test/issues", plans: { "pay-orders": 12 }, standing: [] as string[] };

const roundTrip = (change: string, given: File[], others: { path: string; url: string; committed: boolean; pushed: boolean }[] = [], origin?: string) => {
  const published = ChangeIssuesValueObject.fromFiles(change, given, { addresses: ADDRESSES, others, origin });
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
    const spike = { path: "spikes/orders.html", url: "https://example.test/blob/add-orders/spikes/orders.html", committed: true, pushed: true };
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

  const PICTURE = { path: "spikes/orders.png", url: "https://example.test/blob/abc/spikes/orders.png", committed: true, pushed: true };
  const DRAFT = { path: "spikes/draft.html", url: "https://example.test/blob/x/spikes/draft.html", committed: true, pushed: false };

  // The plan is #46, its phases #47 and #48 and its delta spec #49.
  const linkedText = (text: string, place: "plan" | "phase" | "spec") => {
    const given = files(plan([phase(1), `${phase(2)}\n${place === "phase" ? text : ""}\n`], place === "plan" ? text : "A goal."), ["orders/list-orders"])
      .map((file) => place === "spec" && file.path.startsWith("specs/") ? { ...file, text: `${file.text}\n${text}\n` } : file);

    const published = roundTrip("add-orders", given, [PICTURE, DRAFT]);
    const linked = published.linkedTo(published.issues.map((issue, index) => ({ ...issue, number: 46 + index, id: index, open: true, labels: [] })));
    expect(sorted(ChangeIssuesValueObject.fromIssues(linked.issues).files)).toEqual(sorted(given));

    return linked.issues[{ plan: 0, phase: 2, spec: 3 }[place]]!.body;
  };

  const kept = (address: string, written: string) => `](${address} "factory:${written}")`;

  it.each([
    ["a delta spec", "plan", "[a](specs/orders/list-orders/spec.md)", `[a${kept("https://example.test/issues/49", "specs/orders/list-orders/spec.md")}`],
    ["a delta spec from its own folder", "spec", "[a](../../../plan.md)", `[a${kept("https://example.test/issues/46", "../../../plan.md")}`],
    ["the heading of a phase", "spec", "[a](../../../plan.md#phase-2-step-2)", `[a${kept("https://example.test/issues/48", "../../../plan.md#phase-2-step-2")}`],
    ["a heading of the plan", "phase", "[a](#goal)", `[a${kept("https://example.test/issues/46", "#goal")}`],
    ["a heading no text has", "plan", "[a](#phase-9)", "[a](#phase-9)"],
    ["the plan of a published change", "plan", "[a](../pay-orders/plan.md)", `[a${kept("https://example.test/issues/12", "../pay-orders/plan.md")}`],
    ["the plan of one that is not", "plan", "[a](../ship-orders/plan.md)", "[a](../ship-orders/plan.md)"],
    ["a file of the repository", "plan", "[a](../../../docs/flow.md#plan)", `[a${kept("https://example.test/blob/main/docs/flow.md#plan", "../../../docs/flow.md#plan")}`],
    ["a change archived in the folder", "plan", "[a](../archive/2026-11-01-x/plan.md)", `[a${kept("https://example.test/blob/main/openspec/changes/archive/2026-11-01-x/plan.md", "../archive/2026-11-01-x/plan.md")}`],
    ["a file outside the repository", "plan", "[a](../../../../x.md)", "[a](../../../../x.md)"],
    ["a file the change does not have", "plan", "[a](specs/orders/other/spec.md)", "[a](specs/orders/other/spec.md)"],
    ["an address", "plan", "[a](https://example.com/x)", "[a](https://example.com/x)"],
    ["a picture", "plan", "![a](spikes/orders.png)", `![a${kept(`${PICTURE.url}?raw=true`, "spikes/orders.png")}`],
    ["a link to a picture", "plan", "[a](spikes/orders.png)", `[a${kept(PICTURE.url, "spikes/orders.png")}`],
    ["a file not in GitHub", "phase", "[a](spikes/draft.html)", "[a]<span></span>(spikes/draft.html, not in GitHub yet)"],
    ["a link in code", "plan", "`[a](plan.md)`", "`[a](plan.md)`"],
    ["a link in a table", "plan", "| a |\n| --- |\n| [a](#phase-1-step-1) |", `| [a${kept("https://example.test/issues/47", "#phase-1-step-1")} |`],
  ] as const)("leads a link to %s where it is, and gives it back", (_title, place, written, published) => {
    expect(linkedText(written, place)).toContain(published);
  });

  it("names the files that GitHub does not have, and none once the change is archived", () => {
    const given = files(plan([phase(1)]));
    expect(roundTrip("add-orders", given, [PICTURE, DRAFT]).missing).toEqual([DRAFT.path]);
    expect(ChangeIssuesValueObject.fromArchived("add-orders", given, { addresses: ADDRESSES, others: [DRAFT], origin: "2026-12-08-add-orders" }).missing).toEqual([]);
  });

  it.each([
    ["links the standing spec the default branch has", ["orders/list-orders/spec.md"], undefined, true],
    ["names the one it does not have yet", ["orders/cancel-order/spec.md"], undefined, false],
    ["links the one the merge of an archived change takes there", [], "2026-12-08-add-orders", true],
  ])("%s", (_title, standing, origin, linked) => {
    const given = files(plan([phase(1)]), ["orders/list-orders"]);
    const { issues } = ChangeIssuesValueObject.fromFiles("add-orders", given, { addresses: { ...ADDRESSES, standing }, origin });
    const path = "openspec/specs/orders/list-orders/spec.md";

    expect(issues.at(-1)!.body).toContain(linked ? `\nGoes to [${path}](${ADDRESSES.files}/${path}).\n` : `\nGoes to ${path}, not in GitHub yet.\n`);
    expect(sorted(ChangeIssuesValueObject.fromIssues(issues).files)).toEqual(sorted(given));
  });

  it("knows the other changes its files link", () => {
    const given = files(plan([phase(1)], "[a](../pay-orders/plan.md) [b](../pay-orders/plan.md#x) [c](../archive/x/plan.md) [d](plan.md) [e](https://example.com) `[f](../code/plan.md)`"));
    expect(ChangeLinksValueObject.changesIn("add-orders", given)).toEqual(["pay-orders"]);
  });

  it("takes for its own the plan a publication cut short left without links", () => {
    const published = roundTrip("add-orders", files(plan([phase(1)])));
    const held = published.issues.map((issue, index) => ({ ...issue, number: 46 + index, id: index, open: true, labels: [] }));

    expect(published.settle(held, null)).toEqual({ both: [], left: [] });
    const { both } = published.settle([{ ...held[0]!, body: `${held[0]!.body} edited` }], null);
    expect(() => published.requireMerged(both)).toThrow(/#46 changed/);
  });

  it("reads a state that kept no piece: a checkout changed nothing while its files are the ones it recorded", () => {
    const held = (issues: ReturnType<typeof roundTrip>["issues"]) => issues.map((issue, index) => ({ ...issue, number: 46 + index, id: index, open: true, labels: [] }));
    const published = roundTrip("add-orders", files(plan([phase(1), phase(2)])));
    const { pieces: _pieces, ...state } = published.recordedAs(held(published.issues));
    const edited = held(published.issues).map((issue) => issue.number === 47 ? { ...issue, body: issue.body.replace("build it", "build it well") } : issue);
    const changed = roundTrip("add-orders", files(plan([phase(1), `${phase(2)}\nMore.\n`])));

    expect(published.settle(edited, state)).toEqual({ both: [], left: [edited[1]] });
    expect(changed.settle(edited, state)).toEqual({ both: [edited[1]], left: [] });

    const { updated, incoming } = ChangeIssuesValueObject.fromIssues(edited).mergedInto(published.files, edited, state);
    expect([updated, incoming]).toEqual([["phase 1"], []]);
  });

  it("leaves the issue of a phase only GitHub has, and does not take it for one this checkout dropped", () => {
    const published = roundTrip("add-orders", files(plan([phase(1)])));
    const held = published.issues.map((issue, index) => ({ ...issue, number: 46 + index, id: index, open: true, labels: [] }));
    const added = { ...held[1]!, phase: 2, number: 50 };

    expect(published.settle([...held, added], published.recordedAs(held))).toEqual({ both: [], left: [added] });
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
  ])("gives back %s as written and publishes it neutral", (_title, body, published) => {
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
    const { issues } = ChangeIssuesValueObject.fromFiles("add-orders", given, { addresses: ADDRESSES });
    const edited = issues.map((issue) => ({ ...issue, body: issue.body.replaceAll("\n", "\r\n") }));

    expect(sorted(ChangeIssuesValueObject.fromIssues(edited).files)).toEqual(sorted(given));
  });

  it("refuses a text longer than an issue holds, naming its phase", () => {
    const long = `${phase(2)}\n${"x".repeat(66_000)}\n`;

    expect(() => ChangeIssuesValueObject.fromFiles("add-orders", files(plan([phase(1), long])), { addresses: ADDRESSES }))
      .toThrow(/phase 2 of add-orders/);

    const spec = { path: "specs/orders/list-orders/spec.md", text: "x".repeat(66_000) };

    expect(() => ChangeIssuesValueObject.fromFiles("add-orders", [...files(plan([phase(1)])), spec], { addresses: ADDRESSES }))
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
