import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import { GithubIssuesAdapter } from "../../infrastructure/adapters/github-issues.adapter.ts";

// A `gh` of the test's own: it records each call and answers what the test wrote for it.
const FAKE_GH = `#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const home = __dirname;
const [, endpoint, , method, input] = process.argv.slice(2);
const body = input ? JSON.parse(fs.readFileSync(0, "utf8")) : null;
fs.appendFileSync(path.join(home, "calls.jsonl"), JSON.stringify({ method, endpoint, body }) + "\\n");
const answers = JSON.parse(fs.readFileSync(path.join(home, "answers.json"), "utf8"));
const answer = answers[method + " " + endpoint] ?? { status: 1, stderr: "gh: Not Found (HTTP 404)" };
process.stdout.write(answer.stdout === undefined ? "" : JSON.stringify(answer.stdout));
process.stderr.write(answer.stderr ?? "");
process.exit(answer.status ?? 0);
`;

const issue = (number: number, extra: Record<string, unknown> = {}) => ({
  number, id: number * 10, title: `Issue ${number}`, body: "text", state: "open", labels: [{ name: "plan" }],
  created_at: "2026-12-07T10:00:00Z", ...extra,
});

const REPOSITORY = { html_url: "https://example.test/acme/shop", default_branch: "trunk" };

describe("the GitHub issues adapter", () => {
  let home: string;
  const path = process.env.PATH;

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "fake-gh-"));
    writeFileSync(join(home, "gh"), FAKE_GH);
    chmodSync(join(home, "gh"), 0o755);
    process.env.PATH = `${home}${delimiter}${path}`;
  });

  afterEach(() => {
    process.env.PATH = path;
    rmSync(home, { recursive: true, force: true });
  });

  const answers = (given: Record<string, unknown>) => writeFileSync(join(home, "answers.json"), JSON.stringify(given));

  const calls = (): { method: string; endpoint: string; body: unknown }[] => existsSync(join(home, "calls.jsonl"))
    ? readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line))
    : [];

  const github = () => new GithubIssuesAdapter(home, "acme/shop");

  it("follows every page and leaves pull requests out", async () => {
    const base = "GET repos/acme/shop/issues?labels=plan&state=open&per_page=100";

    answers({
      [`${base}&page=1`]: { stdout: Array.from({ length: 100 }, (_item, index) => issue(index + 1)) },
      [`${base}&page=2`]: { stdout: [issue(101, { pull_request: {} }), issue(102, { body: "<!-- factory:change add-orders -->\n<!-- factory:note -->\n\nArchived as `2026-12-08-add-orders`.\n", state: "open" })] },
    });

    const found = await github().listIssues("plan", "open");

    expect(found).toHaveLength(101);
    expect(found.at(-1)).toMatchObject({ number: 102, change: "add-orders", origin: "2026-12-08-add-orders", labels: ["plan"], open: true });
    expect(calls()).toHaveLength(2);
  });

  it("creates a missing label before the issue that carries it, and attaches a sub-issue by its id", async () => {
    answers({
      "POST repos/acme/shop/labels": { stdout: {} },
      "POST repos/acme/shop/issues": { stdout: issue(46) },
      "POST repos/acme/shop/issues/46/sub_issues": { stdout: {} },
    });

    const adapter = github();
    const created = await adapter.createIssue({ title: "Add orders", body: "@<span></span>by:person", labels: ["plan"] });
    await adapter.addSubIssue(created.number, 470);

    expect(calls().map(({ method, endpoint }) => `${method} ${endpoint}`)).toEqual([
      "GET repos/acme/shop/labels/plan",
      "POST repos/acme/shop/labels",
      "POST repos/acme/shop/issues",
      "POST repos/acme/shop/issues/46/sub_issues",
    ]);

    expect(calls()[2]!.body).toEqual({ title: "Add orders", body: "@<span></span>by:person", labels: ["plan"] });
    expect(calls()[3]!.body).toEqual({ sub_issue_id: 470 });
  });

  it("writes only what it is given, and reads an issue closed as not planned as dropped", async () => {
    answers({
      "PATCH repos/acme/shop/issues/47": { stdout: {} },
      "GET repos/acme/shop/issues/47/sub_issues?per_page=100&page=1": { stdout: [issue(48, { state: "closed", state_reason: "not_planned", body: null })] },
    });

    await github().updateIssue(47, { state: "closed", state_reason: "not_planned" });

    expect(calls()[0]).toEqual({ method: "PATCH", endpoint: "repos/acme/shop/issues/47", body: { state: "closed", state_reason: "not_planned" } });
    expect(await github().listSubIssues(47)).toMatchObject([{ number: 48, dropped: true, open: false, body: "" }]);
  });

  it("finds no issue that GitHub does not have", async () => {
    answers({});

    expect(await github().findIssue(12)).toBeNull();
  });

  it("reports what gh printed when a call fails", async () => {
    answers({ "GET repos/acme/shop/issues/12": { status: 1, stderr: "gh: Bad credentials (HTTP 401)" } });

    await expect(github().findIssue(12)).rejects.toThrow(PlanningException);
    await expect(github().findIssue(12)).rejects.toThrow(/Bad credentials \(HTTP 401\)/);
  });

  it("asks for the checkout's own repository when the project names none", async () => {
    answers({ "GET repos/{owner}/{repo}": { stdout: REPOSITORY } });

    expect(await new GithubIssuesAdapter(home).issueUrl(46)).toBe("https://example.test/acme/shop/issues/46");
    expect(await new GithubIssuesAdapter(home).issuesUrl()).toBe("https://example.test/acme/shop/issues");
  });

  it("links a file at the commit that holds it, in the repository of the checkout, and on the branch until one does", async () => {
    answers({ "GET repos/{owner}/{repo}": { stdout: REPOSITORY } });
    const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", ...args], { cwd: home, encoding: "utf8" }).trim();
    git("init", "-q", "-b", "add-orders");
    writeFileSync(join(home, "orders.html"), "<p>1</p>");

    expect(await github().fileAt("orders.html")).toEqual({ url: "https://example.test/acme/shop/blob/add-orders/orders.html", committed: false, pushed: false });

    git("add", "orders.html");
    git("commit", "-q", "-m", "one");
    const commit = git("rev-parse", "HEAD");
    git("commit", "-q", "--allow-empty", "-m", "two");

    expect(await github().fileAt("orders.html")).toEqual({ url: `https://example.test/acme/shop/blob/${commit}/orders.html`, committed: true, pushed: false });

    git("update-ref", "refs/remotes/origin/add-orders", "HEAD");

    expect(await github().fileAt("orders.html")).toMatchObject({ committed: true, pushed: true });

    writeFileSync(join(home, "orders.html"), "<p>2</p>");

    expect(await github().fileAt("orders.html")).toMatchObject({ committed: false, pushed: false });
    expect(await github().standingUrl("openspec/specs")).toBe("https://example.test/acme/shop/blob/trunk/openspec/specs");
    expect(await github().standingUrl("")).toBe("https://example.test/acme/shop/blob/trunk");
  });

  it("lists the standing specs of the default branch of the code, wherever the issues live", async () => {
    const tree = "GET repos/{owner}/{repo}/git/trees/trunk%3Aopenspec%2Fspecs?recursive=1";
    const refused = (stderr: string) => ({ "GET repos/{owner}/{repo}": { stdout: REPOSITORY }, [tree]: { status: 1, stderr } });

    answers({ ...refused(""), [tree]: { stdout: { sha: "abc", truncated: false, tree: [
      { path: "orders", type: "tree" }, { path: "orders/list-orders", type: "tree" }, { path: "orders/list-orders/spec.md", type: "blob" },
    ] } } });

    expect(await github().listStanding()).toEqual(["orders/list-orders/spec.md"]);
    expect(calls()).toHaveLength(2);

    answers(refused("gh: Not Found (HTTP 404)"));
    expect(await github().listStanding()).toEqual([]);

    answers(refused("gh: Git Repository is empty. (HTTP 409)"));
    expect(await github().listStanding()).toEqual([]);

    answers(refused("gh: Server Error (HTTP 502)"));
    await expect(github().listStanding()).rejects.toThrow(/HTTP 502/);
  });

  it("waits and tries again when GitHub answers a rate limit, and gives up after five times", async () => {
    const limited = { status: 1, stderr: "gh: You have exceeded a secondary rate limit (HTTP 403)" };
    answers({ "GET repos/acme/shop/issues/46": limited });
    const waits: number[] = [];

    const adapter = new GithubIssuesAdapter(home, "acme/shop", (milliseconds) => {
      waits.push(milliseconds);
      if (waits.length === 2) answers({ "GET repos/acme/shop/issues/46": { stdout: issue(46) } });
    });

    expect(await adapter.findIssue(46)).toMatchObject({ number: 46 });
    expect(waits).toEqual([60_000, 60_000]);

    answers({ "GET repos/acme/shop/issues/46": limited });
    waits.push(0);

    await expect(adapter.findIssue(46)).rejects.toThrow(/secondary rate limit/);
    expect(waits).toHaveLength(8);
  });
});
