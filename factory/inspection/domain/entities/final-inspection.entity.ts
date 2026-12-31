import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";

import {
  FinalInspectionSchema,
  type FinalInspectionParams,
  type GaugeReportParams,
  type LineRunParams,
  type WorkstreamParams,
} from "../schemas/inspect-work-order.schema.ts";

import type { CertificateSubjectParams, StageCertificationParams, ZoneReadingParams } from "../schemas/certificate.schema.ts";
import type { CheckFailureParams, EvidenceParams } from "../schemas/quality-certificate.schema.ts";
import type { TaskProofParams } from "../schemas/task-proof.schema.ts";
import { ClosingCommitValueObject } from "../value-objects/closing-commit.value-object.ts";
import { GaugeValueObject } from "../value-objects/gauge.value-object.ts";
import { ScenarioResultValueObject } from "../value-objects/scenario-result.value-object.ts";
import { TaskProofValueObject } from "../value-objects/task-proof.value-object.ts";

type EndToEndRun = EvidenceParams["e2e"][number];

/** A file a task names: no spaces, no placeholder, and a known extension or a folder ending in "/". */
const NAMED_PATH = /^[^\s<>*$…]+$/;
const KNOWN_EXTENSION = /\.(?:tsx?|jsx?|mts|cts|json|ya?ml|md|sh|feature|html|css)$/;

/** A named file: a name before its extension, so a bare `.html` or a folder is not one. */
const FILE_NAME = /(?:^|\/)[^/.][^/]*\.[A-Za-z0-9]+$/;

/** What the repository tells about the paths the ticked tasks name. */
type PathFacts = { changed: string[] | undefined; known: string[] | undefined; ignored: string[]; present: string[] };

/** A path that starts with `/`, `~` or `../` leaves the repository, so no branch can show it changed. */
const OUTSIDE_REPOSITORY = /^(?:[/~]|\.\.\/)/;

/** An acceptance test of a module, which the certification of its zone lists. */
const OF_A_MODULE = /(?:^|\/)test\/acceptance\//;

/** A task that says it deletes or removes what it names. */
const DELETES = /\b(?:delete[sd]?|remove[sd]?)\b/i;

/** A task that checks or reads, and may change nothing. */
const UNCHANGED_TAG = /@unchanged\s*$/;

export class FinalInspectionEntity {
  readonly name!: string;
  readonly repository!: boolean;
  readonly drawings!: FinalInspectionParams["drawings"];
  readonly workstreams!: WorkstreamParams[];
  readonly procedures!: FinalInspectionParams["procedures"];
  readonly tickedTasks!: { text: string; workstream?: string; root?: string }[];

  constructor(props: FinalInspectionParams) {
    validateSchema(this, FinalInspectionSchema, props);
  }

  static filesNamedIn(output: string): string[] {
    return [...new Set(output.match(/[\w@.\/-]+\.(?:tsx?|jsx?|mts|cts)\b/g) ?? [])];
  }

  static pathsNamedIn(task: string): string[] {
    return [...new Set([...task.matchAll(/`([^`\n]+)`/g)]
      .map((match) => match[1]!.trim())
      .filter((named) => named !== "@unchanged")
      .filter((named) => NAMED_PATH.test(named) && (KNOWN_EXTENSION.test(named) || named.endsWith("/")))
      .map((named) => named.replace(/\/$/, ""))
      .filter(Boolean))];
  }

  /** Every file path the ticked tasks name, for the repository to look up. */
  get namedPaths(): string[] {
    return [...new Set(this.tickedTasks.flatMap(({ text }) => FinalInspectionEntity.pathsNamedIn(text)))];
  }

  taskProofs({ changed, known, ignored, present }: PathFacts): TaskProofParams[] {
    if (!changed) return [];

    const candidates = [...new Set([...(known ?? []), ...changed])];

    return this.tickedTasks.flatMap(({ text, workstream, root }) => {
      // A path written from inside a product is only of the product the task builds.
      const holds = (path: string) => !root || root === "." || path.startsWith(`${root}/`);

      const matches = (named: string, path: string) =>
        path === named || path.startsWith(`${named}/`) || (path.endsWith(`/${named}`) && holds(path));

      const touched = (named: string) => changed.some((path) => matches(named, path));

      const paths = FinalInspectionEntity.pathsNamedIn(text)
        .filter((named) => FILE_NAME.test(named) || candidates.some((path) => matches(named, path)));

      if (!paths.length) return [];

      const deletes = DELETES.test(text);

      const exempt = (named: string) =>
        OUTSIDE_REPOSITORY.test(named) || ignored.includes(named) || (deletes && !present.includes(named));

      const proved = UNCHANGED_TAG.test(text) || paths.some(touched) || paths.every(exempt);

      return [{ task: text, workstream, paths, unchanged: proved ? [] : paths.filter((named) => !exempt(named)) }];
    });
  }

  get builds(): boolean {
    return this.workstreams.length > 0;
  }

  /** The change builds several products, so each of its workstreams goes after the name of its own. */
  private get crosses(): boolean {
    return this.workstreams.some(({ id }) => WorkCenterValueObject.named(id).line !== undefined);
  }

  /** The workstream that proves a spec: the one with acceptance tests, of the product its path starts with when the change builds several. */
  proverOf(spec: string): string {
    const provers = this.workstreams.filter(({ tests }) => tests.includes("acceptance"))
      .map(({ id }) => WorkCenterValueObject.named(id))
      .filter(({ line }) => !line || spec.startsWith(`${line}/`));

    return provers[0]?.id ?? this.name;
  }

  /** The tests that are run apart: the suites a repository keeps for specs whose tests belong to no module, and every one of a change that builds nothing. */
  suites(): string[] {
    const files = this.inspected().flatMap(({ gauge }) => gauge ? [gauge.file] : []);
    if (!this.builds) return files;

    return this.repository ? files.filter((file) => !OF_A_MODULE.test(file.replaceAll("\\", "/"))) : [];
  }

  /** Every zone of a certification once, though two phases build its workstream. */
  private static zonesOf({ phases, unowned }: StageCertificationParams): ZoneReadingParams[] {
    const zones = [...phases.flatMap((phase) => phase.zones), ...unowned];

    return [...new Map(zones.map((zone) => [ClosingCommitValueObject.keyOf(zone.subject), zone])).values()];
  }

  /** The acceptance tests a certification lists, by their file: the ones a commit attests or a run just passed, and the ones that failed. */
  static testsOf(certification: StageCertificationParams): GaugeReportParams {
    const files = new Map<string, GaugeReportParams[number]["assertions"]>();

    for (const { kinds, passed, failed } of this.zonesOf(certification)) {
      if (!kinds.includes("acceptance")) continue;
      const proved = passed.filter(({ check }) => check === "acceptance").flatMap(({ tests }) => tests ?? []);

      for (const [tests, holds] of [[proved, true], [failed, false]] as const)
        for (const { file, group, title } of tests)
          files.set(file, [...(files.get(file) ?? []), { requirement: group, scenario: title, passed: holds }]);
    }

    return [...files].map(([name, assertions]) => ({ name, assertions }));
  }

  scenarioResults(ran: GaugeReportParams, proved: string[] = []): ScenarioResultValueObject[] {
    return this.inspected().flatMap(({ spec, gauge, expected }) => {
      const file = gauge?.file.replaceAll("\\", "/");
      const tests = file ? FinalInspectionEntity.assertionsOf(file, ran) : undefined;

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

  private workstreamOf({ product, name }: CertificateSubjectParams): string {
    return new WorkCenterValueObject({ line: this.crosses ? product : undefined, workstream: name }).id;
  }

  /** The zones a certification found failing, told apart by who answers for them: their workstream, or whoever owns the files a check of the whole product names. */
  failingZones(certification: StageCertificationParams): { failures: CheckFailureParams[]; whole: LineRunParams[] } {
    // An end-to-end test that failed is told by itself; a run with none never started, and only its findings say why.
    const failed = FinalInspectionEntity.zonesOf(certification).filter(({ state, kinds, failed: tests }) => state === "failed" && !(kinds.includes("e2e") && tests.length));
    const own = failed.filter(({ wholeChecks }) => !wholeChecks).map((zone) => ({ ...zone, workstream: this.workstreamOf(zone.subject) }));

    return {
      failures: [...new Set(own.map(({ workstream }) => workstream))].map((workstream) => {
        const zones = own.filter((zone) => zone.workstream === workstream);

        return { workstream, output: zones.flatMap(({ findings }) => findings).join("\n"), file: zones.flatMap((zone) => zone.failed)[0]?.file };
      }),
      whole: failed.filter(({ wholeChecks }) => wholeChecks).map(({ subject, findings }) => ({ line: subject.product, status: 1, output: findings.join("\n") })),
    };
  }

  /** What leaves a change uncertified though none of its checks fails. */
  uncertified({ phases, refused, certified }: StageCertificationParams): CheckFailureParams[] {
    if (certified) return [];

    const open = phases.filter((phase) => !phase.certified).map(({ number }) => `phase ${number} is not certified: certify it with pnpm exec factory stage certify ${this.name} ${number}`);
    const output = [...refused, ...open].join("\n") || "what no phase of the change builds is not certified";

    return [{ workstream: this.name, output }];
  }

  /** One failure per product whose generated tests are stale, on its first workstream. */
  freshnessFailures(fresh: LineRunParams[]): CheckFailureParams[] {
    return fresh.filter(({ status }) => status !== 0).map(({ line, output }) => ({
      workstream: this.workstreams.find(({ id }) => !line || (WorkCenterValueObject.named(id).line ?? line) === line)?.id ?? line ?? "generated tests",
      output: `the generated tests are not fresh:\n${output}`,
    }));
  }

  /** Each scenario no passing test proves, on the workstream that proves its spec. */
  scenarioFailures(results: ScenarioResultValueObject[]): CheckFailureParams[] {
    return results.filter(({ result }) => result !== "passed").map(({ spec, scenario, result }) => ({
      workstream: this.proverOf(spec), output: `${spec}: ${scenario || "no generated test ran"} ${result}`, file: this.drawings.find((drawing) => drawing.spec === spec)?.gauge,
    }));
  }

  /** Each ticked task that changed nothing it names, on the workstream it names or on the change. */
  taskFailures(proofs: TaskProofParams[]): CheckFailureParams[] {
    return proofs.filter((proof) => !new TaskProofValueObject(proof).proved).map(({ task, workstream, unchanged }) => ({
      workstream: workstream ?? this.name, file: unchanged[0],
      output: `the ticked task "${task}" names ${unchanged.map((path) => `\`${path}\``).join(", ")}, which did not change on the branch: do the task or correct the plan through feedback`,
    }));
  }

  /** The failure of a check of the product or of its modules on each workstream that owns a file it names, or on the product when none does. */
  wholeFailures(owners: { workstream: string; file: string }[], { line, output }: LineRunParams): CheckFailureParams[] {
    const product = this.crosses ? line : undefined;
    if (!owners.length) return [{ workstream: product ?? this.name, output }];

    return owners.filter(({ workstream }, index) => owners.findIndex((owner) => owner.workstream === workstream) === index).map((owner) => ({ ...owner, output }));
  }

  /** The first phase that answers for a workstream, as a certification tells its parts. */
  phaseOf(workstream: string, certification: StageCertificationParams | undefined): number | undefined {
    return certification?.phases.find(({ zones }) => zones.some(({ subject }) => this.workstreamOf(subject) === workstream))?.number;
  }

  /** Each end-to-end test of the products the change builds, with its result. */
  static endToEndOf(certification: StageCertificationParams): EndToEndRun[] {
    return this.zonesOf(certification).filter(({ kinds }) => kinds.includes("e2e")).flatMap(({ passed, failed, findings }): EndToEndRun[] => [
      ...passed.flatMap(({ tests = [] }) => tests.map(({ title }) => ({ test: title, result: "passed" as const }))),
      ...failed.map(({ title }) => ({ test: title, result: "failed" as const, output: findings.find((finding) => finding.includes(title)) ?? findings.join("\n") })),
    ]);
  }

  endToEndFailures(e2e: EndToEndRun[]): CheckFailureParams[] {
    return e2e.filter(({ result }) => result === "failed")
      .map(({ test, output }) => ({ workstream: this.name, output: output || `the end-to-end test ${test} fails` }));
  }

  /** What the run says of `file`: of the paths that end in it, the shortest, since a product's folder may be the end of another's. */
  private static assertionsOf(file: string, ran: GaugeReportParams): GaugeReportParams[number]["assertions"] | undefined {
    const [closest] = ran
      .filter(({ name }) => ("/" + name.replaceAll("\\", "/")).endsWith("/" + file))
      .sort((first, second) => first.name.length - second.name.length);

    return closest?.assertions;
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
