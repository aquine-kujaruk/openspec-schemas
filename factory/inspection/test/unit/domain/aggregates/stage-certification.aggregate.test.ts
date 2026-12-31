import { describe, expect, it } from "vitest";
import type { RouteStageParams } from "../../../../../shared/domain/schemas/route.schema.ts";
import { StageCertificationAggregate } from "../../../../domain/aggregates/stage-certification.aggregate.ts";
import { ZoneCertificateEntity } from "../../../../domain/entities/zone-certificate.entity.ts";
import type { AttestedParams, ZoneParams } from "../../../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../../../domain/value-objects/closing-commit.value-object.ts";
import { BACKEND, zoneNamed, zonesOf } from "../product-zones.fixture.ts";

type Phase = { workstream?: string; waitsFor?: number[]; pending?: number; product?: string };

const zones = zonesOf(BACKEND, ["billing", "orders"]);
const FOUR: Phase[] = [{ workstream: "app-domain" }, { workstream: "infrastructure" }, { workstream: "backend-framework", waitsFor: [1, 2] }, { workstream: "modules", waitsFor: [1, 2, 3] }];

const certificationOf = (phases: Phase[], closed: number[] = [], held: ZoneParams[] = zones) => new StageCertificationAggregate({
  zones: held,
  closings: Object.fromEntries(closed.map((number) => [number, `c0${number}`])),
  route: { change: "add-orders", mayStart: [], marks: "none", phases: phases.map(({ waitsFor = [], pending = 0, ...phase }, index): RouteStageParams => ({
    number: index + 1, title: `Phase ${index + 1}: Part`, state: "ready", tasks: { done: 1, pending }, aggregator: waitsFor.length > 0, reads: [], waitsFor, ...phase,
  })) },
});

/** Every zone current by a commit, but the ones of `lacking`. */
const certificatesOf = (lacking: Record<string, "stale" | "remembered"> = {}): ZoneCertificateEntity[] => zones.map((zone) => {
  const how = Object.entries(lacking).find(([named]) => zoneNamed(named)(zone))?.[1];
  const proved: AttestedParams = { commit: "c01", passed: [], moved: how === "stale" ? ["files"] : [] };

  return new ZoneCertificateEntity({ zone, ...(how === "remembered" ? { remembered: { passed: [], moved: [] } } : { attested: proved }) });
});

const recorded = (certification: StageCertificationAggregate, lacking?: Record<string, "stale" | "remembered">) => {
  certification.record(certificatesOf(lacking));

  return certification;
};

const said = (held: ZoneParams[]) => held.map(({ subject }) => ClosingCommitValueObject.nameOf(subject));
const zone = (named: string) => zones.find(zoneNamed(named))!;
const outcome = { refused: [], marks: [] };

describe("the phase that answers for each part of a product", () => {
  it.each([
    ["app-domain of billing", 1],
    ["the end-to-end tests", 3],
    ["the rules across modules", 4],
    ["the whole-product checks", 4],
    ["adapters of orders", undefined],
  ])("for %s is %s", (named, owner) => {
    expect(certificationOf(FOUR).ownerOf(zone(named))).toBe(owner);
  });

  it("is nobody for the whole-product checks when no phase waits for every other, or there is a single one", () => {
    expect(certificationOf(FOUR.slice(0, 2)).ownerOf(zone("the whole-product checks"))).toBeUndefined();
    expect(certificationOf(FOUR.slice(0, 1)).ownerOf(zone("the whole-product checks"))).toBeUndefined();
    expect(certificationOf(FOUR).closesItsProduct(4)).toBe(true);
    expect(certificationOf(FOUR).closesItsProduct(3)).toBe(false);
  });

  it("is told apart by the product each phase builds", () => {
    const both = ["api", "web"].flatMap((product) => zonesOf(BACKEND, ["billing"], product));
    const crossing = certificationOf(["api", "web"].map((product) => ({ workstream: "app-domain", product })), [], both);

    expect(said(crossing.zonesOf(2))).toEqual(["web/app-domain of billing"]);
  });
});

describe("what a phase runs", () => {
  it("leaves what is proved over the whole product until none of its tasks is pending", () => {
    const framework = (pending: number) => said(certificationOf(FOUR.with(2, { ...FOUR[2], pending })).zonesToRun(3));

    expect(framework(1)).toEqual(["backend-framework of billing", "backend-framework of orders"]);
    expect(framework(0)).toEqual(["backend-framework of billing", "backend-framework of orders", "backend-framework"]);
  });

  it("is what nobody builds only once every phase of its product is closed", () => {
    expect(certificationOf(FOUR, [1, 2, 3]).unownedToRun()).toEqual([]);
    expect(said(certificationOf(FOUR, [1, 2, 3, 4]).unownedToRun())).toEqual(["adapters of billing", "adapters of orders"]);
  });
});

describe("a phase is certified", () => {
  const certified = (closed: number[], lacking = {}, phases = FOUR) =>
    recorded(certificationOf(phases, closed), lacking).answer({ ...outcome, asked: 1 }).phases[0]!;

  it.each([
    { given: "it has its closing commit and its zones hold", closed: [1], lacking: {}, answer: [true, true] },
    { given: "nothing closed it", closed: [], lacking: {}, answer: [false, false] },
    { given: "one of its zones is stale", closed: [1], lacking: { "app-domain of billing": "stale" }, answer: [true, false] },
    { given: "only the checkout remembers one of its zones", closed: [1], lacking: { "app-domain of billing": "remembered" }, answer: [true, false] },
    { given: "a zone of another phase is stale", closed: [1], lacking: { "infrastructure of billing": "stale" }, answer: [true, true] },
  ])("as $answer when $given", ({ closed, lacking, answer }) => {
    const { closed: isClosed, certified: isCertified } = certified(closed, lacking);

    expect([isClosed, isCertified]).toEqual(answer);
  });

  it("never while one of its tasks is pending, though a commit closed it", () => {
    expect(certified([1], {}, FOUR.with(0, { ...FOUR[0], pending: 1 })).closed).toBe(false);
  });
});

describe("what a phase demands", () => {
  const demands = (closed: number[], lacking = {}) => recorded(certificationOf(FOUR, closed), lacking).demandsOf(3).map(({ subject, state, phase }) => [ClosingCommitValueObject.nameOf(subject), state, phase]);

  it("is only what does not hold of the phases it waits for", () => {
    expect(demands([1, 2])).toEqual([]);
    expect(demands([1, 2], { "infrastructure of billing": "stale" })).toEqual([["infrastructure of billing", "stale", 2]]);
  });

  it("is every zone of a phase that nothing closed, as missing", () => {
    expect(demands([1])).toEqual([["infrastructure of billing", "missing", 2], ["infrastructure of orders", "missing", 2]]);
  });

  it("names a phase that builds no part of a product by its number", () => {
    expect(recorded(certificationOf([{}, { workstream: "app-domain", waitsFor: [1] }])).demandsOf(2)).toMatchObject([{ subject: { name: "phase-1" }, state: "missing" }]);
  });
});
