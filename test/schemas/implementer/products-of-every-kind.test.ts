import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { startDecisionModel } from "../../../factory/shared/test/integration/decision-model.fixture.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { CHANGE, writeCrossingChange } from "../../../factory/shared/test/integration/ready-change.fixture.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { branchFromMain, inspectorOf, verdictOf, writePaidInvoice } from "../support/checkpoint-commands.ts";
import { EVERY_KIND } from "../support/every-kind-of-product.ts";

const decisionModel = await startDecisionModel();

afterAll(() => decisionModel.stop());

describe("a change that crosses products of every kind, through the command", () => {
  const project = crossingProject(EVERY_KIND);
  const environment = { ...process.env, ...decisionModel.environment, CLAUDE_PROJECT_DIR: project.root };
  const run = (...args: string[]) => project.cli(environment, ...args);
  const many = ["api", "billing", "notifier", "web", "admin", "store", "mobile", "contracts"];

  afterAll(() => rmSync(project.root, { recursive: true, force: true }));

  it("names the one product no walk proves, and validates once a walk names them all but the one that serves nothing", () => {
    writeCrossingChange(project, { products: many, walk: "@env:local @product:api,billing,notifier,web,admin,store" });
    const without = run("work-order", "validate", "check-order");
    writeCrossingChange(project, { products: many, walk: "@env:local @product:api,billing,notifier,web,admin,store,mobile" });

    expect(without.output.match(/no walk proves \w+/g)).toEqual(["no walk proves mobile"]);
    expect(run("work-order", "validate", "check-order")).toEqual({ status: 0, output: "ready: check-order (clean-backend)" });
  });

  it("opens every folder it names and no other", () => {
    const started = run("stage", "start", "check-order");
    expect(started.status, started.output).toBe(0);

    const files = [...many.filter((name) => name !== "contracts"), "worker"].map((name) =>
      [name, name === "mobile" ? "apps/mobile/ios/OrdersView.swift" : `apps/${name}/src/billing/domain/entities/invoice.entity.ts`] as const);
    const opened = files.filter(([, file]) => run("write", "authorize", file).status === 0).map(([name]) => name);

    expect(opened).toEqual(["api", "billing", "notifier", "web", "admin", "store", "mobile"]);
  }, 240_000);

  it("is verified by the walk of an app whose schema has no workstreams, and by none of its checks", () => {
    const { clearAll } = inspectorOf((args, input) => new ProcessAdapter().self(project.root, args, environment, input), "check-order");
    rmSync(join(project.root, CHANGE, "specs"), { recursive: true });
    branchFromMain(project.root);
    writeCrossingChange(project, { products: ["api", "mobile"], done: true });
    const { states, raised } = verdictOf(run);

    expect(states).toMatchObject({ certificates: "failed", walk: "waiting" });
    expect(raised).toEqual(["api/app-domain", "local-walk"]);

    writePaidInvoice(project, ["api"]);
    expect(verdictOf(run).states).toMatchObject({ certificates: "passed", walk: "pending" });
    expect(clearAll("walk")).toEqual({ status: 0, output: "taken: 1\nstill open: 0 cell(s)" });
    expect(verdictOf(run).states).toMatchObject({ walk: "passed" });
  }, 240_000);
});
