import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";

import {
  FinalInspectionSchema,
  type FinalInspectionParams,
  type GaugeReportParams,
  type ResourceRunParams,
  type WorkstreamParams,
} from "../schemas/inspect-work-order.schema.ts";

import type { CheckFailureParams, ProcedureEvidenceParams, QualityCertificateParams } from "../schemas/quality-certificate.schema.ts";
import type { TaskKindParams, TaskProofParams } from "../schemas/task-proof.schema.ts";
import { GaugeValueObject } from "../value-objects/gauge.value-object.ts";
import { ScenarioResultValueObject } from "../value-objects/scenario-result.value-object.ts";

type EndToEndRun = NonNullable<QualityCertificateParams["e2e"]>[number];

/** A file a task names: no spaces, no placeholder, and a known extension or a folder ending in "/". */
const NAMED_PATH = /^[^\s<>*$…]+$/;
const KNOWN_EXTENSION = /\.(?:tsx?|jsx?|mts|cts|json|ya?ml|md|sh|feature|html|css)$/;

/** A named file: a name before its extension, so a bare `.html` or a folder is not one. */
const FILE_NAME = /(?:^|\/)[^/.][^/]*\.[A-Za-z0-9]+$/;

/** What the repository tells about the paths the ticked tasks name. */
type PathFacts = { changed: string[] | undefined; known: string[] | undefined; ignored: string[]; present: string[] };

/** A path that starts with `/`, `~` or `../` leaves the repository, so no branch can show it changed. */
const OUTSIDE_REPOSITORY = /^(?:[/~]|\.\.\/)/;

/** A task that says it deletes or removes what it names. */
const DELETES = /\b(?:delete[sd]?|remove[sd]?)\b/i;

/** A task that checks or reads, and may change nothing. */
const UNCHANGED_TAG = /@unchanged\s*$/;

/** A command verify may run: it starts with a known tool, possibly after environment assignments. */
const TASK_COMMAND = /^(?:[A-Za-z_]\w*=(?:"[^"]*"|'[^']*'|\S)*\s+)*(?:pnpm|node|npx|git|apm)(?:\s|$)/;

/** The runs of the commands the ticked tasks name, by command. */
type CommandRuns = Record<string, ResourceRunParams>;

export class FinalInspectionEntity {
  readonly name!: string;
  readonly repository!: boolean;
  readonly drawings!: FinalInspectionParams["drawings"];
  readonly workstreams!: WorkstreamParams[];
  readonly procedures!: FinalInspectionParams["procedures"];
  readonly platform!: string;
  readonly review!: FinalInspectionParams["review"];
  readonly tickedTasks!: { text: string; workstream?: string }[];

  constructor(props: FinalInspectionParams) {
    validateSchema(this, FinalInspectionSchema, props);
  }

  static filesNamedIn(output: string): string[] {
    return [...new Set(output.match(/[\w@.\/-]+\.(?:tsx?|jsx?|mts|cts)\b/g) ?? [])];
  }

  static incompleteReview(failure: unknown): QualityCertificateParams["review"] {
    return {
      state: "incomplete", warnings: [],
      note: `the review could not run: ${failure instanceof Error ? failure.message : String(failure)}`,
    };
  }

  static pathsNamedIn(task: string): string[] {
    return [...new Set([...task.matchAll(/`([^`\n]+)`/g)]
      .map((match) => match[1]!.trim())
      .filter((named) => named !== "@unchanged")
      .filter((named) => NAMED_PATH.test(named) && (KNOWN_EXTENSION.test(named) || named.endsWith("/")))
      .map((named) => named.replace(/\/$/, ""))
      .filter(Boolean))];
  }

  /** The first command a task names in backticks, when it names one verify may run. */
  static commandNamedIn(task: string): string | undefined {
    return [...task.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]!.trim()).find((named) => TASK_COMMAND.test(named));
  }

  /** Every file path the ticked tasks name, for the repository to look up. */
  get namedPaths(): string[] {
    return [...new Set(this.tickedTasks.flatMap(({ text }) => FinalInspectionEntity.pathsNamedIn(text)))];
  }

  /** The commands verify runs to prove the ticked checks and artifacts, each once. */
  commandsToRun(facts: PathFacts): string[] {
    return [...new Set(this.sortedTasks(facts).flatMap(({ kind, command }) => kind !== "change" && command ? [command] : []))];
  }

  taskProofs(facts: PathFacts, runs: CommandRuns = {}): TaskProofParams[] {
    const touched = (named: string) => (facts.changed ?? []).some((path) => FinalInspectionEntity.matches(named, path));

    return this.sortedTasks(facts).map(({ text, workstream, kind, paths, command }): TaskProofParams => {
      const proof = { task: text, workstream, kind, paths };

      if (kind === "change")
        return paths.some(touched) ? proof : { ...proof, missing: `names ${FinalInspectionEntity.quoted(paths)}, none of which changed on the branch` };

      if (!command)
        return { ...proof, missing: kind === "check"
          ? "names no command verify can run to prove it"
          : `names ${FinalInspectionEntity.quoted(paths)}, which the branch cannot show, and no command verify can run to prove it` };

      const exit = runs[command]?.status ?? null;

      return exit === 0
        ? { ...proof, command, exit }
        : { ...proof, command, exit, missing: `names \`${command}\`, which exited ${exit ?? "without a status"}` };
    });
  }

  private sortedTasks({ changed, known, ignored, present }: PathFacts) {
    if (!changed) return [];

    const candidates = [...new Set([...(known ?? []), ...changed])];

    return this.tickedTasks.flatMap(({ text, workstream }) => {
      const paths = FinalInspectionEntity.pathsNamedIn(text)
        .filter((named) => FILE_NAME.test(named) || candidates.some((path) => FinalInspectionEntity.matches(named, path)));

      if (!paths.length) return [];

      const deletes = DELETES.test(text);

      const touched = (named: string) => changed.some((path) => FinalInspectionEntity.matches(named, path));

      const unseen = (named: string) => !touched(named) && (
        OUTSIDE_REPOSITORY.test(named) || ignored.includes(named) || (deletes && !present.includes(named)));

      const kind: TaskKindParams = UNCHANGED_TAG.test(text) ? "check" : paths.every(unseen) ? "artifact" : "change";

      return [{ text, workstream, kind, paths, command: FinalInspectionEntity.commandNamedIn(text) }];
    });
  }

  private static matches(named: string, path: string): boolean {
    return path === named || path.startsWith(`${named}/`) || path.endsWith(`/${named}`);
  }

  private static quoted(paths: string[]): string {
    return paths.map((path) => `\`${path}\``).join(", ");
  }

  get builds(): boolean {
    return this.workstreams.length > 0;
  }

  get runsEndToEnd(): boolean {
    return this.builds && this.platform === "web";
  }

  get prover(): string {
    return this.workstreams.find(({ tests }) => tests.includes("acceptance"))?.id ?? this.name;
  }

  gauges(): GaugeValueObject[] {
    return this.inspected().flatMap(({ gauge }) => gauge ? [gauge] : []);
  }

  scenarioResults(ran: GaugeReportParams, proved: string[] = []): ScenarioResultValueObject[] {
    return this.inspected().flatMap(({ spec, gauge, expected }) => {
      const file = gauge?.file.replaceAll("\\", "/");
      const tests = file ? ran.find(({ name }) => ("/" + name.replaceAll("\\", "/")).endsWith("/" + file))?.assertions : undefined;

      const result = (requirement: string, scenario: string, outcome: "passed" | "failed" | "missing") =>
        new ScenarioResultValueObject({ spec, requirement, scenario, result: outcome });

      if (expected?.length) {
        const remaining = [...(tests ?? [])];

        const matches = expected.map(({ requirement, scenario }) => {
          const index = remaining.findIndex((test) => test.requirement === requirement && test.scenario === scenario);
          const run = index < 0 ? undefined : remaining.splice(index, 1)[0];

          return result(requirement, scenario, run ? (run.passed ? "passed" : "failed") : "missing");
        });

        return matches.concat(remaining.filter((test) => !test.passed).map(({ requirement, scenario }) => result(requirement, scenario, "failed")));
      }

      if (!tests?.length || expected) {
        const byPerson = this.repository && !gauge && proved.includes(spec);

        return [new ScenarioResultValueObject({
          spec, requirement: "", scenario: "",
          result: byPerson ? "passed" : "missing",
          ...(byPerson ? { vouchedBy: "the person" as const } : {}),
        })];
      }

      return tests.map(({ requirement, scenario, passed }) => result(requirement, scenario, passed ? "passed" : "failed"));
    });
  }

  nextWorkstream(done: Set<string>): WorkstreamParams | undefined {
    return this.workstreams.find(({ id, upstream }) => !done.has(id) && upstream.every((dependency) => done.has(dependency)));
  }

  blocked(workstream: WorkstreamParams, failed: Set<string>): boolean {
    return workstream.upstream.some((dependency) => failed.has(dependency));
  }

  testKinds(workstream: WorkstreamParams): Array<Exclude<WorkstreamParams["tests"][number], "acceptance">> {
    return workstream.tests.filter((kind) => kind !== "acceptance");
  }

  brokenRun(check: ResourceRunParams, tests: ResourceRunParams[]): ResourceRunParams | undefined {
    return check.status !== 0 ? check : tests.find(({ status }) => status !== 0);
  }

  freshnessFailures(fresh: ResourceRunParams, failing: CheckFailureParams[]): CheckFailureParams[] {
    if (fresh.status === 0 || failing.length) return [];

    return [{
      workstream: this.workstreams[0]?.id ?? "generated tests",
      output: `the generated tests are not fresh:\n${fresh.output}`,
    }];
  }

  wholeFailures(owners: string[], output: string): CheckFailureParams[] {
    return (owners.length ? owners : [this.name]).map((workstream) => ({ workstream, output }));
  }

  endToEndFailures(e2e: EndToEndRun[]): CheckFailureParams[] {
    return e2e.filter(({ result }) => result === "failed")
      .map(({ test, output }) => ({ workstream: this.name, output: output ?? `the end-to-end test ${test} fails` }));
  }

  skippedReview(): QualityCertificateParams["review"] | undefined {
    const { hasRubric, keyVariable, configured } = this.review;
    if (!hasRubric) return { state: "skipped", warnings: [], note: "the schema this project is checked with has no rubric" };
    if (!configured) return { state: "skipped", warnings: [], note: `the project configures no ${keyVariable}` };

    return undefined;
  }

  procedureEvidence(outcomes: Record<string, "passed" | "failed"> = {}): ProcedureEvidenceParams[] {
    return this.procedures.flatMap(({ slug, environments, declined }) =>
      environments.map((env): ProcedureEvidenceParams => {
        if (env !== "local" && env !== "sandbox") return { slug, env, treatment: "reviewed only" };

        const outcome = outcomes[`${slug}@${env}`];
        if (outcome) return { slug, env, treatment: "executed", outcome };

        return { slug, env, treatment: declined ? "declined" : "not executed" };
      }),
    );
  }

  private inspected() {
    return this.drawings
      .filter(({ text }) => !FinalInspectionEntity.removalOnly(text))
      .map(({ spec, gauge, expected }) => ({ spec, expected, gauge: gauge ? new GaugeValueObject({ drawing: spec, file: gauge }) : undefined }));
  }

  private static removalOnly(text: string): boolean {
    let fence: string | undefined;
    let removes = false;

    for (const line of text.replace(/<!--[^]*?-->/g, "").split("\n")) {
      const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];

      if (fence) {
        if (marker?.startsWith(fence) && line.trim() === marker) fence = undefined;
        continue;
      }

      if (marker) {
        fence = marker;
        continue;
      }

      const operation = /^ {0,3}##[ \t]+(ADDED|MODIFIED|REMOVED|RENAMED)[ \t]+Requirements(?:[ \t]+#+)?\s*$/i
        .exec(line)?.[1]?.toUpperCase();

      if (operation === "REMOVED") removes = true;
      else if (operation) return false;
    }

    return removes;
  }
}
