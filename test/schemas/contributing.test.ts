import { globSync, readFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { describe, expect, it } from "vitest";
import { PACKAGE_ROOT } from "../../factory/shared/infrastructure/adapters/process.adapter.ts";
import viteConfig from "../../vite.config.ts";
import vitestConfig from "../../vitest.config.ts";

type Project = { test: { name: string; include: string[]; exclude?: string[]; env?: { FACTORY_HOLDER: string } } };

const projects = (vitestConfig as { test: { projects: Project[] } }).test.projects.map(({ test }) => test);

type Input = string | { auto: true } | { pattern: string };
type Tasks = { run: { tasks: Record<string, { command: string; dependsOn?: string[]; cache?: { input: Input[] } }> } };

const { tasks } = (viteConfig as Tasks).run;

describe("working on the factory repository", () => {
  it("sets up the installed release after cloning and uses the schema that fits the change", () => {
    const contributing = readFileSync(new URL("../../CONTRIBUTING.md", import.meta.url), "utf8");

    expect(contributing).toMatch(/After cloning,[^\n]*`pnpm install`[^\n]*`pnpm exec factory equipment inspect --fix`/);
    expect(contributing).not.toContain("The repository's own changes are opened with `spec-plan`");
  });

  it("checks installed hooks in the implement skill for every repository", () => {
    const skill = readFileSync(new URL("../../schemas/shared/phases/implement/SKILL.md", import.meta.url), "utf8");

    expect(skill).toContain("Check installed hooks with `pnpm exec factory equipment inspect`.");
    expect(skill).not.toContain("the factory source repository");
  });

  // Spec flow/implement: "The implementer declares what a phase waits on before it yields".
  it("tells the agent to declare what a phase waits on before it yields", () => {
    const skill = readFileSync(new URL("../../schemas/shared/phases/implement/SKILL.md", import.meta.url), "utf8");

    expect(skill).toContain("pnpm exec factory stage wait <change> --on helper");
    expect(skill).toContain("pnpm exec factory stage wait <change> --on person");
    expect(skill).toContain("still reports a failing check");
    expect(skill).toContain("The wait ends by itself when a helper finishes with the checks passing or when the person's task is ticked");
  });

  // Decision every-test-has-a-kept-check.
  it("runs every test file in exactly one check, and the ones over the loaded workstreams once per holder", () => {
    const files = globSync("{factory,schemas,test,tools}/**/*.test.ts", { cwd: PACKAGE_ROOT }).filter((file) => !file.includes("node_modules"));
    const holders = projects.filter(({ env }) => env).map(({ name }) => name);

    const runs = files.map((file) => ({
      file,
      in: projects.filter(({ include, exclude = [] }) =>
        include.some((glob) => matchesGlob(file, glob)) && !exclude.some((glob) => matchesGlob(file, glob))).map(({ name }) => name),
    }));

    expect(files.length).toBeGreaterThan(100);
    expect(runs.filter((run) => run.in.length !== 1 && run.in.join() !== holders.join())).toEqual([]);
  });

  it("gives each group of tests a check that the check of the repository runs", () => {
    const { checks, ...groups } = tasks;

    const contexts = globSync("factory/*/test", { cwd: PACKAGE_ROOT }).sort()
      .map((folder) => (JSON.parse(readFileSync(join(PACKAGE_ROOT, folder, "../package.json"), "utf8")) as { name: string }).name);

    expect(Object.values(groups).map(({ command }) => /--project (\S+)/.exec(command)?.[1]).sort())
      .toEqual(projects.map(({ name }) => name).filter((name) => name !== "factory").sort());

    for (const { name, include, env } of projects.filter(({ env }) => env)) {
      const steps = groups[`check:${name}`]!.command.split(" && ").map((step) => step.split(" ").at(-1)!);
      expect(include.filter((glob) => !steps.some((folder) => glob.startsWith(`${folder}/`))), env!.FACTORY_HOLDER).toEqual([]);
    }

    // `editor-check` runs this script, and its check does not read the manifest.
    expect((JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as { scripts: { check: string } }).scripts.check)
      .toMatch(/^pnpm run typecheck && /);

    expect(contexts.length).toBeGreaterThan(1);
    expect(checks!.dependsOn).toEqual([...Object.keys(groups), ...contexts.map((name) => `${name}#check`)]);
  });

  it("runs its checks at once without the notes the test runner shares between them, which it empties after an installation", () => {
    expect((vitestConfig as { test: { fsModuleCache?: boolean } }).test.fsModuleCache).toBe(false);
  });

  // Decision an-installed-release-voids-no-check.
  it("leaves what installing a release commits out of every kept check, except the one of the whole repository", async () => {
    const script = readFileSync(join(PACKAGE_ROOT, ".github/scripts/install-release.sh"), "utf8");
    const committed = /^git add (.+)$/m.exec(script)![1]!.split(" ").map((path) => (path.includes(".", 1) ? path : `${path}/any/file`));
    const { default: contextConfig } = await import("../../factory/planning/vite.config.ts") as { default: Tasks };

    const patternsOf = ({ cache }: Tasks["run"]["tasks"][string]) =>
      cache!.input.flatMap((input) => (typeof input === "string" ? [input] : "pattern" in input ? [input.pattern] : []));

    const counts = (patterns: string[], path: string) => {
      const read = patterns.filter((pattern) => !pattern.startsWith("!"));

      return (!read.length || read.some((pattern) => matchesGlob(path, pattern)))
        && !patterns.some((pattern) => pattern.startsWith("!") && matchesGlob(path, pattern.slice(1)));
    };

    const { checks: _all, "check:repository": repository, ...groups } = tasks;
    const kept = { ...groups, "the check of a context": contextConfig.run.tasks.check! };

    // The root has a list of its own. The contexts and the check of the schemas also leave out the open changes, which the other ones read.
    const ofContexts = patternsOf(contextConfig.run.tasks.check!).filter((pattern) => !/^!openspec(?:\/changes\/\*\*)?$/.test(pattern));
    for (const [name, task] of Object.entries(groups)) expect(patternsOf(task), name).toEqual(expect.arrayContaining(ofContexts));

    expect(committed.length).toBeGreaterThan(5);
    for (const [name, task] of Object.entries(kept)) expect(committed.filter((path) => counts(patternsOf(task), path)), name).toEqual([]);
    expect(committed.filter((path) => !counts(patternsOf(repository!), path))).toEqual([]);
  });
});
