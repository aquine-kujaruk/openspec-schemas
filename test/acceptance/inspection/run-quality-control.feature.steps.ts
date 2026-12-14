// Synced by feat2test. Matching step implementations are preserved.

import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect } from "vitest";
import { PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { modulePackageProject } from "../../module-packages.ts";

const brokenFile = "domain/entities/invoice.entity.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let summary: { status: number; output: string };
  let result: { status: number; output: string };

  const git = (...args: string[]) => execFileSync("git", args, { cwd: project.root, stdio: "pipe" });

  const commitAll = () => {
    git("add", "-A");
    git("-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "-q", "-m", "state", "--allow-empty");
  };

  const summarisedCheck = () => {
    const cli = join(PACKAGE_ROOT, "factory", "main.ts");
    const ran = spawnSync("sh", ["-c", `"${process.execPath}" "${cli}" line check --workstream app-domain --product api 2>&1 | tail -n 3`], { cwd: project.root, encoding: "utf8" });
    summary = { status: ran.status ?? 1, output: ran.stdout };
  };

  return {
    // Context
    productUnderGit(): void {
      project = modulePackageProject(false);
      project.add("billing");
      git("init", "-q");
      commitAll();
    },
    lineCheckWould(check: string): void {
      if (check === "fails") project.write(project.modulePath + "/billing/" + brokenFile, "export const identity = process.pid;\n");
      commitAll();
    },
    lastCheckState(state: string): void {
      if (state === "no line check has run") return;
      summarisedCheck();
      project.write(project.modulePath + "/billing/notes.md", "changed after the check\n");
    },

    // Action
    lineCheckSummarised(): void {
      summarisedCheck();
      // The summary hides the check's status: `tail` exits 0 whatever the check did.
      expect(summary.status).toBe(0);
    },
    lastCheckRead(): void {
      result = project.cli("line", "check", "--last");
    },

    // Outcome
    lastCheckReportedAs(verdict: string): void {
      const commit = git("rev-parse", "HEAD").toString().trim().slice(0, 12);
      expect(result.output).toContain(`line check of api (--workstream app-domain) at ${commit}: ${verdict} (`);
    },
    lastCheckExitsWith(status: string): void {
      expect(result.status, result.output).toBe(Number(status));
    },
    lastCheckNotVerified(reason: string): void {
      expect(result.output).toContain(`: not verified (${reason})`);
    },
  }
}
