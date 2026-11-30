// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { MakeReadingCopiesUseCase } from "../../../factory/planning/application/use-cases/make-reading-copies.use-case.ts";
import { InMemoryReadingArtifactRepository } from "./repositories/in-memory-reading-artifact.repository.ts";

export function createSteps() {
  const repository = new InMemoryReadingArtifactRepository();
  const reading = new MakeReadingCopiesUseCase(repository);
  let projectSetting: string | undefined;
  let readings: Awaited<ReturnType<MakeReadingCopiesUseCase["readingsOf"]>> = [];
  let response: Awaited<ReturnType<MakeReadingCopiesUseCase["execute"]>>;

  return {
    // Context
    projectLanguage(project: string): void {
      projectSetting = project === "none" ? undefined : project;
      repository.configureLanguage({ project: projectSetting });
    },
    personLanguage(person: string): void {
      repository.configureLanguage({
        project: projectSetting,
        person: person === "none" ? undefined : person,
      });
    },
    async artifactWithCopy(artifact: string, state: string): Promise<void> {
      repository.seed(artifact, "original");
      if (state === "missing") return;
      expect(["written before the artifact changed", "written after the artifact"]).toContain(state);
      const [pending] = await reading.readingsOf([artifact]);
      expect(pending && "copy" in pending).toBe(true);
      if (!pending || !("copy" in pending)) return;
      repository.writeCopy(pending.copy);
      await reading.markWritten([artifact]);
      if (state === "written before the artifact changed") repository.seed(artifact, "edited");
    },

    // Action
    async askReadingCopies(artifact: string): Promise<void> {
      response = await reading.execute([artifact]);
      readings = response.status === 0 ? await reading.readingsOf([artifact]) : [];
    },

    // Outcome
    commandNamesCopy(copy: string): void {
      if (copy === "no copy") {
        expect(readings).toEqual([]);
        expect(response.lines.join("\n")).toContain("show the artifacts as they are");
        return;
      }
      if (copy === "the artifact as it is") {
        expect(readings).toEqual([{ source: readings[0]?.source, asIs: true }]);
        expect(response.lines).toEqual([`${readings[0]!.source} as is`]);
        return;
      }
      const language = /^a copy in (\S+) outside the repository$/.exec(copy)?.[1];
      expect(language, copy).toBeDefined();
      expect(readings).toHaveLength(1);
      const [named] = readings;
      expect(named && "copy" in named).toBe(true);
      if (!named || !("copy" in named)) return;
      expect(named.copy.startsWith(`${repository.temporaryFolder}/${language}/`)).toBe(true);
      expect(response.lines.join("\n")).toContain(named.copy);
    },
    copyReported(freshness: string): void {
      if (freshness === "none") {
        expect(readings).toEqual([]);
        return;
      }
      const [named] = readings;
      expect(named && "fresh" in named && named.fresh ? "fresh" : "stale").toBe(freshness);
      expect(response.lines.join("\n")).toMatch(new RegExp(` ${freshness}$`));
    },
    readingExitStatus(status: string): void {
      expect(response.status).toBe(Number(status));
    },
  };
}
