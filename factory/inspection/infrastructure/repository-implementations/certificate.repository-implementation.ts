import { matchesGlob } from "node:path";
import type { CertificateRepositoryInterface } from "../../application/repository-interfaces/certificate.repository-interface.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { AttestedParams, CertificatePartParams, ClosingCommitParams, PassedCheckParams, PassedTestParams, ZoneParams, ZoneRunParams } from "../../domain/schemas/certificate.schema.ts";
import type { ClosingCommitAdapterInterface } from "../adapter-interfaces/closing-commit.adapter-interface.ts";
import type { ProductPlaceAdapterInterface, ProductPlaceResponse } from "../adapter-interfaces/product-place.adapter-interface.ts";
import type { ZoneRunAdapterInterface } from "../adapter-interfaces/zone-run.adapter-interface.ts";

/** How many commits that attest a zone are asked for before the newest one is said to be stale. */
const LOOKED_BACK = 20;
const WHOLE = "whole";
const LISTED = ["acceptance", "e2e"];

/** What a result was proved on. */
type Proof = { tree: string; rules: string; node: string };

/** What tells a subject from every other. */
const keyOf = ({ product = "", module = "", name }: ZoneParams["subject"]): string => [product, module, name].join(" ");

const matches = (path: string, patterns: string[]): boolean => patterns.some((pattern) => matchesGlob(path, pattern));
const isUnder = (path: string, folders: string[]): boolean => folders.some((folder) => path.startsWith(`${folder}/`));

export class CertificateRepositoryImplementation implements CertificateRepositoryInterface {
  private readonly git: ClosingCommitAdapterInterface;
  private readonly places: ProductPlaceAdapterInterface;
  private readonly runs: ZoneRunAdapterInterface;
  private readonly known = new Map<string, ProductPlaceResponse>();
  /** The tree the checks of this run read; a commit gives another. */
  private tree: string | undefined;

  constructor(git: ClosingCommitAdapterInterface, places: ProductPlaceAdapterInterface, runs: ZoneRunAdapterInterface) {
    this.git = git;
    this.places = places;
    this.runs = runs;
  }

  routeOf(change: string) {
    return this.git.routeOf(change);
  }

  async closingsOf(change: string): Promise<Record<number, string>> {
    const closings: Record<number, string> = {};

    for (const { id, closes } of this.git.attesting()) if (closes?.change === change) closings[closes.phase] ??= id;

    return closings;
  }

  async holdsUncommitted(): Promise<boolean> {
    return this.git.uncommitted().length > 0;
  }

  async zonesOf(products: (string | undefined)[]): Promise<ZoneParams[]> {
    const places = await this.places.placesOf(products);
    for (const place of places) this.known.set(place.product ?? "", place);

    return places.flatMap((place) => CertificateRepositoryImplementation.zonesIn(place));
  }

  /** Each workstream in each module, then what is proved once over the whole product. */
  private static zonesIn({ product, workstreams, modules }: ProductPlaceResponse): ZoneParams[] {
    const own = product ? { product } : {};
    const zone = { rules: false, kinds: [], wholeChecks: false };

    const zones = workstreams.flatMap(({ id, tests, acrossModules }): ZoneParams[] => {
      const kinds = tests.filter((kind) => kind !== "e2e");

      return [
        ...(acrossModules ? [{ ...zone, subject: { ...own, name: id }, workstream: id, rules: true, kinds }]
          : modules.map(({ name }) => ({ ...zone, subject: { ...own, module: name, name: id }, workstream: id, rules: true, kinds }))),
        ...(tests.includes("e2e") && !acrossModules ? [{ ...zone, subject: { ...own, name: id }, workstream: id, kinds: ["e2e" as const] }] : []),
      ];
    });

    return workstreams.length ? [...zones, { ...zone, subject: { ...own, name: WHOLE }, wholeChecks: true }] : [];
  }

  private placeOf({ subject }: ZoneParams): ProductPlaceResponse {
    const place = this.known.get(subject.product ?? "");
    if (!place) throw new QualityException(`the product of ${subject.name} was not read`, { cause: subject });

    return place;
  }

  /** Whether a path is one of the files of a zone. A file of its module that no workstream owns counts for each: the rules of all of them name it. */
  private isOf(zone: ZoneParams, path: string): boolean {
    const place = this.placeOf(zone);
    if (!zone.subject.module) return matches(path, place.files) && !matches(path, place.leftOut);

    const folders = place.modules.find(({ name }) => name === zone.subject.module)?.folders ?? [];
    if (!isUnder(path, folders)) return false;
    if (place.workstreams.some(({ id, acrossModules }) => id === zone.workstream && acrossModules)) return true;

    return place.workstreams.some(({ id, patterns }) => id === zone.workstream && matches(path, patterns))
      || (/\.[cm]?tsx?$/.test(path) && !place.workstreams.some(({ patterns }) => matches(path, patterns)));
  }

  private filesOf(zone: ZoneParams): string[] {
    const place = this.placeOf(zone);
    const { module } = zone.subject;
    const folders = place.modules.find(({ name }) => name === module)?.folders ?? [];

    return this.places.filesMatching(place, module ? folders.map((folder) => `${folder}/**`) : place.files).filter((path) => this.isOf(zone, path));
  }

  private now(): string | undefined {
    return this.tree ??= this.git.checkoutTree();
  }

  /** The parts git answers as changed between what was proved and the checkout; undefined when what was proved is gone. */
  private movedSince(zone: ZoneParams, { tree, rules, node }: Proof): CertificatePartParams[] | undefined {
    const now = this.now();
    const changed = now === undefined ? undefined : this.git.changed(tree, now);
    if (!changed) return undefined;

    const place = this.placeOf(zone);
    const ran = this.git.ran();
    const moved = new Set<CertificatePartParams>();

    if (changed.some((path) => this.isOf(zone, path))) moved.add("files");
    if ((!place.ownRelease && rules !== ran.rules) || changed.some((path) => matches(path, place.rules))) moved.add("rules");
    if (node !== ran.node || changed.some((path) => matches(path, place.settings))) moved.add("settings");

    const packages = zone.subject.module ? place.packages : [...place.packages, ...place.manifests];
    if (changed.some((path) => matches(path, packages) && !(place.ownRelease && this.git.same(tree, now!, path, place.ownRelease)))) moved.add("packages");

    const outside = changed.filter((path) => !this.isOf(zone, path) && !matches(path, [...place.rules, ...place.settings, ...packages]));

    if (outside.length) {
      const reached = new Set(this.places.reachedFrom(this.filesOf(zone), place));
      if (outside.some((path) => reached.has(path))) moved.add("reached");
    }

    return [...moved];
  }

  async attestedOf(zone: ZoneParams): Promise<AttestedParams | undefined> {
    let newest: AttestedParams | undefined;
    let asked = 0;

    for (const { id, attests, rules, node } of this.git.attesting()) {
      const passed = attests.find(({ subject }) => keyOf(subject) === keyOf(zone.subject))?.passed;
      if (!passed) continue;

      const moved = this.movedSince(zone, { tree: id, rules, node }) ?? ["files"];
      if (!moved.length) return { commit: id, passed, moved };
      newest ??= { commit: id, passed, moved };
      if (++asked >= LOOKED_BACK) break;
    }

    return newest;
  }

  async rememberedOf(zone: ZoneParams): Promise<AttestedParams | undefined> {
    const kept = this.git.remembered()[keyOf(zone.subject)];
    if (!kept) return undefined;

    const moved = this.movedSince(zone, kept);

    return moved && { passed: kept.passed, moved };
  }

  async runZone(zone: ZoneParams): Promise<ZoneRunParams> {
    const { subject, workstream } = zone;
    const files = this.filesOf(zone);
    // An import that leads nowhere would leave out what decides the result, so nothing is proved over it.
    this.places.reachedFrom(files, this.placeOf(zone));

    if (!files.length) return { passed: [{ check: "rules", count: 0 }], failed: [], findings: [] };

    const asked = { product: subject.product, module: subject.module, workstream };
    const passed: PassedCheckParams[] = [];
    const failed: PassedTestParams[] = [];
    const findings: string[] = [];

    if (zone.rules || zone.wholeChecks) {
      const { status, output, count } = zone.wholeChecks ? await this.runs.wholeChecks(subject.product) : await this.runs.rules(asked);

      if (status === 0) passed.push({ check: "rules", count });
      else findings.push(output);
    }

    for (const kind of zone.kinds) {
      const run = await this.runs.tests(asked, kind);
      failed.push(...run.failed);
      if (run.status !== 0) findings.push(run.output);
      passed.push({ check: kind, count: run.passed.length, ...(LISTED.includes(kind) ? { tests: run.passed } : {}) });
    }

    return { passed, failed, findings };
  }

  async rememberRun({ subject }: ZoneParams, passed: PassedCheckParams[]): Promise<void> {
    const tree = this.now();
    if (tree) this.git.remember(keyOf(subject), { tree, ...this.git.ran(), passed });
  }

  async commitClosing(closing: Pick<ClosingCommitParams, "closes" | "attests">): Promise<{ commit: string } | { refused: string[] }> {
    const read = this.now();
    if (!read) return { refused: ["this project is in no git repository, so nothing can attest what passed"] };

    const files = this.git.uncommitted();
    const refused = await this.git.refusedOf(files);
    if (refused.length) return { refused };

    // What changed while the checks ran was judged by none of them.
    if (this.git.checkoutTree() !== read) return { refused: ["files changed while the checks ran: certify it again"] };

    const { id, tree } = this.git.commit({ ...closing, ...this.git.ran(), tree: read }, files);
    this.tree = undefined;

    return tree === read ? { commit: id } : { refused: [`a hook of the project changed files of ${id}, which so attests nothing: certify it again`] };
  }

  markClosed(change: string, phase: number) {
    return this.git.markClosed(change, phase);
  }
}
