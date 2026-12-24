import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PlanningException } from "../../../../../factory/planning/domain/exceptions/planning.exceptions.ts";
import { ChangeIssuesValueObject } from "../../../../../factory/planning/domain/value-objects/change-issues.value-object.ts";

type File = { path: string; text: string };

const ARCHIVE = fileURLToPath(new URL("../../../../../openspec/changes/archive", import.meta.url));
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
  it("puts each phase in an issue of its own with the delta specs it proves", () => {
    const given = files(plan([phase(1, "orders/list-orders"), phase(2)]), ["orders/list-orders", "orders/cancel-order"]);
    const { issues } = roundTrip("add-orders", given);

    expect(issues.map(({ phase: number, title }) => [number, title])).toEqual([
      [null, "Add orders"], [1, "Phase 1: Step 1"], [2, "Phase 2: Step 2"],
    ]);
    expect(issues[1]!.body).toContain("<!-- factory:file specs/orders/list-orders/spec.md 1 -->");
    expect(issues[0]!.body).toContain("<!-- factory:file specs/orders/cancel-order/spec.md 1 -->");
    expect(issues[0]!.body).not.toContain("specs/orders/list-orders/spec.md");
  });

  it("holds a plan without phases in one issue, with the spikes linked", () => {
    const spike = { path: "spikes/orders.html", url: "https://example.test/blob/add-orders/spikes/orders.html" };
    const { issues } = roundTrip("add-orders", files(plan([]), ["orders/list-orders"]), [spike]);

    expect(issues).toHaveLength(1);
    expect(issues[0]!.body).toContain(`[${spike.path}](${spike.url})`);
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
  });

  it("takes no path outside a change from an issue", () => {
    const issue = { phase: null, title: "x", body: "<!-- factory:change add-orders -->\n<!-- factory:file specs/../../x.md 1 -->\ny\n<!-- factory:note -->" };

    expect(() => ChangeIssuesValueObject.fromIssues([issue])).toThrow();
  });

  it("reads no plan in an issue without its marker", () => {
    expect(() => ChangeIssuesValueObject.fromIssues([{ phase: null, title: "x", body: "A bug." }])).toThrow(PlanningException);
  });

  it("gives back every archived change as it is", () => {
    const oversized: string[] = [];

    for (const folder of readdirSync(ARCHIVE)) {
      const dir = join(ARCHIVE, folder);
      const paths = [...["plan.md", ".openspec.yaml", "feedback.json"].filter((path) => existsSync(join(dir, path))), ...globSync("specs/**/*.md", { cwd: dir })];
      if (!paths.includes("plan.md")) continue;
      const name = folder.replace(/^\d{4}-\d{2}-\d{2}-/, "");
      const given = paths.map((path) => ({ path, text: readFileSync(join(dir, path), "utf8") }));

      try {
        roundTrip(name, given);
      } catch (failure) {
        expect(String(failure)).toContain("an issue holds 65536");
        oversized.push(name);

        // Its files still come back, a delta spec at a time.
        for (const spec of given.filter(({ path }) => path.startsWith("specs/")))
          roundTrip(name, [...given.filter(({ path }) => !path.startsWith("specs/")), spec]);
      }
    }

    // Planned before phases named what they prove, so every delta spec lands in the plan's issue.
    expect(oversized).toEqual(["factory-as-clean-backend", "bounded-contexts-and-sagas"]);
  });
});
