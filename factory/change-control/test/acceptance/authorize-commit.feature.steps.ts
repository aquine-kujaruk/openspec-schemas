// Synced by feat2test. Matching step implementations are preserved.

import { loadSchema } from "factory/sdk";
import { expect } from "vitest";
import { AuthorizeCommitUseCase } from "../../application/use-cases/authorize-commit.use-case.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { InMemoryHistoryRepository } from "./repositories/in-memory-history.repository.ts";
import { InMemoryPlantRepository } from "./repositories/in-memory-plant.repository.ts";

const ACTIVE = "add-orders";
const SCHEMA = "clean-backend";

export function createSteps() {
  const plant = new InMemoryPlantRepository();
  const history = new InMemoryHistoryRepository();
  const authorize = new AuthorizeCommitUseCase(plant, history);
  let lineRoots = ["src"];
  let declaredAreas: Array<{ name: string; paths: string[] }> = [];
  let authorization: AuthorizationValueObject;

  const judge = async (command: string): Promise<void> => {
    const root = "/plant";
    const lines = [{ name: "", folder: ".", roots: lineRoots, acceptance: "test/acceptance" }];
    const layout = new PlantAdapter(root, root, { root, lines, committableAreas: declaredAreas });
    const { definition } = await loadSchema(SCHEMA);

    const changes = {
      [ACTIVE]: {
        artifacts: definition.artifacts.map(({ generates }) => generates),
        records: definition.records.map(({ generates }) => generates),
      },
    };

    plant.seed(await layout.readConfiguration(), changes, await layout.readCommitPlaces());
    authorization = await authorize.execute(command);
  };

  const expectVerdict = (expected: string): void => {
    expect(authorization.allowed ? "allowed" : "refused", JSON.stringify(authorization.refusals)).toBe(expected);
  };

  return {
    // Context
    productRoots(roots: string): void {
      lineRoots = roots.split(", ").map((root) => root.replace(/\/\*$/, ""));
    },
    committableAreas(areas: string): void {
      declaredAreas = areas === "none" ? [] : areas.split(", ").map((path) => ({ name: path, paths: [path] }));
    },
    ignoredByProject(path: string): void {
      history.seed({ ignored: [path] });
    },
    stagedByForce(path: string): void {
      history.seed({ staged: [path] });
    },
    trackedFile(path: string): void {
      history.seed({ tracked: [path] });
    },
    unpushedCommitsAdd(paths: string): void {
      history.seed({ unpushed: paths.split(", ") });
    },
    strayFiles(stray: string): void {
      history.seed({ untracked: Array.from({ length: Number(stray) }, (_item, i) => `notes/stray-${i + 1}.md`) });
    },
    gitAlias(alias: string, expansion: string): void {
      history.seed({ aliases: { [alias]: expansion } });
    },

    // Action
    async aboutToCommit(path: string): Promise<void> {
      history.seed({ untracked: [path] });
      await judge(`git add ${path} && git commit -m x`);
    },
    async aboutToForceCommit(path: string): Promise<void> {
      history.seed({ untracked: [path] });
      await judge(`git add -f ${path} && git commit -m x`);
    },
    async aboutToRun(command: string): Promise<void> {
      await judge(command);
    },
    async aboutToCommitTracked(change: string, path: string): Promise<void> {
      expect(["modification", "deletion"]).toContain(change);
      // An earlier `git rm` staged the deletion; `git add` names the changed file.
      if (change === "deletion") history.seed({ staged: [path] });
      await judge(change === "deletion" ? "git commit -m x" : `git add ${path} && git commit -m x`);
    },
    async aboutToPush(): Promise<void> {
      await judge("git push");
    },

    // Outcome
    commitVerdict(verdict: string): void {
      expectVerdict(verdict);
    },
    commandVerdict(verdict: string): void {
      expectVerdict(verdict);
    },
    pushVerdict(verdict: string): void {
      expectVerdict(verdict);
    },
    refusalAdvises(path: string, advice: string): void {
      const reasons = authorization.refusals.filter((refusal) => refusal.path === path).map(({ reason }) => reason).join("\n");
      expect(reasons).toContain(path);
      expect(reasons).toContain("Never bypass this guard.");

      if (advice === "leave it out of the commit and delete it") expect(reasons).toMatch(/leave it out of the commit .* and delete it/);
      else {
        expect(advice).toBe("ask the person to declare its place or leave it out");
        expect(reasons).toMatch(/Leave it out of the commit, or ask the person to declare its place/);
      }
    },
    refusalNames(named: string): void {
      const reasons = authorization.refusals.map(({ reason }) => reason);

      if (named === "nothing") expect(reasons).toEqual([]);
      else expect(reasons.join("\n")).toContain(named);
    },
  };
}
