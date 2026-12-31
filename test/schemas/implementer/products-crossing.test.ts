import { readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startDecisionModel } from "../../../factory/shared/test/integration/decision-model.fixture.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { CHANGE, writeCrossingChange } from "../../../factory/shared/test/integration/ready-change.fixture.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { branchFromMain, inspectorOf, verdictOf, writePaidInvoice } from "../support/checkpoint-commands.ts";

const decisionModel = await startDecisionModel();

afterAll(() => decisionModel.stop());

/** A change of the products `api` (clean-backend) and `web` (clean-react), in a project that declares a third one, `worker`. */
describe("a change that crosses two products, through the command", () => {
  const project = crossingProject();
  const environment = { ...process.env, ...decisionModel.environment, CLAUDE_PROJECT_DIR: project.root };
  const run = (...args: string[]) => project.cli(environment, ...args);
  const entityOf = (product: string) => `apps/${product}/src/billing/domain/entities/invoice.entity.ts`;

  beforeAll(() => writeCrossingChange(project));
  afterAll(() => rmSync(project.root, { recursive: true, force: true }));

  it("validates", () => {
    expect(run("work-order", "validate", "check-order")).toEqual({ status: 0, output: "ready: check-order (clean-backend)" });
  });

  it("does not validate without the walk of its crossing", () => {
    writeCrossingChange(project, { walk: null });
    const { status, output } = run("work-order", "validate", "check-order");
    writeCrossingChange(project);

    expect(status).toBe(1);
    expect(output).toContain("crossing-walked");
  });

  describe("once started", () => {
    beforeAll(() => {
      const started = run("stage", "start", "check-order");
      expect(started.status, started.output).toBe(0);
    });

    it.each([
      { product: "api", status: 0 },
      { product: "web", status: 0 },
      { product: "worker", status: 2 },
    ])("its guard answers $status to a file of $product", ({ product, status }) => {
      const authorized = run("write", "authorize", entityOf(product));

      expect(authorized.status, authorized.output).toBe(status);
      if (status) expect(authorized.output).toContain("belongs to the product worker");
    });
  });

  describe("once every task is done", () => {
    const { clearAll } = inspectorOf((args, input) => new ProcessAdapter().self(project.root, args, environment, input), "check-order");

    beforeAll(() => {
      branchFromMain(project.root);
      writeCrossingChange(project, { done: true });
    });

    it("is verified over the specs and the workstreams of both products and of no other", () => {
      const { raised, evidence, states } = verdictOf(run);
      const [, scenarios] = readFileSync(resolve(project.root, evidence), "utf8").split(/^## (?:Scenarios|End-to-end tests)$/m);

      expect(states).toMatchObject({ certificates: "failed", walk: "waiting" });
      expect(raised).toEqual(["api/app-domain", "web/app-domain", "local-walk"]);
      expect(scenarios.match(/^\| \w+\/billing\/pay-invoice/gm)).toEqual(["| api/billing/pay-invoice", "| web/billing/pay-invoice"]);
    }, 240_000);

    it("names why the end-to-end run of the web could not start", () => {
      writePaidInvoice(project, ["api", "web"]);
      const { raised, states, output } = verdictOf(run);

      expect(states).toMatchObject({ certificates: "failed" });
      expect(raised, output).toEqual(["web/react-framework", "local-walk"]);
      expect(output).toContain("the project has no end-to-end tool");
    }, 240_000);

    it("waits for the walk of its crossing, and takes it answered as a cell", () => {
      // Two servers: a web is certified only with a browser for its end-to-end tests.
      rmSync(join(project.root, CHANGE, "specs"), { recursive: true });
      writeCrossingChange(project, { products: ["api", "worker"], done: true });
      writePaidInvoice(project, ["api", "worker"]);
      const made = run("gauge", "make");
      expect(made.status, made.output).toBe(0);

      const unwalked = verdictOf(run);
      expect(unwalked.states, unwalked.output).toMatchObject({ certificates: "passed", scenarios: "passed", walk: "pending" });

      expect(clearAll("walk")).toEqual({ status: 0, output: "taken: 1\nstill open: 0 cell(s)" });
      expect(verdictOf(run).states).toMatchObject({ walk: "passed" });
    }, 240_000);
  });
});
