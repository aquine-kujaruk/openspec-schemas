// Synced by feat2test. Matching step implementations are preserved.

import { existsSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, expect, onTestFinished } from "vitest";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { copyToAnotherFolder, crossingProject, modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";
import { CHANGE, writeCrossingChange, writeFourPhaseChange, writeReadyChange } from "../../../shared/test/integration/ready-change.fixture.ts";
import { StartStageUseCase } from "../../application/use-cases/start-stage.use-case.ts";
import { BACKEND, FOUR, headingLink, planText, type PlannedPhase } from "./planned-change.fixture.ts";
import { InMemoryStageStartRepository } from "./repositories/in-memory-stage-start.repository.ts";
import { InMemoryWorkOrderRepository } from "./repositories/in-memory-work-order.repository.ts";

// The command judges each plan with a model on this machine.
const decisionModel = await startDecisionModel();
Object.assign(process.env, decisionModel.environment);

afterAll(() => decisionModel.stop());

const SESSION = "CLAUDE_CODE_SESSION_ID";
const FAILING_ZONE = "infrastructure of billing is failed";
const DEFAULT_TASK = "src/billing/domain/entities/invoice.entity.ts";

/** Every file of the change in a checkout, by its path. */
const filesOf = (checkout: string): Record<string, string> => Object.fromEntries(
  readdirSync(join(checkout, CHANGE), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name)).map((path) => [path, readFileSync(path, "utf8")]),
);

const phasesNamed = (numbers: number[]) => `phase${numbers.length > 1 ? "s" : ""} ${numbers.join(" and ")}`;

export function createSteps() {
  const orders = new InMemoryWorkOrderRepository();
  const starts = new InMemoryStageStartRepository();
  let phases: PlannedPhase[] = [];
  let checkout = "";
  let written: Record<string, string> = {};
  let given: Awaited<ReturnType<StartStageUseCase["execute"]>>;
  let project: ReturnType<typeof modulePackageProject>;
  let builtNone = false;
  let crossing: ReturnType<typeof crossingProject> | undefined;
  let result: { status: number; output: string };
  let environment: NodeJS.ProcessEnv = { ...process.env, [SESSION]: undefined };

  return {
    // Context
    changeProductModulePackages(packages: string) {
      project = modulePackageProject(packages === "on");
      writeReadyChange(project, { proves: "billing/pay-invoice", path: DEFAULT_TASK });
    },
    phaseProvesWithTask(proves: string, path: string) {
      rmSync(join(project.root, CHANGE), { force: true, recursive: true });
      writeReadyChange(project, { proves, path });
    },
    phaseWithoutProvesWithTask(spec: string, path: string): void {
      rmSync(join(project.root, CHANGE), { force: true, recursive: true });
      writeReadyChange(project, { spec, path });
    },
    agentExposesSession(exposed: string): void {
      const session = exposed.replace(/^session /, "");
      environment = { ...process.env, [SESSION]: exposed === "nothing" ? undefined : session };
    },
    changeOfProducts(products: string): void {
      crossing = crossingProject();
      const { root } = crossing;
      onTestFinished(() => rmSync(root, { recursive: true, force: true }));
      writeCrossingChange(crossing, { products: products.split(", ") });
    },
    phaseBuilds(workstream: string): void {
      builtNone = workstream === "none";
      writeCrossingChange(crossing!, { first: workstream });
    },
    readyChangeOfFourPhases(): void {
      phases = FOUR.map((workstream) => ({ workstream }));
    },
    numberedPhasesClosed(closed: string): void {
      const numbers = closed === "none" ? [] : closed.split(", ").map(Number);
      for (const number of numbers) phases[number - 1]!.done = true;
      starts.close(...numbers);
    },
    checkoutStartedPhaseWithTasks(building: string, tasks: string): void {
      const [ticked, commit] = tasks.split(", ");
      expect(["pending", "all ticked"]).toContain(ticked);
      phases[Number(building) - 1]!.done = ticked === "all ticked";
      if (commit === "with its closing commit") starts.close(Number(building));
      starts.start(Number(building));
    },
    changesPlaceAndGithub(place: string, answering: string): void {
      starts.keepChangesIn(place, answering);
    },
    phaseOneIssueMarked(mark: string): void {
      starts.markFirst(mark);
    },
    otherPhasesLack(lacking: string): void {
      const lacks: Record<string, () => void> = {
        "every other phase is certified": () => undefined,
        "infrastructure of billing is stale since its commit": () => starts.lack(2, lacking),
        "a rebase left the commit of phase 1 attesting nothing": () => starts.lack(1, "app-domain of billing is missing"),
        "no commit attests anything": () => undefined,
      };

      expect(Object.keys(lacks)).toContain(lacking);
      lacks[lacking]!();
    },
    readyChangeOfFourPhasesThatRead(): void {
      phases = FOUR.map((workstream, index) => ({ workstream, ...(index ? { text: `It follows ${headingLink(1)}.` } : {}) }));
    },
    phaseTwoIs(state: string): void {
      if (state === "ready to start") return;
      phases[1]!.done = true;
      starts.close(2);

      if (state === "closed, with a zone that fails") starts.lack(2, FAILING_ZONE);
      else expect(state).toBe("closed and certified");
    },

    // Action
    stageStarted() {
      result = crossing
        ? crossing.cli(environment, "stage", "start", "check-order")
        : project.cliWithEnvironment(environment, "stage", "start", "check-order");

      expect(result.status, result.output).toBe(0);
    },
    async namedStageStarted(named: string): Promise<void> {
      orders.seed({ name: "add-orders", plan: planText(phases) });

      const [number, flag] = named.split(" ");

      given = await new StartStageUseCase(orders, starts).execute("add-orders", [], {
        topology: BACKEND, preparation: { code: true, lines: [], modules: [] }, repair: flag === "--repair", ...(named === "no phase" ? {} : { phase: Number(number) }),
      });
    },
    phaseStartedIn(where: string): void {
      expect(["this checkout", "another checkout of the repository"]).toContain(where);
      project = modulePackageProject();
      writeFourPhaseChange(project);
      checkout = where === "this checkout" ? project.root : copyToAnotherFolder(project.root);
      written = filesOf(checkout);
      result = new ProcessAdapter().self(checkout, ["stage", "start", "check-order", "1"], environment);
      expect(result.status, result.output).toBe(0);
    },

    // Outcome
    printsModuleChecks(checks: string) {
      const printed = result.output.split("\n").filter((line) => line.startsWith("check after each task: "));

      const expected = checks === "none" ? [] : checks.split(", ").map((check) => {
        const [scope, product] = check.split(" --product ");
        const workstream = builtNone ? "" : " --workstream app-domain";

        return `check after each task: pnpm exec factory ${scope}${workstream}${product ? ` --product ${product}` : ""}`;
      });

      expect(printed).toEqual(expected);
    },
    stageRecordsOwner(owner: string) {
      const hold = new FactoryStateAdapter().fileOf(realpathSync(project.root), "check-order", "hold.json");
      const record: { owner?: string } = JSON.parse(readFileSync(hold, "utf8"));
      expect(record.owner).toBe(owner === "nobody" ? undefined : owner);
    },
    printsProducts(products: string): void {
      expect(result.output).toContain(`in implementation: check-order (products ${products}) — Phase 1`);
    },
    productsHoldTests(products: string): void {
      for (const product of products.split(", "))
        expect(existsSync(join(crossing!.root, `apps/${product}/src/billing/test/acceptance/pay-invoice.feature.test.ts`)), product).toBe(true);
    },
    startGives(outcome: string): void {
      if (outcome === "the seams started, with no task") {
        expect(given).toMatchObject({ state: "started", number: 0, tasks: [] });
        expect(starts.starts).toEqual([{ name: "add-orders", stage: { number: 0, title: "The seams" }, preparation: expect.objectContaining({ code: true, seams: true }) }]);

        return;
      }

      if (outcome.endsWith("naming the zone that fails")) {
        expect(given).toMatchObject({ state: "started", number: 2, tasks: [FAILING_ZONE] });

        return;
      }

      if (given.state === "started") {
        const number = Number(/^phase (\d+) started/.exec(outcome)?.[1]);
        const marked = { "its mark written": "written", "already marked": "already building", "its mark not written": "unreachable", "with no mark": "none" };
        const said = outcome.split(", ")[1] as keyof typeof marked | undefined;

        expect(given).toMatchObject({ number, phase: `Phase ${number}: Part ${number}`, ...(said ? { marked: marked[said] } : {}) });
        expect(starts.starts.map(({ stage }) => stage)).toEqual([{ number, title: `Phase ${number}: Part ${number}` }]);
        expect(given.tasks).toHaveLength(2);
        expect(given.mayStart).not.toContain(number);

        return;
      }

      const told = {
        waits: () => `refused: it waits for ${phasesNamed((given as { waitsFor: number[] }).waitsFor)}`,
        "not certified": () => `refused: ${phasesNamed((given as { lacking: { number: number }[] }).lacking.map(({ number }) => number))} is not certified`,
        refused: () => `refused: ${(given as { reason: string }).reason}`,
        "nothing to build": () => "nothing to build",
      };

      expect(Object.keys(told)).toContain(given.state);
      expect(told[given.state as keyof typeof told]()).toContain(outcome);
      expect([starts.starts, starts.marked]).toEqual([[], []]);
    },
    changeFilesAre(files: string): void {
      expect(files).toBe("as they were");
      expect(filesOf(checkout)).toEqual(written);
    },
    inImplementationHere(here: string): void {
      expect(new OpenSpecAdapter(realpathSync(project.root)).isStarted(realpathSync(project.root), "check-order")).toBe(here === "yes");
    },
    phaseOneIssueLeft(left: string): void {
      expect(starts.markOf(1) ?? "nothing").toBe(left);
    },
  };
}
