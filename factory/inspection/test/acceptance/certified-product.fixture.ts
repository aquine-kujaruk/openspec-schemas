import { expect } from "vitest";
import { CertifyStageUseCase } from "../../application/use-cases/certify-stage.use-case.ts";
import { ReviewCertificatesUseCase } from "../../application/use-cases/review-certificates.use-case.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { CertificatePartParams, StageCertificationParams, ZoneParams, ZoneRunParams } from "../../domain/schemas/certificate.schema.ts";
import { BACKEND, TOPOLOGY, isEndToEnd, isZone, zonesOf } from "../unit/domain/product-zones.fixture.ts";
import { InMemoryCertificateRepository } from "./repositories/in-memory-certificate.repository.ts";

export const DOMAIN_FILE = "src/billing/domain/entities/invoice.entity.ts";
export const UNIT_TEST = "src/billing/test/unit/invoice.entity.test.ts";
export const NODE = "another major version of Node";

const OWNERS: [RegExp, string][] = [
  [/^src\/[^/]+\/(?:domain|application|test\/(?:unit|acceptance))\//, "app-domain"],
  [/^src\/[^/]+\/(?:infrastructure|test\/integration)\//, "infrastructure"],
];

/** The infrastructure of billing imports its domain, and every module imports `shared`. */
export const partOf = ({ subject, workstream }: ZoneParams, file: string): CertificatePartParams | undefined => {
  if (file === "pnpm-lock.yaml") return "packages";
  if (file === "apm.lock.yaml") return "rules";
  if (file === NODE) return "settings";
  if (!file.startsWith("src/")) return undefined;
  if (!subject.module) return "files";

  const module = file.split("/")[1];
  const owner = OWNERS.find(([path]) => path.test(file))?.[1];
  if (module === subject.module && (owner === workstream || workstream === "modules")) return "files";
  if (module === "shared") return "reached";

  return subject.module === "billing" && workstream === "infrastructure" && file.includes("/billing/domain/") ? "reached" : undefined;
};

/** A run in which everything passes, with one test of each kind that is listed. */
export const passing = ({ subject, kinds, rules, wholeChecks }: ZoneParams): ZoneRunParams => ({
  passed: [
    ...(rules || wholeChecks ? [{ check: "rules", count: 3 }] : []),
    ...kinds.map((kind) => kind === "acceptance" || kind === "e2e"
      ? { check: kind, count: 1, tests: [{ file: `src/${subject.module ?? "product"}/test/${kind}/walk.test.ts`, group: "It works", title: `${subject.name} works` }] }
      : { check: kind, count: 2 }),
  ],
  failed: [], findings: [],
});

export const failing = (zone: ZoneParams, finding: string): ZoneRunParams => ({ passed: [], failed: [{ file: finding, group: "", title: finding }], findings: [`${zone.subject.name}: ${finding}`] });

/** What was run, as the scenarios tell it: the rules and the tests of each workstream, then what is proved over the whole product. */
const toldRuns = (runs: ZoneParams[]): { runs: string; modules: string[] } => {
  const inModules = runs.filter(({ subject }) => subject.module);
  const modules = [...new Set(inModules.map(({ subject }) => subject.module!))];

  const parts = [...new Set(inModules.map(({ workstream }) => workstream!))].map((workstream) => {
    const kinds = inModules.find((zone) => zone.workstream === workstream)!.kinds;

    return `the rules of ${workstream}${kinds.length ? ` and the ${kinds.join(" and ")} tests` : ""}`;
  });

  if (runs.some(isZone("modules"))) parts.push("the rules across modules");
  if (runs.some(isEndToEnd)) parts.push("the end-to-end tests");
  if (runs.some(({ wholeChecks }) => wholeChecks)) parts.push("the whole-product checks");

  return { runs: parts.join(" and ") || "nothing", modules };
};

/** The runs are the ones a row tells, in the modules it names when it names them. */
export const expectRuns = (repository: InMemoryCertificateRepository, expected: string): void => {
  const { runs, modules } = toldRuns(repository.runs);
  const [, told, named] = /^(.*?)(?:,? (?:in|of) (billing(?: and orders)?))?$/.exec(expected)!;
  expect(runs).toBe(told);
  if (named) expect(modules).toEqual(named.split(" and "));
};

/** The one commit a row tells, or that there is none. */
export const expectCommit = (repository: InMemoryCertificateRepository, expected: string): void => {
  const [commit, detail] = expected.split(", ");

  if (commit === "no new commit") {
    expect(repository.commits).toEqual([]);

    return;
  }

  expect(repository.commits).toHaveLength(1);
  const { closing, files } = repository.commits[0]!;
  const modules = [...new Set(closing.attests.map(({ subject }) => subject.module))];
  const phase = /^the closing commit of phase (\d+)$/.exec(commit!)?.[1];

  expect(closing.closes?.phase).toBe(phase === undefined ? undefined : Number(phase));

  const details: Record<string, () => void> = {
    "naming both modules": () => expect(modules).toEqual(["billing", "orders"]),
    "naming billing": () => expect(modules).toEqual(["billing"]),
    "holding that file": () => expect(files).toEqual([DOMAIN_FILE]),
    "with no file": () => expect(files).toEqual([]),
    "naming what it ran": () => expect([files, closing.attests.map(({ subject }) => subject)]).toEqual([[], repository.runs.map(({ subject }) => subject)]),
  };

  if (!detail) return;
  expect(Object.keys(details)).toContain(detail);
  details[detail]!();
};

/** A plan with a phase per workstream, the ones of `pending` with a task left. */
export const planOf = (workstreams: string[], pending: number[] = []): string => ["# Orders", "## Phases", ...workstreams.map((workstream, index) =>
  `### Phase ${index + 1}: Part ${index + 1}\n\n- [${pending.includes(index + 1) ? " " : "x"}] ${workstream}: write \`Order\``)].join("\n\n");

/** A product of the modules billing and orders, with a change that has a phase per workstream. */
export const seedProduct = (repository: InMemoryCertificateRepository, { change, workstreams = [], pending, started, modules = ["billing", "orders"] }: {
  change?: string; workstreams?: string[]; pending?: number[]; started?: number; modules?: string[];
} = {}): ZoneParams[] => {
  const zones = zonesOf(BACKEND, modules);

  repository.seed({
    zones, partOf, runOf: passing,
    ...(change ? { changes: { [change]: { plan: planOf(workstreams, pending), topology: TOPOLOGY, started } } } : {}),
  });

  return zones;
};

/** The certification of a phase, or of the whole change, over what a repository holds. */
export const certifyOver = async (repository: InMemoryCertificateRepository, change: string, phase?: number): Promise<StageCertificationParams> => {
  const certification = await new CertifyStageUseCase(repository, new ReviewCertificatesUseCase(repository)).execute(change, phase);
  if (typeof certification.refused === "string") throw new QualityException(certification.refused);

  return certification as StageCertificationParams;
};
