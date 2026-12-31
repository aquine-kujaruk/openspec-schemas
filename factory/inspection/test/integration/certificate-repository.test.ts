import { describe, expect, it } from "vitest";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { CertificatePartParams, ZoneParams } from "../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import type { ProductPlaceResponse } from "../../infrastructure/adapter-interfaces/product-place.adapter-interface.ts";
import { CertificateRepositoryImplementation } from "../../infrastructure/repository-implementations/certificate.repository-implementation.ts";
import { InMemoryClosingCommitAdapter } from "./adapters/in-memory-closing-commit.adapter.ts";
import { InMemoryProductPlaceAdapter } from "./adapters/in-memory-product-place.adapter.ts";
import { InMemoryZoneRunAdapter } from "./adapters/in-memory-zone-run.adapter.ts";

const ENTITY = "src/billing/domain/invoice.ts";
const SHARED = "src/shared/domain/money.ts";
const ADAPTER = "src/billing/adapters/invoice.ts";
const LOCKFILE = "pnpm-lock.yaml";

const PLACE: ProductPlaceResponse = {
  product: undefined,
  workstreams: [
    { id: "app-domain", tests: ["acceptance", "unit"], acrossModules: false, patterns: ["src/*/domain/**"] },
    { id: "adapters", tests: [], acrossModules: false, patterns: ["src/*/adapters/**"] },
    { id: "backend-framework", tests: ["e2e"], acrossModules: false, patterns: ["src/*/framework/**"] },
    { id: "modules", tests: ["integration"], acrossModules: true, patterns: [] },
  ],
  modules: [{ name: "billing", folders: ["src/billing"] }, { name: "shared", folders: ["src/shared"] }],
  files: ["**"], leftOut: ["*.md", "package.json", LOCKFILE],
  rules: ["schemas/**"], packages: [LOCKFILE], manifests: ["package.json"], settings: ["tsconfig.json"], ownRelease: undefined,
};

const IMPORTS = { [ENTITY]: [SHARED], [SHARED]: [], [ADAPTER]: [ENTITY], "src/shared/domain/unread.ts": [] };
const FILES = { ...Object.fromEntries(Object.keys(IMPORTS).map((path) => [path, "1"])), [LOCKFILE]: "zod: 4\nfactory-9: 1", "package.json": "{}", "tsconfig.json": "{}", "README.md": "1" };

type Given = { place?: Partial<ProductPlaceResponse>; imports?: Record<string, string[]> };

/** A product of two modules, one importing a file of `shared`, with nothing committed yet. */
const product = async ({ place = {}, imports = IMPORTS }: Given = {}) => {
  const git = new InMemoryClosingCommitAdapter();
  git.write(FILES);
  const runs = new InMemoryZoneRunAdapter();
  // Each reading is of another run of the command, so it starts with nothing read.
  const open = () => new CertificateRepositoryImplementation(git, new InMemoryProductPlaceAdapter({ ...PLACE, ...place }, imports), runs);
  const zones = await open().zonesOf([undefined]);
  const zoneOf = (name: string, module?: string) => zones.find(({ subject }) => subject.name === name && subject.module === module)!;

  const read = async (zone: ZoneParams, kind: "attestedOf" | "rememberedOf" = "attestedOf") => {
    const repository = open();
    await repository.zonesOf([undefined]);

    return repository[kind](zone);
  };

  const attest = async (...attested: ZoneParams[]) => {
    const repository = open();
    await repository.zonesOf([undefined]);

    return repository.commitClosing({ attests: attested.map(({ subject }) => ({ subject, passed: [{ check: "rules", count: 1 }] })) });
  };

  return { git, runs, open, zones, zoneOf, read, attest };
};

it("makes a zone of each workstream in each module, and one of what is proved once over the product", async () => {
  const { zones } = await product();

  expect(zones.map((zone) => [ClosingCommitValueObject.nameOf(zone.subject), zone.rules, zone.kinds.join(" "), zone.wholeChecks])).toEqual([
    ["app-domain of billing", true, "acceptance unit", false], ["app-domain of shared", true, "acceptance unit", false],
    ["adapters of billing", true, "", false], ["adapters of shared", true, "", false],
    ["backend-framework of billing", true, "", false], ["backend-framework of shared", true, "", false], ["backend-framework", false, "e2e", false],
    ["modules", true, "integration", false], ["whole", false, "", true],
  ]);
});

describe("what makes a subject stale", () => {
  const rows: { event: string; change: Record<string, string | undefined>; domain: CertificatePartParams[]; whole: CertificatePartParams[] }[] = [
    { event: "a file of its own changes", change: { [ENTITY]: "2" }, domain: ["files"], whole: ["files"] },
    { event: "a file of its own is new", change: { "src/billing/domain/refund.ts": "1" }, domain: ["files"], whole: ["files"] },
    { event: "a file of its own is deleted", change: { [ENTITY]: undefined }, domain: ["files"], whole: ["files"] },
    { event: "a file no workstream owns changes in its module", change: { "src/billing/index.ts": "1" }, domain: ["files"], whole: ["files"] },
    { event: "a file it reaches changes", change: { [SHARED]: "2" }, domain: ["reached"], whole: ["files"] },
    { event: "a file of another workstream changes", change: { [ADAPTER]: "2" }, domain: [], whole: ["files"] },
    { event: "a file of another module it does not reach changes", change: { "src/shared/domain/unread.ts": "2" }, domain: [], whole: ["files"] },
    { event: "a rule of the working tree changes", change: { "schemas/rules.ts": "2" }, domain: ["rules"], whole: ["files", "rules"] },
    { event: "a package changes", change: { [LOCKFILE]: "zod: 5" }, domain: ["packages"], whole: ["packages"] },
    { event: "a manifest changes", change: { "package.json": "{ }" }, domain: [], whole: ["packages"] },
    { event: "a setting changes", change: { "tsconfig.json": "{ }" }, domain: ["settings"], whole: ["files", "settings"] },
    { event: "a document changes", change: { "README.md": "2" }, domain: [], whole: [] },
  ];

  it.each(rows)("reads that $event", async ({ change, domain, whole }) => {
    const { git, zoneOf, read, attest } = await product();
    await attest(zoneOf("app-domain", "billing"), zoneOf("whole"));
    git.write(change);

    expect((await read(zoneOf("app-domain", "billing")))?.moved).toEqual(domain);
    expect((await read(zoneOf("whole")))?.moved).toEqual(whole);
  });

  it.each([
    { event: "another release of the rules", release: { rules: "10.0.0" }, moved: ["rules"] },
    { event: "another major version of Node", release: { node: "26" }, moved: ["settings"] },
  ])("reads $event", async ({ release, moved }) => {
    const { git, zoneOf, read, attest } = await product();
    await attest(zoneOf("app-domain", "billing"));
    git.runsWith(release);

    expect((await read(zoneOf("app-domain", "billing")))?.moved).toEqual(moved);
  });

  it("does not count the release a repository installs of itself", async () => {
    const { git, zoneOf, read, attest } = await product({ place: { ownRelease: "factory-" } });
    await attest(zoneOf("app-domain", "billing"));
    git.runsWith({ rules: "10.0.0" });
    git.write({ [LOCKFILE]: "zod: 4\nfactory-10: 1" });
    expect((await read(zoneOf("app-domain", "billing")))?.moved).toEqual([]);

    git.write({ [LOCKFILE]: "zod: 5\nfactory-10: 1" });
    expect((await read(zoneOf("app-domain", "billing")))?.moved).toEqual(["packages"]);
  });

  it("holds again once the files are as they were", async () => {
    const { git, zoneOf, read, attest } = await product();
    await attest(zoneOf("app-domain", "billing"));
    git.write({ [ENTITY]: "2" });
    await attest(zoneOf("adapters", "billing"));
    git.write({ [ENTITY]: "1" });

    expect(await read(zoneOf("app-domain", "billing"))).toMatchObject({ commit: "commit-1", moved: [] });
  });
});

describe("a closing commit", () => {
  it("is written over what is uncommitted and read back", async () => {
    const { git, open, zoneOf, read } = await product();
    const zone = zoneOf("app-domain", "billing");
    const repository = open();
    await repository.zonesOf([undefined]);
    expect(await repository.holdsUncommitted()).toBe(true);
    const passed = [{ check: "rules", count: 3 }];

    expect(await repository.commitClosing({ closes: { change: "add-invoices", phase: 1, title: "Pay" }, attests: [{ subject: zone.subject, passed }] })).toEqual({ commit: "commit-1" });
    expect(git.commits[0]!.files.sort()).toEqual(Object.keys(FILES).sort());
    expect(await repository.holdsUncommitted()).toBe(false);
    expect(await repository.closingsOf("add-invoices")).toEqual({ 1: "commit-1" });
    expect(await repository.closingsOf("add-orders")).toEqual({});
    expect(await read(zone)).toEqual({ commit: "commit-1", passed, moved: [] });
    expect(await read(zoneOf("app-domain", "shared"))).toBeUndefined();
  });

  it("is refused with a file the commit guard refuses", async () => {
    const { git, zoneOf, attest } = await product();
    git.refuse(ENTITY);

    expect(await attest(zoneOf("whole"))).toEqual({ refused: [`${ENTITY} has no place`] });
    expect(git.commits).toEqual([]);
  });

  it("is refused when a file changed while the checks ran", async () => {
    const { git, open, zoneOf } = await product();
    const repository = open();
    await repository.zonesOf([undefined]);
    await repository.rememberRun(zoneOf("whole"), []);
    git.write({ [ENTITY]: "2" });

    expect(await repository.commitClosing({ attests: [] })).toEqual({ refused: [expect.stringContaining("while the checks ran")] });
    expect(git.commits).toEqual([]);
  });

  it("attests nothing when a hook of the project changed its files, or when it was copied over others", async () => {
    const { git, zoneOf, read, attest } = await product();
    git.hookWrites({ [ENTITY]: "formatted" });
    expect(await attest(zoneOf("whole"))).toEqual({ refused: [expect.stringContaining("hook")] });
    expect(await read(zoneOf("whole"))).toBeUndefined();

    git.hookWrites({});
    await attest(zoneOf("whole"));
    expect(await read(zoneOf("whole"))).toBeDefined();
    git.rebase({ [SHARED]: "3" });
    expect(await read(zoneOf("whole"))).toBeUndefined();
  });
});

it("reads the rules across modules over one module alone when it is asked for", async () => {
  const { git, open, zoneOf } = await product();
  const zone = { ...zoneOf("modules"), subject: { name: "modules", module: "billing" }, kinds: [] };
  const repository = open();
  await repository.zonesOf([undefined]);
  await repository.rememberRun(zone, []);

  const moved = async () => {
    const again = open();
    await again.zonesOf([undefined]);

    return (await again.rememberedOf(zone))?.moved;
  };

  git.write({ "src/shared/domain/unread.ts": "2" });
  expect(await moved()).toEqual([]);
  git.write({ [ADAPTER]: "2" });
  expect(await moved()).toEqual(["files"]);
});

it("remembers a run in the checkout until what decides it changes", async () => {
  const { git, open, zoneOf, read } = await product();
  const zone = zoneOf("app-domain", "billing");
  const repository = open();
  await repository.zonesOf([undefined]);
  expect(await repository.rememberedOf(zone)).toBeUndefined();
  await repository.rememberRun(zone, [{ check: "unit", count: 2 }]);

  expect(await read(zone, "rememberedOf")).toEqual({ passed: [{ check: "unit", count: 2 }], moved: [] });
  git.write({ [ENTITY]: "2" });
  expect((await read(zone, "rememberedOf"))?.moved).toEqual(["files"]);
});

describe("running a zone", () => {
  const run = async (broken: string | undefined, name: string, module?: string, given: Given = {}) => {
    const { open, runs, zoneOf } = await product(given);
    if (broken) runs.break(broken);
    const repository = open();
    await repository.zonesOf([undefined]);

    return { runs, answer: () => repository.runZone(zoneOf(name, module)) };
  };

  it("counts what passed, and lists the acceptance tests alone", async () => {
    const { runs, answer } = await run(undefined, "app-domain", "billing");

    expect(await answer()).toEqual({
      passed: [
        { check: "rules", count: 1 },
        { check: "acceptance", count: 1, tests: [{ file: "src/billing/acceptance.test.ts", group: "Invoices are paid", title: "pays an invoice" }] },
        { check: "unit", count: 1 },
      ],
      failed: [], findings: [],
    });

    expect(runs.runs).toEqual(["rules billing app-domain", "acceptance billing app-domain", "unit billing app-domain"]);
  });

  it("says what failed and what each check printed", async () => {
    const { answer } = await run("unit", "app-domain", "billing");

    expect(await answer()).toMatchObject({ failed: [{ title: "pays an invoice" }], findings: ["unit failed"] });
  });

  it("runs the checks of the whole product once, and nothing in a module that holds no file of the workstream", async () => {
    const whole = await run(undefined, "whole");
    expect(await whole.answer()).toEqual({ passed: [{ check: "rules", count: 1 }], failed: [], findings: [] });
    expect(whole.runs.runs).toEqual(["whole"]);

    const empty = await run(undefined, "adapters", "shared");
    expect(await empty.answer()).toEqual({ passed: [{ check: "rules", count: 0 }], failed: [], findings: [] });
    expect(empty.runs.runs).toEqual([]);
  });

  it("proves nothing over an import that leads nowhere", async () => {
    const { runs, answer } = await run(undefined, "app-domain", "billing", { imports: { ...IMPORTS, [ENTITY]: ["nowhere.ts"] } });

    await expect(answer()).rejects.toBeInstanceOf(QualityException);
    expect(runs.runs).toEqual([]);
  });
});
