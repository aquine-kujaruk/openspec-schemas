import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import { IssueResponseSchema, type GithubIssuesAdapterInterface, type IssueResponse } from "../../infrastructure/adapter-interfaces/github-issues.adapter-interface.ts";
import { PlanIssuesRepositoryImplementation } from "../../infrastructure/repository-implementations/plan-issues.repository-implementation.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";

const issue = (number: number, extra: Partial<IssueResponse> = {}): IssueResponse => ({
  number, id: number * 10, title: `Issue ${number}`, body: "text", open: true, dropped: false, labels: [],
  createdAt: "2026-12-07T10:00:00Z", pullRequest: false, change: null, origin: null, phase: false, spec: null, ...extra,
});

class InMemoryGithubIssuesAdapter implements GithubIssuesAdapterInterface {
  readonly calls: unknown[] = [];
  private readonly issues: IssueResponse[];
  private readonly children: Record<number, IssueResponse[]>;

  constructor(issues: IssueResponse[] = [], children: Record<number, IssueResponse[]> = {}) {
    this.issues = issues;
    this.children = children;
  }

  async listIssues(label: string, state: "open" | "closed") {
    return this.issues.filter(({ labels, open }) => labels.includes(label) && open === (state === "open"));
  }

  async findIssue(number: number) { return this.issues.find((found) => found.number === number) ?? null; }

  async listSubIssues(number: number) { return this.children[number] ?? []; }

  async createIssue(given: { title: string; body: string; labels: string[] }) {
    this.calls.push(["create", given]);

    return issue(90, given);
  }

  async addSubIssue(parent: number, id: number) { this.calls.push(["attach", parent, id]); }

  async updateIssue(number: number, changes: object) { this.calls.push(["update", number, changes]); }

  async issueUrl(number: number) { return `https://example.test/issues/${number}`; }

  async issuesUrl() { return "https://example.test/issues"; }

  async fileAt(path: string) { return { url: `https://example.test/${path}`, committed: true, pushed: true }; }

  async listStanding() { return ["orders/list-orders/spec.md"]; }

  async standingUrl(path: string) { return ["https://example.test/main", path].filter(Boolean).join("/"); }
}

const FOLDER = "openspec/changes/add-orders";
const PLAN = issue(46, { labels: ["plan"], change: "add-orders" });

describe("the plan issues repository", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "plan-issues-"));
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const write = (path: string, text: string) => {
    mkdirSync(join(root, FOLDER, path, ".."), { recursive: true });
    writeFileSync(join(root, FOLDER, path), text);
  };

  const repository = (github = new InMemoryGithubIssuesAdapter()) =>
    new PlanIssuesRepositoryImplementation(new OpenSpecAdapter(root), github);

  it("lists the plan, the records and the delta specs of a change, and every other file with its address", async () => {
    write("plan.md", "# Add orders\n");
    write(".openspec.yaml", "schema: clean-backend\n");
    write("specs/orders/list-orders/spec.md", "## ADDED Requirements\n");
    write("spikes/orders.html", "<p></p>");
    write("evidence.md", "none");

    expect((await repository().listFiles("add-orders")).map(({ path }) => path))
      .toEqual(["plan.md", ".openspec.yaml", "specs/orders/list-orders/spec.md"]);

    expect(await repository().listOthers("add-orders")).toEqual(["evidence.md", "spikes/orders.html"]
      .map((path) => ({ path, url: `https://example.test/${FOLDER}/${path}`, committed: true, pushed: true })));

    expect(await repository().listFiles("add-refunds")).toEqual([]);
  });

  it("gives where links lead, with the open plan of each change or else its newest closed one that was not dropped", async () => {
    const planned = (number: number, change: string, extra: Partial<IssueResponse> = {}) => issue(number, { labels: ["plan"], change, ...extra });
    const closed = { open: false };

    const github = new InMemoryGithubIssuesAdapter([
      planned(10, "pay-orders", closed), planned(11, "pay-orders"),
      planned(12, "ship-orders", closed), planned(13, "ship-orders", closed), planned(14, "ship-orders", { ...closed, dropped: true }),
      planned(15, "drop-orders", { ...closed, dropped: true }), issue(16, { change: "talk-orders" }),
    ]);

    expect(await repository(github).getAddresses(["pay-orders", "ship-orders", "drop-orders", "talk-orders"])).toEqual({
      files: "https://example.test/main", issues: "https://example.test/issues", plans: { "pay-orders": 11, "ship-orders": 13 }, standing: ["orders/list-orders/spec.md"],
    });
  });

  it("asks GitHub for no plan when a change links no other", async () => {
    const github = new InMemoryGithubIssuesAdapter();
    github.listIssues = async () => { throw new Error("asked"); };

    expect((await repository(github).getAddresses([])).plans).toEqual({});
  });

  it("replaces the files of a change, removing the ones it no longer has and keeping its spikes", async () => {
    write("specs/orders/old/spec.md", "old");
    write("spikes/orders.html", "<p></p>");

    await repository().saveFiles("add-orders", [
      { path: "plan.md", text: "# Add orders" },
      { path: ".openspec.yaml", text: "schema: clean-backend\n" },
    ]);

    expect(readFileSync(join(root, FOLDER, "plan.md"), "utf8")).toBe("# Add orders");
    expect(existsSync(join(root, FOLDER, "specs/orders/old/spec.md"))).toBe(false);
    expect(existsSync(join(root, FOLDER, "spikes/orders.html"))).toBe(true);
  });

  it("writes an incoming version outside the project", async () => {
    const folder = await repository().saveIncoming("add-orders", [{ path: "specs/orders/spec.md", text: "incoming" }]);

    expect(folder.startsWith(root)).toBe(false);
    expect(readFileSync(join(folder, "specs/orders/spec.md"), "utf8")).toBe("incoming");
    rmSync(folder, { recursive: true, force: true });
  });

  it("gives the plan first and numbers its phases, leaving out dropped and foreign sub-issues", async () => {
    const github = new InMemoryGithubIssuesAdapter([PLAN, issue(12)], {
      46: [issue(47, { phase: true }), issue(48, { phase: true, dropped: true, open: false }), issue(49), issue(50, { phase: true })],
    });

    for (const reference of ["add-orders", "46"])
      expect((await repository(github).listIssues(reference)).map(({ number, phase }) => [number, phase]))
        .toEqual([[46, null], [47, 1], [50, 2]]);

    expect(await repository(github).listIssues("12")).toEqual([]);
    expect(await repository(github).listIssues("99")).toEqual([]);
    expect(await repository(github).listIssues("add-refunds")).toEqual([]);
  });

  it("gives each delta spec under its path after the phases, wherever GitHub puts it", async () => {
    const github = new InMemoryGithubIssuesAdapter([PLAN], {
      46: [issue(47, { spec: "specs/orders/list-orders/spec.md" }), issue(48, { phase: true }), issue(49),
        issue(50, { spec: "specs/orders/get-order/spec.md", dropped: true, open: false }), issue(51, { phase: true })],
    });

    expect((await repository(github).listIssues("add-orders")).map(({ number, phase, spec }) => [number, phase, spec]))
      .toEqual([[46, null, null], [48, 1, null], [51, 2, null], [47, null, "specs/orders/list-orders/spec.md"]]);
  });

  it("recognises the issue of a delta spec by the text it was published with, and no other", () => {
    const { issues } = ChangeIssuesValueObject.fromFiles("add-orders", [
      { path: "plan.md", text: "# Add orders\n\n## Phases\n\n### Phase 1: One\n" },
      { path: "specs/orders/list-orders/spec.md", text: "## ADDED Requirements\n" },
    ], { addresses: { files: "https://example.test/main", issues: "https://example.test/issues", plans: {}, standing: [] } });

    const answered = (body: string) => IssueResponseSchema.parse({
      number: 1, id: 10, title: "x", body, state: "open", labels: [], created_at: "2026-12-07T10:00:00Z",
    });

    const read = (body: string) => {
      const { phase, spec } = answered(body);

      return [phase, spec];
    };

    expect(issues.map(({ body }) => read(body))).toEqual([[false, null], [true, null], [false, "specs/orders/list-orders/spec.md"]]);
    expect(read(issues[2]!.body.replaceAll("\n", "\r\n"))).toEqual([false, "specs/orders/list-orders/spec.md"]);
    expect(read("It fails.\n<!-- factory:file specs/orders/list-orders/spec.md 1 -->")).toEqual([false, null]);
  });

  it("finds a closed plan only when this checkout published it", async () => {
    const github = new InMemoryGithubIssuesAdapter([{ ...PLAN, open: false }]);
    expect(await repository(github).listIssues("add-orders")).toEqual([]);

    await repository().savePublished("add-orders", { files: "a", issues: { "46": "b" } });

    expect(await repository(github).listIssues("add-orders")).toHaveLength(1);
    expect(await repository().readPublished("add-orders")).toEqual({ files: "a", issues: { "46": "b" } });
  });

  it("finds an archived plan by its number, and leaves its name free once it is closed", async () => {
    const github = new InMemoryGithubIssuesAdapter([{ ...PLAN, open: false, labels: ["plan", "archived"] }]);
    await repository().savePublished("add-orders", { files: "a", issues: { "46": "b" } });

    expect(await repository(github).listIssues("add-orders")).toEqual([]);
    expect(await repository(github).listIssues("46")).toHaveLength(1);
  });

  it("finds the plan archived under a name, whatever its state, or else the closed one of its change nobody marked", async () => {
    const closed = { ...PLAN, open: false };

    const listed = async (...issues: IssueResponse[]) =>
      (await repository(new InMemoryGithubIssuesAdapter(issues)).listArchivedIssues("2026-12-01-add-orders")).map(({ number }) => number);

    expect(await listed(closed, { ...PLAN, number: 50, origin: "2026-12-01-add-orders" })).toEqual([50]);
    expect(await listed({ ...closed, number: 51, origin: "2026-11-01-add-orders" }, closed)).toEqual([46]);
    expect(await listed({ ...closed, dropped: true })).toEqual([]);
    expect(await listed(PLAN)).toEqual([]);
  });

  it("lists the open plans with the change each one holds", async () => {
    const github = new InMemoryGithubIssuesAdapter([PLAN, issue(12, { labels: ["plan"] }), { ...PLAN, number: 7, open: false }]);

    expect(await repository(github).listPlans())
      .toEqual([expect.objectContaining({ number: 46, change: "add-orders", createdAt: "2026-12-07T10:00:00Z", phase: null })]);
  });

  it("labels the plan it creates, attaches a phase to it, closes one as not planned and another as completed", async () => {
    const github = new InMemoryGithubIssuesAdapter();
    const plan = await repository(github).createIssue({ phase: null, spec: null, title: "Add orders", body: "b" });
    await repository(github).createIssue({ phase: 1, spec: null, title: "Phase 1", body: "c" }, plan);
    await repository(github).closeIssue(48);
    await repository(github).finishIssue(49);

    expect(github.calls).toEqual([
      ["create", { title: "Add orders", body: "b", labels: ["plan"] }],
      ["create", { title: "Phase 1", body: "c", labels: [] }],
      ["attach", 90, 900],
      ["update", 48, { state: "closed", state_reason: "not_planned" }],
      ["update", 49, { state: "closed", state_reason: "completed" }],
    ]);
  });
});
