import type { TopologyParams, RouteParams } from "../../../../shared/domain/schemas/route.schema.ts";
import { parsePlan } from "../../../../shared/domain/schemas/plan-document.schema.ts";
import { RouteValueObject } from "../../../../shared/domain/value-objects/route.value-object.ts";
import type { CertificateRepositoryInterface } from "../../../application/repository-interfaces/certificate.repository-interface.ts";
import type { AttestedParams, CertificatePartParams, CloseMarkParams, ClosingCommitParams, PassedCheckParams, ZoneParams, ZoneRunParams } from "../../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../../domain/value-objects/closing-commit.value-object.ts";

type Change = { plan: string; topology: TopologyParams; started?: number; product?: string };

/** What was proved of a zone, and after how many edits. */
type Proof = { passed: PassedCheckParams[]; after: number; moved?: CertificatePartParams[]; commit?: string };

type Written = { id: string; closing: Pick<ClosingCommitParams, "closes" | "attests">; files: string[] };

type Seed = {
  changes: Record<string, Change>;
  zones: ZoneParams[];
  /** Which part of what decides a zone a file is, when it is one. */
  partOf(zone: ZoneParams, file: string): CertificatePartParams | undefined;
  /** What running a zone comes to. */
  runOf(zone: ZoneParams): ZoneRunParams;
};

const keyOf = ClosingCommitValueObject.keyOf;

/** One checkout with its history, what it remembers and the issues of its changes. Time is the number of edits. */
export class InMemoryCertificateRepository implements CertificateRepositoryInterface {
  private data: Seed = { changes: {}, zones: [], partOf: () => undefined, runOf: () => ({ passed: [], failed: [], findings: [] }) };
  private readonly edits: string[] = [];
  private readonly history = new Map<string, Proof>();
  private readonly memory = new Map<string, Proof>();
  private readonly closings = new Map<string, Record<number, string>>();
  private uncommitted: string[] = [];
  private refusedFiles: string[] = [];
  private github: "answering" | "not answering" | undefined;
  private readonly labels = new Map<number, string>();
  readonly runs: ZoneParams[] = [];
  readonly commits: Written[] = [];

  seed(data: Partial<Seed>): void {
    this.data = { ...this.data, ...data };
  }

  /** A file changes; it stays uncommitted unless a commit that attests nothing took it. */
  edit(file: string, { committed = false } = {}): void {
    this.edits.push(file);
    if (!committed) this.uncommitted.push(file);
  }

  /** The checkout holds a file the commit guard refuses. */
  holdRefused(file: string): void {
    this.uncommitted.push(file);
    this.refusedFiles.push(file);
  }

  attest(zones: ZoneParams[], commit = "c0ffee", passedOf = (zone: ZoneParams): PassedCheckParams[] => this.data.runOf(zone).passed): void {
    for (const zone of zones) this.history.set(keyOf(zone.subject), { passed: passedOf(zone), after: this.edits.length, commit });
  }

  /** What decides a zone changed since its commit. */
  stale(zones: ZoneParams[]): void {
    for (const zone of zones) this.history.get(keyOf(zone.subject))!.moved = ["files"];
  }

  forget(zones: ZoneParams[]): void {
    for (const zone of zones) this.history.delete(keyOf(zone.subject));
  }

  close(change: string, ...phases: number[]): void {
    this.closings.set(change, { ...this.closings.get(change), ...Object.fromEntries(phases.map((phase) => [phase, `c10${phase}`])) });
  }

  keepChangesIn(place: string, answering: string, marks: Record<number, string>): void {
    this.github = place === "GitHub" ? answering as "answering" | "not answering" : undefined;
    for (const [phase, mark] of Object.entries(marks)) this.labels.set(Number(phase), mark);
  }

  markOf(phase: number): string | undefined {
    return this.labels.get(phase);
  }

  zonesWhere(holds: (zone: ZoneParams) => boolean): ZoneParams[] {
    return this.data.zones.filter(holds);
  }

  private readProof(zone: ZoneParams, proofs: Map<string, Proof>): AttestedParams | undefined {
    const proof = proofs.get(keyOf(zone.subject));
    if (!proof) return undefined;
    const moved = this.edits.slice(proof.after).flatMap((file) => this.data.partOf(zone, file) ?? []);

    return { commit: proof.commit, passed: proof.passed, moved: [...new Set([...(proof.moved ?? []), ...moved])] };
  }

  async routeOf(change: string): Promise<RouteParams | undefined> {
    const held = this.data.changes[change];
    if (!held) return undefined;
    const closings = Object.keys(this.closings.get(change) ?? {}).map(Number);
    const route = RouteValueObject.from({ change, plan: parsePlan(held.plan), topology: held.topology, started: held.started, marks: {}, closings });

    // A change of one product names it in no phase.
    return { change, mayStart: route.mayStart, marks: "none", phases: route.phases.map((phase) => ({ ...phase, product: phase.product ?? held.product })) };
  }

  async closingsOf(change: string): Promise<Record<number, string>> {
    return this.closings.get(change) ?? {};
  }

  async holdsUncommitted(): Promise<boolean> {
    return this.uncommitted.length > 0;
  }

  async zonesOf(products: (string | undefined)[]): Promise<ZoneParams[]> {
    return this.data.zones.filter(({ subject }) => products.includes(subject.product) || products.every((product) => product === undefined));
  }

  async attestedOf(zone: ZoneParams): Promise<AttestedParams | undefined> {
    return this.readProof(zone, this.history);
  }

  async rememberedOf(zone: ZoneParams): Promise<AttestedParams | undefined> {
    return this.readProof(zone, this.memory);
  }

  async runZone(zone: ZoneParams): Promise<ZoneRunParams> {
    this.runs.push(zone);

    return this.data.runOf(zone);
  }

  async rememberRun({ subject }: ZoneParams, passed: PassedCheckParams[]): Promise<void> {
    this.memory.set(keyOf(subject), { passed, after: this.edits.length });
  }

  async commitClosing(closing: Written["closing"]): Promise<{ commit: string } | { refused: string[] }> {
    if (this.refusedFiles.length) return { refused: this.refusedFiles.map((file) => `${file} has no place in the project`) };

    const id = `c0${this.commits.length + 1}`;
    this.commits.push({ id, closing, files: this.uncommitted });
    this.uncommitted = [];
    for (const { subject, passed } of closing.attests) this.history.set(keyOf(subject), { passed, after: this.edits.length, commit: id });
    if (closing.closes) this.closings.set(closing.closes.change, { ...this.closings.get(closing.closes.change), [closing.closes.phase]: id });

    return { commit: id };
  }

  async markClosed(_change: string, phase: number): Promise<CloseMarkParams> {
    if (!this.github) return "none";
    if (this.github === "not answering") return "unreachable";
    this.labels.set(phase, "closed");

    return "written";
  }
}
