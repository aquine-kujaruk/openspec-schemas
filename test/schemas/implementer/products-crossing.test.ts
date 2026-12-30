import { rmSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startDecisionModel } from "../../../factory/shared/test/integration/decision-model.fixture.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { writeCrossingChange } from "../../../factory/shared/test/integration/ready-change.fixture.ts";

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

  it("is verified over the specs and the workstreams of both products, and not without its walk", () => {
    writeCrossingChange(project, { done: true });
    const unwalked = run("work-order", "inspect", "check-order");
    const walked = run("work-order", "inspect", "check-order", "--procedure", "local-walk@local=passed");

    expect(unwalked.status).toBe(1);
    expect(unwalked.output).toContain("api/billing/pay-invoice · Paying an invoice");
    expect(unwalked.output).toContain("web/billing/pay-invoice · Paying an invoice");
    expect(unwalked.output).toMatch(/checks: failing in .*api\/app-domain.*web\/app-domain/);
    expect(unwalked.output).not.toContain("worker/");
    expect(unwalked.output).toContain("procedure local-walk in local: not executed");
    expect(walked.output).not.toContain("procedure local-walk in local: not executed");
  }, 240_000);
});
