// Synced by feat2test. Matching step implementations are preserved.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { orderedModels } from "../../../shared/domain/schemas/configuration.schema.ts";
import { DispatchRepositoryImplementation } from "../../infrastructure/repository-implementations/dispatch.repository-implementation.ts";
import { expect } from "vitest";
import { DispatchWorkOrderUseCase } from "../../application/use-cases/dispatch-work-order.use-case.ts";
import { InMemoryDispatchRepository } from "./repositories/in-memory-dispatch.repository.ts";

const runtime = new ProcessAdapter();

const fileSystem = new FileSystemAdapter();

export function createSteps() {
  const repository = new InMemoryDispatchRepository();
  const dispatch = new DispatchWorkOrderUseCase(repository);
  let result: Awaited<ReturnType<DispatchWorkOrderUseCase["execute"]>>;

  let targetLabel: string;
  let sessionLabel: string;
  let target: string;
  let held = true;

  return {
    // Context
    projectRunner(runner: string): void {
      if (runner === "none" || runner === "session") return;
      const command = /^command `(.+)`$/.exec(runner)?.[1];
      expect(command, runner).toBeDefined();
      const status = /; exit (\d+)$/.exec(command!)?.[1];
      repository.configureRunner({ command: command! }, status ? Number(status) : 0);
    },
    readyChange(change: string): void {
      repository.seed(change, { ready: true, findings: [] });
    },
    changeInState(change: string, state: string): void {
      if (state === "ready") {
        repository.seed(change, { ready: true, findings: [] });

        return;
      }

      expect(["not approved", "listing an open question"]).toContain(state);

      repository.seed(change, {
        ready: false,
        findings: [{ rule: "work-order-not-ready", message: state }],
      });
    },
    approvedCheckout(checkout: string): void {
      targetLabel = checkout;
    },
    receivingSessionCheckout(session: string): void {
      sessionLabel = session;
    },
    readyChangePublished(change: string, published: string): void {
      expect(["as GitHub holds them", "newer than in GitHub", "in the local folder"]).toContain(published);
      repository.seed(change, { ready: true, findings: [] });
      held = published !== "newer than in GitHub";
    },
    changeValidationReports(): void {
      repository.seed("add-orders", { ready: true, findings: [] });
    },
    projectConfiguresRunner(runner: string): void {
      if (runner !== "session") repository.configureRunner({ command: runner });
    },

    // Action
    async handOff(change: string): Promise<void> {
      result = await dispatch.execute(change, await repository.validateWorkOrder(change), { runner: await repository.getRunner(), root: "/project", sessionRoot: "/project", published: held });
    },
    async selectImplementationCheckout(): Promise<void> {
      const scratch = mkdtempSync(join(tmpdir(), "dispatch-"));
      const worktree = join(scratch, "worktree");
      const git = (...args: string[]) => execFileSync("git", args, { cwd: scratch });

      try {
        git("init", "-q");
        git("-c", "user.name=test", "-c", "user.email=test@example.test", "commit", "--allow-empty", "-qm", "plan");
        git("worktree", "add", "-q", "--detach", worktree);
        target = targetLabel === "project root" ? scratch : worktree;
        const session = sessionLabel === "project root" ? scratch : worktree;
        const checkout = new DispatchRepositoryImplementation(runtime, fileSystem);

        result = await new DispatchWorkOrderUseCase(checkout).execute("add-orders", { ready: true, findings: [] }, {
          runner: "session", root: target, sessionRoot: session, published: true,
        });
      } finally {
        rmSync(scratch, { recursive: true, force: true });
      }
    },
    async handOffWithModels(models: string): Promise<void> {
      result = await dispatch.execute("add-orders", await repository.validateWorkOrder("add-orders"), {
        runner: await repository.getRunner(), root: "/project", sessionRoot: "/project", published: true,
        models: orderedModels(models === "none" ? undefined : models), orderable: ["app-domain", "api/app-domain"],
      });
    },

    // Outcome
    handoffGives(outcome: string): void {
      const said = result.said.join("\n");

      const withModels: Record<string, () => void> = {
        "build it here with the implement phase, naming no model": () => {
          expect(said).toContain("follow the implement skill");
          expect(said).not.toContain("models");
        },
        "build it here with the implement phase, with default=sonnet": () => expect(said).toMatch(/follow the implement skill\n.*give the workflow default=sonnet/),
        "the command run with default=sonnet": () => {
          expect(repository.commands).toEqual(["build add-orders --models default=sonnet"]);
          expect(said).not.toContain("not passed");
        },
        "the command run, saying the models were not passed": () => {
          expect(repository.commands).toEqual(["build add-orders"]);
          expect(said).toContain("default=sonnet were not passed");
        },
        "refused, naming the key everything": () => {
          expect([result.status, repository.commands]).toEqual([1, []]);
          expect(said).toContain("everything");
        },
      };

      if (withModels[outcome]) return withModels[outcome]();

      if (outcome.startsWith("build ")) {
        expect(result.said.join("\n")).toContain(outcome);
        expect(repository.commands).toEqual([]);

        return;
      }

      const received = /^the command received (\S+)$/.exec(outcome)?.[1];
      expect(received, outcome).toBeDefined();
      expect(repository.commands).toHaveLength(1);
      expect(repository.commands[0]?.split(";")[0]).toBe(`remote ${received}`);
    },
    handoffExitStatus(status: string): void {
      expect(result.status, result.said.join("\n")).toBe(Number(status));
    },
    runnerReceived(handed: string): void {
      expect(repository.commands).toEqual(handed === "nothing" ? [] : [`remote ${handed}`]);
    },
    checkoutHandoffAction(action: string): void {
      expect(result.said).toContain(`Approved checkout: ${target}`);
      const matches = action === "continue in this session";
      expect(result.status).toBe(matches ? 0 : 1);
      expect(result.said.join("\n")).toContain(matches ? "build add-orders in this session" : `Bind the implementation to ${target}`);
    },
  };
}
