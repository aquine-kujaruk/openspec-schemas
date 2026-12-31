import type { RouteStageParams } from "../../../shared/domain/schemas/route.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { ZoneCertificateEntity } from "../entities/zone-certificate.entity.ts";
import { CertifiedChangeSchema, type CertifiedChangeParams, type StageCertificationParams, type ZoneParams, type ZoneReadingParams } from "../schemas/certificate.schema.ts";
import { RouteValueObject, SEAMS, SEAMS_TITLE } from "../../../shared/domain/value-objects/route.value-object.ts";
import { ClosingCommitValueObject } from "../value-objects/closing-commit.value-object.ts";

/** What became of asking: `asked` is the one phase asked for, absent when it was the whole change. */
type Asked = Pick<StageCertificationParams, "refused" | "marks"> & { asked?: number };

/** Which part of a change each phase answers for, and which of its phases are closed and certified. */
export class StageCertificationAggregate {
  readonly route!: CertifiedChangeParams["route"];
  readonly zones!: ZoneParams[];
  private readonly closings!: CertifiedChangeParams["closings"];
  private certificates: ZoneCertificateEntity[] = [];

  constructor(props: CertifiedChangeParams) {
    validateSchema(this, CertifiedChangeSchema, props);
  }

  /** Takes how each part stands now: what is certified and what is demanded is told from it. */
  record(certificates: ZoneCertificateEntity[]): void {
    this.certificates = certificates;
  }

  private phase(number: number): RouteStageParams | undefined {
    return this.route.phases.find((phase) => phase.number === number);
  }

  /** Why a phase cannot be asked for; undefined when it can, or when the whole change was. */
  refusalOf(asked: number | undefined): string | undefined {
    if (asked === SEAMS) return this.hasSeams ? undefined : "the change has no seams: its phases read nothing of each other";

    return asked === undefined || this.phase(asked) ? undefined : `the plan has no phase ${asked}`;
  }

  private get hasSeams(): boolean {
    return RouteValueObject.hasSeams(this.route.phases);
  }

  hasPending(number: number): boolean {
    return (this.phase(number)?.tasks.pending ?? 0) > 0;
  }

  /** The phase asked for or, for the whole change, the ones with no pending task in the order of the plan. */
  phasesToClose(asked: number | undefined): number[] {
    return asked === undefined ? this.route.phases.filter(({ number }) => !this.hasPending(number)).map(({ number }) => number) : [asked];
  }

  titleOf(number: number): string {
    if (number === SEAMS) return SEAMS_TITLE;

    return (this.phase(number)?.title ?? "").replace(/^Phase \d+: /, "");
  }

  isClosed(number: number): boolean {
    return !this.hasPending(number) && this.closings[number] !== undefined;
  }

  /** The products a phase answers for: the one it builds or, for one that builds none, every product of the change. */
  private productsOf({ product }: RouteStageParams): (string | undefined)[] {
    return product === undefined ? [...new Set(this.zones.map(({ subject }) => subject.product))] : [product];
  }

  private phasesOf(product: string | undefined): RouteStageParams[] {
    return this.route.phases.filter((phase) => this.productsOf(phase).includes(product));
  }

  /** The first phase that waits for every other one of a product; none when the product has a single phase. */
  private closerOf(product: string | undefined): number | undefined {
    const phases = this.phasesOf(product);
    const own = phases.filter((phase) => phase.product === product);

    return phases.find(({ number, waitsFor }) => {
      const others = own.filter((other) => other.number !== number);

      return others.length > 0 && others.every((other) => waitsFor.includes(other.number));
    })?.number;
  }

  /** The phase that answers for a zone, the last one when several build its workstream. */
  ownerOf(zone: ZoneParams): number | undefined {
    const { product } = zone.subject;
    if (zone.wholeChecks) return this.closerOf(product);

    return this.route.phases.findLast((phase) => phase.workstream !== undefined && phase.workstream === zone.workstream && this.productsOf(phase).includes(product))?.number;
  }

  closesItsProduct(number: number): boolean {
    return this.zones.some((zone) => zone.wholeChecks && this.ownerOf(zone) === number);
  }

  zonesOf(number: number): ZoneParams[] {
    const phase = this.phase(number);
    if (!phase) return [];
    const products = this.productsOf(phase);

    return this.zones.filter((zone) => products.includes(zone.subject.product)
      && (zone.wholeChecks ? this.ownerOf(zone) === number : phase.workstream !== undefined && zone.workstream === phase.workstream));
  }

  /** What a phase runs now: what is proved over a whole product waits until none of its tasks is pending. */
  zonesToRun(number: number): ZoneParams[] {
    return this.zonesOf(number).filter(({ subject }) => !this.hasPending(number) || subject.module !== undefined);
  }

  unowned(): ZoneParams[] {
    return this.zones.filter((zone) => this.ownerOf(zone) === undefined);
  }

  /** The ones nobody builds that may be proved, when the whole change was asked for: those of the products whose phases are all closed. */
  unownedToRun(asked?: number): ZoneParams[] {
    return asked !== undefined ? [] : this.unowned().filter(({ subject }) => this.phasesOf(subject.product).every(({ number }) => this.isClosed(number)));
  }

  private readingsOf(zones: ZoneParams[]): ZoneReadingParams[] {
    const wanted = new Set(zones.map(({ subject }) => ClosingCommitValueObject.keyOf(subject)));

    return this.certificates.filter(({ zone }) => wanted.has(ClosingCommitValueObject.keyOf(zone.subject)))
      .map((certificate) => certificate.reading(this.ownerOf(certificate.zone)));
  }

  private isCertified(number: number): boolean {
    return this.isClosed(number) && this.readingsOf(this.zonesOf(number)).every(StageCertificationAggregate.isAttested);
  }

  /** Current by a commit: what only the checkout remembers counts for nobody else. */
  private static isAttested({ state, commit }: ZoneReadingParams): boolean {
    return state === "current" && commit !== undefined;
  }

  /** What the phases a phase waits for lack, each under the phase that builds it. */
  demandsOf(number: number): ZoneReadingParams[] {
    return (this.phase(number)?.waitsFor ?? []).filter((awaited) => !this.isCertified(awaited)).flatMap((awaited) => {
      const held = this.readingsOf(this.zonesOf(awaited));
      const lacking = held.filter((reading) => !StageCertificationAggregate.isAttested(reading));

      const said = (lacking.length ? lacking : held).map(({ state, ...reading }): ZoneReadingParams =>
        ({ ...reading, phase: awaited, state: state === "current" ? "missing" : state }));

      return said.length ? said : [this.unclosed(awaited)];
    });
  }

  /** What is said of a phase that builds no part of a product and is not closed. */
  private unclosed(number: number): ZoneReadingParams {
    const { product, workstream } = this.phase(number)!;

    return {
      subject: { ...(product ? { product } : {}), name: workstream ?? `phase-${number}` }, kinds: [], wholeChecks: false, state: "missing", moved: [], phase: number,
      ran: false, passed: [], failed: [], findings: [],
    };
  }

  answer({ asked, ...outcome }: Asked): StageCertificationParams {
    const phases = this.route.phases.map(({ number, title }) => ({
      number, title, closed: this.isClosed(number), certified: this.isCertified(number), commit: this.closings[number],
      zones: this.readingsOf(this.zonesOf(number)), demands: this.demandsOf(number),
    }));

    const unowned = this.readingsOf(this.unowned());

    const certified = asked === undefined
      ? phases.every((phase) => phase.certified) && unowned.every(StageCertificationAggregate.isAttested)
      : asked === SEAMS ? this.isClosed(SEAMS) : phases.some((phase) => phase.number === asked && phase.certified);

    // The seams attest nothing: whether they were closed changes nothing of what the change is certified for.
    const seams = { number: SEAMS, title: SEAMS_TITLE, closed: this.isClosed(SEAMS), certified: this.isClosed(SEAMS), commit: this.closings[SEAMS], zones: [], demands: [] };
    const answered = this.hasSeams ? [seams, ...phases] : phases;

    return { change: this.route.change, phases: answered, unowned, certified, ...outcome, mayStart: this.route.mayStart };
  }
}
