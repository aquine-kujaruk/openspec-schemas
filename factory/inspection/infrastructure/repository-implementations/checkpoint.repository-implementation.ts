import { matchesGlob } from "node:path";
import { headingsOf } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { ReadingNameSchema, type CheckpointDeclaration, type CheckpointRun, type FamilyDeclaration, type ReadingName } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { CheckpointRepositoryInterface } from "../../application/repository-interfaces/checkpoint.repository-interface.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { CellParams, CheckpointAttestedParams, CheckpointBasisParams, CheckpointRecordParams, VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";
import type { CheckpointFileAdapterInterface, CheckpointProjectResponse } from "../adapter-interfaces/checkpoint-file.adapter-interface.ts";
import type { CheckpointRunAdapterInterface } from "../adapter-interfaces/checkpoint-run.adapter-interface.ts";
import type { ClosingCommitAdapterInterface } from "../adapter-interfaces/closing-commit.adapter-interface.ts";
import type { ProductPlaceAdapterInterface, ProductPlaceResponse } from "../adapter-interfaces/product-place.adapter-interface.ts";
import type { StageCertificationResponse } from "../adapter-interfaces/stage-hold.adapter-interface.ts";

type SaidProduct = CheckpointProjectResponse["products"][number];
/** A product as the change says it, with where its files are; no place when no check runs over it. */
type ReadProduct = SaidProduct & { place?: ProductPlaceResponse };
type ReadChange = Omit<CheckpointProjectResponse, "products"> & { products: ReadProduct[]; changed: string[] };
/** What a family reads over: its name and the files that hold it. */
type Unit = { unit: string; files: string[]; optional?: boolean };

/** How many commits that attest a checkpoint are asked for before the newest one is said to have moved. */
const LOOKED_BACK = 20;
/** What a checkpoint of the project reads when it does not say it. */
const READ_BY_DEFAULT: ReadingName[] = ["product"];
/** The readings that are files of the history, so git is asked over their paths. */
const PATH_READINGS: ReadingName[] = ["tests", "code", "product"];
/** How a zone is while the commit that attests it holds. */
const HOLDING: StageCertificationResponse["unowned"][number]["state"][] = ["current"];
/** The layers that hold what enters a product. */
const ENTRY_LAYERS = ["handlers", "e2e"];
/** Where a step may be walked. */
const WALKED = ["local", "sandbox"];
const LEFT_OUT_SECTIONS = ["open questions", "feedback"];
const UNREAD_DELTAS = /^(?:removed|renamed) requirements$/i;
const TICKED = /^(\s*[-*] \[)[xX](\])/gm;

const matches = (path: string, patterns: string[]): boolean => patterns.some((pattern) => matchesGlob(path, pattern));
const listed = (paths: Iterable<string>): string => [...new Set(paths)].sort().join("\n");

const isOf = ({ place }: ReadProduct, path: string): boolean =>
  place !== undefined && matches(path, place.files) && !matches(path, place.leftOut);

const isPlacedIn = (product: ReadProduct, layers: string[], path: string): boolean =>
  product.layers.some(({ layer, patterns }) => layers.includes(layer) && matches(path, patterns));

/** The plan without its open questions and its feedback, with every task box empty. */
const judgedPlan = (text: string): string => {
  const sections = headingsOf(text).filter(({ level }) => level <= 2);

  const leftOut = sections.flatMap(({ title, line }, index) =>
    LEFT_OUT_SECTIONS.includes(title.toLowerCase()) ? [{ from: line, until: sections[index + 1]?.line ?? Infinity }] : []);

  return text.split("\n").filter((_written, line) => !leftOut.some(({ from, until }) => line >= from && line < until)).join("\n").replace(TICKED, "$1 $2");
};

/** The requirements and the scenarios a delta spec asks for, each outline once, and none of what it takes away. */
const askedIn = ({ spec, path, text, test }: CheckpointProjectResponse["specs"][number]) => {
  const requirements: Unit[] = [];
  const scenarios: Unit[] = [];
  let unread = false;
  let requirement = "";

  for (const { level, title } of headingsOf(text)) {
    if (level <= 2) unread = UNREAD_DELTAS.test(title);
    if (unread) continue;

    const [, kind, name = ""] = /^(Requirement|Scenario(?: Outline)?): (.+)$/.exec(title) ?? [];

    if (level === 3 && kind === "Requirement") {
      requirement = `${spec}: ${name}`;
      requirements.push({ unit: requirement, files: [path] });
    } else if (level === 4 && kind?.startsWith("Scenario")) scenarios.push({ unit: `${requirement} / ${name}`, files: [test ?? path] });
  }

  return { requirements, scenarios };
};

const cell = (text: string): string => text.replaceAll("|", "\\|").replace(/\s*\n\s*/g, " ");

const table = (head: string[], rows: string[][]): string =>
  rows.length ? [head, head.map(() => "---"), ...rows.map((row) => row.map(cell))].map((row) => `| ${row.join(" | ")} |`).join("\n") : "None.";

const evidenceOf = ({ change, verdict, checkpoints, proof }: VerdictParams, records: CheckpointRecordParams[]): string => [
  `# Evidence of ${change}`,
  `Verdict: ${verdict}.`,
  `## Checkpoints\n\n${table(["Checkpoint", "State", "Attested by", "Note"], checkpoints.map(({ name, state, commit = "no commit", note = "" }) => [name, state, commit, note]))}`,
  `## Scenarios\n\n${table(["Use case", "Requirement", "Scenario", "Result"], proof.scenarios.map(({ spec, requirement, scenario, result, vouchedBy }) =>
    [spec, requirement, scenario, vouchedBy ? `${result}, by the person's word` : result]))}`,
  `## End-to-end tests\n\n${table(["Test", "Result"], proof.e2e.map(({ test, result }) => [test, result]))}`,
  `## Tasks\n\n${table(["Task", "Paths checked", "Result"], proof.tasks.map(({ task, paths, unchanged }) =>
    [task, paths.map((path) => `\`${path}\``).join(", "), unchanged.length ? `unchanged: ${unchanged.join(", ")}` : "changed"]))}`,
  `## Procedures\n\n${table(["Procedure", "Environment", "Treatment", "Outcome"], proof.procedures.map(({ slug, env, treatment, outcome = "" }) => [slug, env, treatment, outcome]))}`,
  ...records.filter(({ findings, output }) => findings.length || output).map(({ checkpoint, findings, output }) => [
    `## Findings of ${checkpoint}`,
    ...(findings.length ? [table(["Finding", "Place", "Expected", "Observed", "Verdict"], findings.map(({ finding, file, line, expected, observed, verdict, reason }) =>
      [finding, file ? [file, line].filter(Boolean).join(":") : "no file", `${expected.path}: ${expected.quote}`, observed, reason ? `${verdict}: ${reason}` : verdict]))] : []),
    ...(output ? [`\`\`\`\`text\n${output}\n\`\`\`\``] : []),
  ].join("\n\n")),
].join("\n\n") + "\n";

export class CheckpointRepositoryImplementation implements CheckpointRepositoryInterface {
  private readonly git: ClosingCommitAdapterInterface;
  private readonly places: ProductPlaceAdapterInterface;
  private readonly files: CheckpointFileAdapterInterface;
  private readonly runs: CheckpointRunAdapterInterface;
  private readonly known = new Map<string, ReadChange>();
  private readonly certified = new Map<string, StageCertificationResponse>();
  /** The changes that were read, also after what they say is forgotten. */
  private readonly asked = new Set<string>();
  private tree: string | undefined;
  private lastTree: string | undefined;

  constructor(git: ClosingCommitAdapterInterface, places: ProductPlaceAdapterInterface, files: CheckpointFileAdapterInterface, runs: CheckpointRunAdapterInterface) {
    this.git = git;
    this.places = places;
    this.files = files;
    this.runs = runs;
  }

  private async read(change: string): Promise<ReadChange> {
    const known = this.known.get(change);
    if (known) return known;

    const said = await this.files.project(change);
    const places = await this.places.placesOf(said.products.map(({ name }) => name));

    const read = {
      ...said,
      products: said.products.map((product) => ({ ...product, place: places.find((place) => place.product === product.name) })),
      changed: this.files.changedPaths(),
    };

    this.known.set(change, read);
    this.asked.add(change);

    return read;
  }

  private now(): string {
    if (this.tree) return this.tree;

    const tree = this.git.checkoutTree();
    if (!tree) throw new QualityException("this project is in no git repository, so nothing can attest what passed", { cause: tree });

    // A certification says how the zones are over the files it read.
    if (this.lastTree && this.lastTree !== tree) this.certified.clear();
    this.tree = this.lastTree = tree;

    return tree;
  }

  /** What was started may have written files, so they are read again. */
  private forget(): void {
    this.tree = undefined;
    this.known.clear();
  }

  async declaredFor(change: string) {
    const { shipped, declared, products } = await this.read(change);
    const families = new Map<string, FamilyDeclaration>();

    for (const family of products.flatMap((product) => product.families)) {
      const { questions = [] } = families.get(family.name) ?? {};
      const added = family.questions.filter(({ question }) => !questions.some((known) => known.question === question));
      families.set(family.name, { ...family, ...families.get(family.name), questions: [...questions, ...added] });
    }

    return { shipped, declared, families: [...families.values()] };
  }

  async basisOf(change: string, reads: ReadingName[]): Promise<CheckpointBasisParams> {
    return { tree: this.now(), reads: await this.idsOf(change, reads) };
  }

  /** The id of each reading but `product`, whose paths say it all. For the tests and the code it is of their list, so a file that is as the base again moves them too. */
  private async idsOf(change: string, reads: ReadingName[]): Promise<CheckpointBasisParams["reads"]> {
    const ids: CheckpointBasisParams["reads"] = {};
    for (const reading of reads) if (reading !== "product") ids[reading] = this.files.idOf(await this.textOf(change, reading));

    return ids;
  }

  private async textOf(change: string, reading: Exclude<ReadingName, "product">): Promise<string> {
    const read = await this.read(change);

    switch (reading) {
      case "certificates": return this.certificatesOf(change);
      case "specs": return listed(read.specs.map(({ path, text }) => `${path}\n${text}`));
      case "plan": return judgedPlan(read.plan.text);
      case "procedures": return JSON.stringify(read.procedures.map(({ slug, environments, declined, text }) => [slug, environments, declined, text]));
      case "tests": return listed(CheckpointRepositoryImplementation.testsOf(read));
      case "code": return listed(CheckpointRepositoryImplementation.changedCodeOf(read).flatMap(({ paths }) => paths));
      case "changes": return listed(read.changed.filter((path) => CheckpointRepositoryImplementation.mayProve(read, path)));
      case "rubric": return read.products.map(({ rubric }) => rubric).join("\n");
    }
  }

  /** A path outside every product that no line of the plan names, not even by a folder, proves no task. */
  private static mayProve({ products, plan }: ReadChange, path: string): boolean {
    return products.some((product) => isOf(product, path)) || path.split("/").some((part) => plan.text.includes(part));
  }

  private async certificatesOf(change: string): Promise<string> {
    const { phases, unowned } = this.certified.get(change) ?? await this.certify(change, { checkOnly: true });

    return listed([...phases.flatMap(({ zones }) => zones), ...unowned].map(({ subject: { product, module, name }, commit, state }) =>
      [product, module, name, commit, HOLDING.includes(state)].map((part) => part ?? "-").join(" ")));
  }

  private static testsOf({ products, specs, changed }: ReadChange): string[] {
    return [...changed.filter((path) => products.some(({ tests }) => matches(path, tests))), ...specs.flatMap(({ test }) => test ?? [])];
  }

  /** The files of each product the branch changed that are no test. */
  private static changedCodeOf({ products, changed }: ReadChange) {
    return products.map((product) => ({ place: product.place, paths: changed.filter((path) => isOf(product, path) && !matches(path, product.tests)) }));
  }

  /** Which paths are of any of those readings. */
  private async readerOf(change: string, reads: ReadingName[]): Promise<(path: string) => boolean> {
    const read = await this.read(change);
    const paths = new Set<string>();

    if (reads.includes("tests")) for (const path of CheckpointRepositoryImplementation.testsOf(read)) paths.add(path);

    if (reads.includes("code")) {
      for (const { place, paths: own } of CheckpointRepositoryImplementation.changedCodeOf(read))
        for (const path of [...own, ...(place ? this.places.reachedFrom(own, place) : [])]) paths.add(path);
    }

    return (path) => paths.has(path) || (reads.includes("product") && read.products.some((product) => isOf(product, path)));
  }

  async movedSince(change: string, basis: CheckpointBasisParams, reads: ReadingName[]): Promise<ReadingName[]> {
    const ids = await this.idsOf(change, reads);
    const moved: ReadingName[] = [];
    let changed: string[] | undefined;

    for (const reading of reads) {
      if (basis.reads[reading] !== ids[reading]) moved.push(reading);
      else if (PATH_READINGS.includes(reading)) {
        changed ??= this.git.changed(basis.tree, this.now());
        // What it was judged on is gone, so nothing says that it is the same.
        if (!changed || changed.some(await this.readerOf(change, [reading]))) moved.push(reading);
      }
    }

    return moved;
  }

  async attestedOf(change: string, { name, reads }: CheckpointDeclaration): Promise<CheckpointAttestedParams | undefined> {
    let newest: CheckpointAttestedParams | undefined;
    let asked = 0;

    for (const { id, checkpoint } of this.git.attesting()) {
      if (checkpoint?.change !== change || checkpoint.name !== name) continue;

      const moved = await this.movedSince(change, { tree: id, reads: checkpoint.reads }, reads);
      if (!moved.length) return { commit: id, moved };
      newest ??= { commit: id, moved };
      if (++asked >= LOOKED_BACK) break;
    }

    return newest;
  }

  /** A given file counts as changed also through what it imports, and what it imports is named beside it. The folder of a product stands for all its files. */
  async changedSince({ tree, reads }: CheckpointBasisParams, files: string[]): Promise<string[]> {
    const changed = this.git.changed(tree, this.now());
    if (!changed) return files;

    const differs = new Set(changed);
    const found = new Set<string>();
    const changes = await Promise.all([...this.asked].map(async (change) => [change, await this.read(change)] as const));

    // A tick of a task writes the plan, and git may ignore it and the delta specs: their ids say whether they moved.
    for (const [change, { plan, specs }] of changes) {
      const isMoved = async (reading: ReadingName) => reads[reading] !== undefined && reads[reading] !== (await this.idsOf(change, [reading]))[reading];

      differs.delete(plan.path);
      if (await isMoved("plan") || await isMoved("procedures")) differs.add(plan.path);
      if (!specs.some(({ path }) => differs.has(path)) && await isMoved("specs")) for (const { path } of specs) differs.add(path);
    }

    const products = changes.flatMap(([, read]) => read.products);

    for (const file of files) {
      const { place } = products.find((product) => isOf(product, file)) ?? {};
      const reached = (place ? this.places.reachedFrom([file], place) : []).filter((path) => differs.has(path));
      const held = products.some((product) => product.root === file && changed.some((path) => isOf(product, path)));

      if (differs.has(file) || reached.length || held) for (const path of [file, ...reached]) found.add(path);
    }

    return [...found];
  }

  async cellsOf(change: string, { run }: CheckpointDeclaration): Promise<CellParams[]> {
    if (!("families" in run)) return [];

    const read = await this.read(change);
    const cells = new Map<string, CellParams>();

    for (const name of run.families) {
      for (const product of read.products) {
        const family = product.families.find((declared) => declared.name === name);
        if (!family) continue;

        for (const { question, asks, layers } of family.questions) {
          for (const { unit, files, optional } of this.unitsOf(read, product, family.over, layers ?? family.layers)) {
            const named = [name, unit, question].join(" > ");
            // A unit no product owns is asked once.
            if (!cells.has(named)) cells.set(named, { cell: named, family: name, unit, question, asks, files, ...(optional ? { optional } : {}) });
          }
        }
      }
    }

    return [...cells.values()];
  }

  private unitsOf(read: ReadChange, product: ReadProduct, over: FamilyDeclaration["over"], layers: string[]): Unit[] {
    const placed = (within: string[]) => read.changed
      .filter((path) => isPlacedIn(product, within, path) && this.files.linesOf(path) !== undefined)
      .map((path) => ({ unit: path, files: [path] }));

    // The product is walked, so what changes in any of its files opens these again.
    switch (over) {
      case "requirements": return read.specs.flatMap((spec) => askedIn(spec).requirements);
      case "scenarios": return read.specs.flatMap((spec) => askedIn(spec).scenarios);
      case "changed-files": return placed(layers);
      case "entries": return placed(ENTRY_LAYERS);
      case "screens": return read.screens.filter((screen) => !screen.product || screen.product === product.name)
        .map(({ slug, spike }) => ({ unit: slug, files: [read.plan.path, ...(spike ? [spike] : []), product.root] }));
      case "steps": return read.procedures.flatMap(({ slug, environments, declined, steps }) =>
        environments.filter((environment) => WALKED.includes(environment)).flatMap((environment) => steps.map((_step, index) =>
          ({ unit: `${slug}@${environment} step ${index + 1}`, files: [read.plan.path, ...read.products.map(({ root }) => root)], optional: declined }))));
    }
  }

  async linesOf(change: string, declaration: CheckpointDeclaration, files: string[]): Promise<Record<string, number>> {
    const { plan, specs } = await this.read(change);
    const { reads } = declaration;
    const isRead = await this.readerOf(change, reads);

    const named = new Set([
      ...(await this.cellsOf(change, declaration)).flatMap((asked) => asked.files),
      ...(reads.includes("plan") || reads.includes("procedures") ? [plan.path] : []),
      ...(reads.includes("specs") ? specs.map(({ path }) => path) : []),
    ]);

    return Object.fromEntries(files.flatMap((file) => {
      const lines = named.has(file) || isRead(file) ? this.files.linesOf(file) : undefined;

      return lines === undefined ? [] : [[file, lines]];
    }));
  }

  async keptOf(change: string, checkpoint: string) {
    return this.files.read(change, checkpoint);
  }

  async keep(record: CheckpointRecordParams): Promise<void> {
    await this.update(record.change, record.checkpoint, () => record);
  }

  update(change: string, checkpoint: string, edit: (kept: CheckpointRecordParams | undefined) => CheckpointRecordParams): Promise<CheckpointRecordParams> {
    return this.files.locked(change, checkpoint, () => {
      const edited = edit(this.files.read(change, checkpoint));
      this.files.write(edited);

      return edited;
    });
  }

  async attest({ change, checkpoint, basis }: CheckpointRecordParams): Promise<{ commit: string } | { refused: string[] }> {
    this.forget();
    this.now();
    const { shipped, declared } = await this.read(change);
    const said = [...shipped, ...declared].find(({ name }) => name === checkpoint);
    if (!said) throw new QualityException(`no checkpoint of ${change} is called ${checkpoint}`, { cause: checkpoint });

    const reads = said.reads ? ReadingNameSchema.options.filter((reading) => said.reads!.includes(reading)) : READ_BY_DEFAULT;
    const uncommitted = this.git.uncommitted().filter(await this.readerOf(change, reads));
    if (uncommitted.length) return { refused: uncommitted.map((file) => `${file} is not committed`) };

    const moved = await this.movedSince(change, basis, reads);
    if (moved.length) return { refused: [`what it reads changed while it was judged (${moved.join(", ")}): verify it again`] };

    const head = this.git.headTree();
    if (!head) return { refused: ["this checkout has no commit yet, so nothing can attest what passed"] };

    const { id, tree } = this.git.commit({ checkpoint: { change, name: checkpoint, reads: basis.reads }, attests: [], ...this.git.ran(), tree: head }, []);
    this.forget();

    return tree === head ? { commit: id } : { refused: [`a hook of the project changed files of ${id}, which so attests nothing: verify it again`] };
  }

  async certify(change: string, { checkOnly }: { checkOnly: boolean }) {
    const certification = await this.runs.certify(change, checkOnly);
    if (!checkOnly) this.forget();
    this.certified.set(change, certification);

    return certification;
  }

  async runCommand({ command, root = ".", keys, minutes }: Extract<CheckpointRun, { kind: "command" }>) {
    const lacking = this.runs.unset(keys);
    if (lacking.length) return { status: null, output: "", lacking };

    const ran = await this.runs.command(command, root, minutes);
    this.forget();

    return { ...ran, lacking };
  }

  runAudit(change: string) {
    return this.runs.audit(change);
  }

  /** In a change of several products a workstream goes after its product, as a task names it. */
  async ownerOf(change: string, file: string): Promise<{ phase?: number; workstream: string } | undefined> {
    const { products, phases } = await this.read(change);

    for (const { name, layers } of products) {
      const owner = layers.find(({ patterns }) => matches(file, patterns));
      if (!owner) continue;

      const workstream = name && products.length > 1 ? `${name}/${owner.workstream}` : owner.workstream;
      const phase = phases.find((built) => built.workstream === workstream)?.number;

      return { ...(phase === undefined ? {} : { phase }), workstream };
    }

    return undefined;
  }

  async writeEvidence(verdict: VerdictParams, records: CheckpointRecordParams[]): Promise<string> {
    return this.files.evidence(verdict.change, evidenceOf(verdict, records));
  }

  async drop(change: string): Promise<void> {
    this.files.remove(change);
  }
}
