import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { PublishedStateParams } from "../../../shared/domain/schemas/change-files.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { PlanningException } from "../exceptions/planning.exceptions.ts";
import type { KeptPiecesParams, MergedPiecesParams } from "../schemas/change-pieces.schema.ts";
import { ChangeIssuesSchema, type ChangeFileParams, type ChangeIssuesParams, type IssueTextParams, type PublishedIssueParams, type SurroundingsParams } from "../schemas/change-issues.schema.ts";
import { ChangeLinksValueObject } from "./change-links.value-object.ts";
import { ChangePiecesValueObject } from "./change-pieces.value-object.ts";
import { PlanPiecesValueObject } from "./plan-pieces.value-object.ts";

const BODY_LIMIT = 65_536;
const TITLE_LIMIT = 256;
const PLAN = "plan.md";
const SPECS = "specs/";
const SPEC_FILE = "/spec.md";
const PLAN_LABEL = "plan";
const APPROVED_LABEL = "approved";
const BUILDING_LABEL = "building";
const CLOSED_LABEL = "closed";
const ARCHIVED_LABEL = "archived";
const MODULE_LABEL = "spec:";
const LABEL_LIMIT = 50;

const MARKER = /^<!-- factory:(change|file|note)(?: ([^\n]*?))? -->$/gm;
const NOTE = "<!-- factory:note -->";
// GitHub keeps an empty span everywhere; a table drops an empty comment, and mentions and links all the same.
const SEPARATOR = "<span></span>";

// A mention or an issue number, with the separators already between it and its name.
const REFERENCE = /(?<![A-Za-z0-9/])@(?:<span><\/span>)*(?=\w)|#(?:<span><\/span>)*(?=\d)/g;
const NEUTRALIZED = /(?<![A-Za-z0-9/])@(?:<span><\/span>)+(?=\w)|#(?:<span><\/span>)+(?=\d)/g;

// A number as long as any an issue will have, to know how much its links take before it exists.
const LONGEST_NUMBER = 9_999_999;

/** What tells the issues of one change apart: the phase or the delta spec each one holds, and neither for the plan's. */
type Identity = Pick<IssueTextParams, "phase" | "spec">;

/** A change as the issues that hold it: the plan's first, then one per phase and one per delta spec. Each slice of a file is marked, so they join back byte for byte. */
export class ChangeIssuesValueObject {
  readonly change!: string;
  readonly issues!: IssueTextParams[];
  readonly files!: ChangeFileParams[];
  readonly surroundings?: ChangeIssuesParams["surroundings"];

  constructor(props: ChangeIssuesParams) {
    validateSchema(this, ChangeIssuesSchema, props);
  }

  static fromFiles(change: string, files: ChangeFileParams[], surroundings: SurroundingsParams): ChangeIssuesValueObject {
    if (!files.some(({ path }) => path === PLAN)) throw new PlanningException(`${change} has no ${PLAN} to publish`);

    const issues = ChangeIssuesValueObject.written(change, files, surroundings);
    const written = new ChangeIssuesValueObject({ change, issues, files, surroundings: { others: [], ...surroundings } });
    const linked = written.linkedTo(issues.map((issue) => ({ ...issue, number: LONGEST_NUMBER, id: 0, open: true, labels: [] })));
    const long = linked.issues.find(({ body }) => [...body].length > BODY_LIMIT);

    if (long) {
      const holder = long.spec ?? (long.phase === null ? "the plan's own text" : `phase ${long.phase}`);
      const split = long.spec === null ? "split it in the plan" : "split it into specs of one use case each";

      throw new PlanningException(`${holder} of ${change} takes ${[...long.body].length} characters and an issue holds ${BODY_LIMIT}: ${split}`);
    }

    if (![issues, linked.issues].every((texts) => ChangeIssuesValueObject.same(ChangeIssuesValueObject.fromIssues(texts).files, files)))
      throw new PlanningException(`the issues of ${change} would not give its files back as they are: nothing is published`);

    return written;
  }

  /** An archived change as its issues: what they cannot hold is linked, so a commit has to hold it as it is. */
  static fromArchived(
    change: string, files: ChangeFileParams[], surroundings: SurroundingsParams & { origin: string },
  ): ChangeIssuesValueObject {
    const { others = [] } = surroundings;
    const loose = others.filter(({ committed }) => !committed);

    if (loose.length) {
      throw new PlanningException(
        `an issue cannot hold ${loose.map(({ path }) => path).join(", ")} and no commit holds it as it is: commit it first, so the archived plan can link it`,
      );
    }

    // The commit that archives the change is pushed right after it, with every file it holds.
    return ChangeIssuesValueObject.fromFiles(change, files, { ...surroundings, others: others.map((other) => ({ ...other, pushed: true })) });
  }

  static fromIssues(issues: IssueTextParams[]): ChangeIssuesValueObject {
    const ordered = [...issues].sort((left, right) => ChangeIssuesValueObject.rankOf(left) - ChangeIssuesValueObject.rankOf(right))
      // A body saved by the web editor comes back with carriage returns on every line.
      .map((issue) => /^<!-- factory:[^\n]*-->\r\n/.test(issue.body) ? { ...issue, body: issue.body.replaceAll("\r\n", "\n") } : issue);

    const plan = ordered.find(ChangeIssuesValueObject.isPlan);
    const change = plan && [...plan.body.matchAll(MARKER)].find((marker) => marker[1] === "change")?.[2];
    if (!change) throw new PlanningException("the issue holds no plan");

    return new ChangeIssuesValueObject({ change, issues: ordered, files: ChangeIssuesValueObject.joined(change, ordered) });
  }

  get approved(): boolean {
    const plan = this.files.find(({ path }) => path === PLAN);

    return plan !== undefined && parsePlan(plan.text).approvedAt !== undefined;
  }

  /** An archived change leaves the checkout, so what GitHub holds has to give its files back first. */
  requireHeldBy(published: IssueTextParams[]): void {
    if (!ChangeIssuesValueObject.same(ChangeIssuesValueObject.fromIssues(published).files, this.files))
      throw new PlanningException(`the issues of ${this.change} do not give its files back as they are: its files stay here`);
  }

  /** What a checkout records once these issues are written on `holders`, in their order; what it left as GitHub holds it stays as it was kept. */
  recordedAs(holders: PublishedIssueParams[], left: PublishedIssueParams[] = [], state: PublishedStateParams | null = null): PublishedStateParams {
    const { fingerprints } = new ChangePiecesValueObject({ files: this.files });
    const kept = ChangeIssuesValueObject.keptPieces(state);
    const own = Object.keys(fingerprints);
    const issues: PublishedStateParams["issues"] = {};
    const pieces: NonNullable<PublishedStateParams["pieces"]> = {};

    for (const [index, issue] of this.issues.entries()) {
      const { number } = holders[index]!;
      if (left.some((other) => other.number === number)) continue;

      issues[number] = ChangeFilesValueObject.fingerprintOf(issue.body);
      for (const piece of ChangeIssuesValueObject.heldBy(issue, own)) pieces[piece] = { issue: number, text: fingerprints[piece]! };
    }

    for (const issue of left) {
      const before = state?.issues[issue.number];
      if (before !== undefined) issues[issue.number] = before;

      for (const [piece, text] of Object.entries(kept ?? fingerprints))
        if (ChangeIssuesValueObject.heldBy(issue, [piece]).length) pieces[piece] = { issue: issue.number, text };
    }

    return { files: new ChangeFilesValueObject({ change: this.change, files: this.files }).fingerprint, issues, pieces };
  }

  /** What a checkout records once it fetched these issues: each one as GitHub holds it, except a piece that waits to be merged, which stays as it was kept. */
  fetchedAs(published: PublishedIssueParams[], state: PublishedStateParams | null, unmerged: string[]): PublishedStateParams {
    const waiting = published.filter((issue) => ChangeIssuesValueObject.heldBy(issue, unmerged).length);
    const kept = ChangeIssuesValueObject.keptPieces(state);
    const { fingerprints } = new ChangePiecesValueObject({ files: this.files });

    const issues = published.flatMap((issue) => {
      const text = waiting.includes(issue) ? state?.issues[issue.number] : ChangeFilesValueObject.fingerprintOf(issue.body);

      return text === undefined ? [] : [[issue.number, text] as const];
    });

    const pieces = published.flatMap((issue) => ChangeIssuesValueObject.heldBy(issue, Object.keys(fingerprints)).flatMap((piece) => {
      const text = unmerged.includes(piece) ? kept?.[piece] : fingerprints[piece];

      return text === undefined ? [] : [[piece, { issue: issue.number, text }] as const];
    }));

    return {
      files: new ChangeFilesValueObject({ change: this.change, files: this.files }).fingerprint,
      issues: Object.fromEntries(issues),
      pieces: Object.fromEntries(pieces),
    };
  }

  /** The ones of these pieces an issue holds: the plan's also holds the records. */
  private static heldBy({ phase, spec }: Identity, pieces: string[]): string[] {
    if (spec !== null) return pieces.filter((piece) => piece === spec);
    if (phase !== null) return pieces.filter((piece) => piece === ChangePiecesValueObject.phaseNamed(phase));

    return pieces.filter((piece) => !piece.startsWith(SPECS) && !ChangePiecesValueObject.isPhase(piece));
  }

  /** The fingerprint of each piece a checkout kept; undefined in a state written before they were kept. */
  static keptPieces(state: PublishedStateParams | null): KeptPiecesParams | undefined {
    return state?.pieces && Object.fromEntries(Object.entries(state.pieces).map(([piece, { text }]) => [piece, text]));
  }

  /** The same issues, with the plan's list and every link of their texts leading to the ones `holders` already hold. */
  linkedTo(holders: PublishedIssueParams[]): ChangeIssuesValueObject {
    if (!this.surroundings) return this;

    const issues = ChangeIssuesValueObject.written(this.change, this.files, this.surroundings, holders);

    return new ChangeIssuesValueObject({ change: this.change, issues, files: this.files, surroundings: this.surroundings });
  }

  /** The files of the change that no issue holds and GitHub does not have yet. */
  get missing(): string[] {
    return (this.surroundings?.others ?? []).filter(({ pushed }) => !pushed).map(({ path }) => path);
  }

  changedSince(published: PublishedIssueParams[]): IssueTextParams[] {
    return this.issues.filter((issue) => {
      const before = published.find((candidate) => ChangeIssuesValueObject.holdsSame(candidate, issue));

      return !before || before.title !== issue.title || before.body !== issue.body;
    });
  }

  /**
   * The published issues somebody edited since this checkout last saw them: the ones it changed too, which only a merge settles, and the
   * ones to leave as GitHub holds them.
   */
  settle(published: PublishedIssueParams[], state: PublishedStateParams | null): { both: PublishedIssueParams[]; left: PublishedIssueParams[] } {
    // A publication cut short leaves the plan without its links, so both of its texts are this checkout's.
    const own = [...this.issues, ...this.linkedTo(published).issues];

    const edited = published.filter((before) =>
      state?.issues[before.number] !== ChangeFilesValueObject.fingerprintOf(before.body)
      && !own.some((issue) => ChangeIssuesValueObject.holdsSame(issue, before) && issue.body === before.body));

    const changed = this.changedHere(state);
    const isBoth = (issue: PublishedIssueParams) => ChangeIssuesValueObject.heldBy(issue, changed).length > 0;

    return { both: edited.filter(isBoth), left: edited.filter((issue) => !isBoth(issue)) };
  }

  /** Refuses to go on over these issues, which GitHub changed. */
  requireMerged(edited: PublishedIssueParams[]): void {
    if (!edited.length) return;

    const numbers = edited.map(({ number }) => `#${number}`).join(", ");

    throw new PlanningException(
      `${numbers} changed in GitHub since this checkout last saw it: run \`pnpm exec factory artifact fetch ${this.change}\`, and publish with --merged once both versions are merged`,
    );
  }

  /** The pieces this checkout changed since it last published or fetched; every one when it kept none and its files are not the ones it recorded. */
  private changedHere(state: PublishedStateParams | null): string[] {
    const kept = ChangeIssuesValueObject.keptPieces(state);
    if (!kept && new ChangeFilesValueObject({ change: this.change, files: this.files }).isRecordedIn(state)) return [];

    return new ChangePiecesValueObject({ files: this.files, kept }).changed;
  }

  /** The published issues of the phases and the delta specs this change no longer has. */
  leftIn(published: PublishedIssueParams[]): PublishedIssueParams[] {
    return published.filter((before) => !this.issues.some((issue) => ChangeIssuesValueObject.holdsSame(issue, before)));
  }

  /** `local` with every piece only these issues changed, over what the checkout kept. */
  mergedInto(local: ChangeFileParams[], published: PublishedIssueParams[], state: PublishedStateParams | null): MergedPiecesParams {
    const here = new ChangePiecesValueObject({ files: local });
    const there = new ChangePiecesValueObject({ files: this.files });
    if (!local.length) return { files: this.files, updated: Object.keys(there.fingerprints), incoming: [] };

    const recorded = new ChangeFilesValueObject({ change: this.change, files: local }).isRecordedIn(state) ? here.fingerprints : undefined;
    const unedited = published.every(({ number, body }) => state?.issues[number] === ChangeFilesValueObject.fingerprintOf(body)) ? there.fingerprints : undefined;

    const kept = ChangeIssuesValueObject.keptPieces(state) ?? recorded ?? unedited;

    return new ChangePiecesValueObject({ files: local, kept }).mergedWith(there);
  }

  /** The name the change was archived under; null while it is open. */
  get origin(): string | null {
    const plan = this.issues.find(ChangeIssuesValueObject.isPlan);

    return /^Archived as `([^`\n]+)`\.$/m.exec(plan?.body.split(/^<!-- factory:file /m)[0] ?? "")?.[1] ?? null;
  }

  /** The labels of the plan's issue: what the plan says, the modules of its specs and the labels people added. */
  labels(current: string[]): string[] {
    const own = [PLAN_LABEL, APPROVED_LABEL, ARCHIVED_LABEL, ...(this.origin ? [BUILDING_LABEL] : [])];
    const kept = current.filter((label) => !own.includes(label) && !label.startsWith(MODULE_LABEL));

    return [
      PLAN_LABEL,
      ...(this.approved ? [APPROVED_LABEL] : []),
      ...(this.origin ? [ARCHIVED_LABEL] : []),
      ...this.modules.map((module) => `${MODULE_LABEL}${module}`.slice(0, LABEL_LIMIT)),
      ...kept,
    ];
  }

  /** The labels of the issue of a phase: `closed` exactly when none of its tasks is pending, `building` only while one is, and the ones it holds. */
  phaseLabels({ phase }: Identity, current: string[]): string[] {
    const plan = this.files.find(({ path }) => path === PLAN);
    const tasks = phase === null || !plan ? [] : parsePlan(plan.text).phases[phase - 1]?.tasks ?? [];
    if (!tasks.length) return current;

    const closed = tasks.every(({ done }) => done);
    const kept = current.filter((label) => label !== CLOSED_LABEL && !(closed && label === BUILDING_LABEL));

    return closed ? [...kept, CLOSED_LABEL] : kept;
  }

  /** The modules of the delta specs: the path of each one without its use case. */
  private get modules(): string[] {
    const modules = this.files.flatMap(({ path }) => /^specs\/(.+)\/[^/]+\/[^/]+$/.exec(path)?.[1] ?? []);

    return [...new Set(modules)].sort();
  }

  private static isPlan({ phase, spec }: Identity): boolean {
    return phase === null && spec === null;
  }

  static holdsSame(left: Identity, right: Identity): boolean {
    return left.phase === right.phase && left.spec === right.spec;
  }

  /** The plan first, then its phases in order, then its specs as they come. */
  private static rankOf({ phase, spec }: Identity): number {
    return spec === null ? phase ?? 0 : Number.MAX_SAFE_INTEGER;
  }

  private static same(left: ChangeFileParams[], right: ChangeFileParams[]): boolean {
    return left.length === right.length
      && left.every(({ path, text }) => right.some((other) => other.path === path && other.text === text));
  }

  private static written(
    change: string, files: ChangeFileParams[], { addresses, others = [], origin }: SurroundingsParams, holders: PublishedIssueParams[] = [],
  ): IssueTextParams[] {
    const plan = PlanPiecesValueObject.from(files.find(({ path }) => path === PLAN)!.text);
    const specs = files.filter(({ path }) => path.startsWith(SPECS));
    const records = files.filter(({ path }) => path !== PLAN && !path.startsWith(SPECS));
    const numberOf = (identity: Identity) => holders.find((holder) => ChangeIssuesValueObject.holdsSame(holder, identity))?.number;
    const parent = numberOf({ phase: null, spec: null });

    const links = new ChangeLinksValueObject({
      change,
      addresses,
      others,
      pieces: [
        { path: PLAN, text: `${plan.head}\n${plan.tail}`, number: parent },
        ...plan.phases.map((text, index) => ({ path: PLAN, text, number: numberOf({ phase: index + 1, spec: null }) })),
        ...specs.map(({ path, text }) => ({ path, text, number: numberOf({ phase: null, spec: path }) })),
        ...records.map(({ path, text }) => ({ path, text, number: parent })),
      ],
    });

    const slice = (path: string, order: number, text: string) => ChangeIssuesValueObject.slice(path, order, links.linked(path, text));
    const before = [plan.opening, plan.sections].filter(Boolean);
    const [opening = "", ...sections] = plan.opening ? before : ["", ...before];
    const first = opening ? 2 : 1;

    const children = [
      ...plan.phases.map((text, index): IssueTextParams => ({
        phase: index + 1,
        spec: null,
        title: plan.titles[index]!.slice(0, TITLE_LIMIT),
        body: `${slice(PLAN, first + sections.length + index, text)}${NOTE}`,
      })),
      ...specs.map(({ path, text }) => ChangeIssuesValueObject.deltaSpec(path, slice(path, 1, text), addresses, origin !== undefined)),
    ];

    const body = [
      `<!-- factory:change ${change} -->\n`,
      origin === undefined ? "" : ChangeIssuesValueObject.note(`\nArchived as \`${origin}\`.\n`),
      plan.front === undefined ? "" : ChangeIssuesValueObject.fold("front matter", ChangeIssuesValueObject.fenced(PLAN, plan.front)),
      opening && slice(PLAN, 1, opening),
      ChangeIssuesValueObject.index(children, holders),
      ...sections.map((text, index) => slice(PLAN, first + index, text)),
      plan.tail && slice(PLAN, first + sections.length + plan.phases.length, plan.tail),
      ChangeIssuesValueObject.otherFiles(others),
      ...records.map((file) => ChangeIssuesValueObject.fold(file.path, ChangeIssuesValueObject.fenced(file.path, file.text))),
      NOTE,
    ].join("");

    const title = /^# (.+)$/m.exec(plan.head)?.[1]?.trim() || change;

    return [{ phase: null, spec: null, title: title.slice(0, TITLE_LIMIT), body }, ...children];
  }

  /** The files no issue holds: a link to each one GitHub has, and the name of the rest. */
  private static otherFiles(others: NonNullable<SurroundingsParams["others"]>): string {
    if (!others.length) return "";

    const lines = others.map(({ path, url, pushed }) => pushed ? `- [${path}](${url})` : `- ${path}, not in GitHub yet`);

    return ChangeIssuesValueObject.note(`\n**Other files**\n\n${lines.join("\n")}\n`);
  }

  private static note(text: string): string {
    return `${NOTE}\n${text}\n`;
  }

  private static fold(label: string, content: string): string {
    return `${ChangeIssuesValueObject.note(`\n<details><summary>${label}</summary>\n`)}${content}${ChangeIssuesValueObject.note("\n</details>\n")}`;
  }

  /**
   * A delta spec alone in its issue: the standing spec it goes to, then its text. The merge of an archived change takes the spec to its
   * place and nobody publishes it again, so its link is written before it opens.
   */
  private static deltaSpec(path: string, slice: string, addresses: SurroundingsParams["addresses"], archived: boolean): IssueTextParams {
    const goesTo = path.slice(SPECS.length);
    const name = goesTo.endsWith(SPEC_FILE) ? goesTo.slice(0, -SPEC_FILE.length) : goesTo;
    const standing = `openspec/specs/${goesTo}`;

    const place = archived || addresses.standing.includes(goesTo)
      ? `[${standing}](${addresses.files}/${encodeURI(standing)})`
      : `${standing}, not in GitHub yet`;

    return {
      phase: null,
      spec: path,
      title: `Spec: ${name}`.slice(0, TITLE_LIMIT),
      body: `${ChangeIssuesValueObject.note(`\nGoes to ${place}.\n`)}${slice}${NOTE}`,
    };
  }

  /** The list of the plan's children, in a note no file includes: the number of each one once an issue holds it, which GitHub shows with its title. */
  private static index(children: IssueTextParams[], holders: PublishedIssueParams[] = []): string {
    const listed = (title: string, group: IssueTextParams[]): string => {
      if (!group.length) return "";

      const lines = group.map((child) => {
        const holder = holders.find((candidate) => ChangeIssuesValueObject.holdsSame(candidate, child));

        return `- ${holder ? `#${holder.number}` : ChangeIssuesValueObject.neutralized(child.title)}`;
      });

      return `\n**${title}**\n\n${lines.join("\n")}\n`;
    };

    const lists = listed("Phases, in order", children.filter(({ spec }) => spec === null))
      + listed("Specs", children.filter(({ spec }) => spec !== null));

    return lists && ChangeIssuesValueObject.note(lists);
  }

  /** A slice of Markdown, numbered from 1 in the order its file reads. */
  private static slice(path: string, order: number, text: string): string {
    return `<!-- factory:file ${path} ${order} -->\n${ChangeIssuesValueObject.escaped(ChangeIssuesValueObject.neutralized(text))}\n`;
  }

  /** A slice shown as code, numbered 0: the front matter and the records. */
  private static fenced(path: string, text: string): string {
    const longest = Math.max(2, ...[...text.matchAll(/^[ \t]*(`{3,})/gm)].map((run) => run[1]!.length));
    const fence = "`".repeat(longest + 1);
    const language = path.endsWith(".json") ? "json" : "yaml";

    return `<!-- factory:file ${path} 0 -->\n${fence}${language}\n${ChangeIssuesValueObject.escaped(text)}\n${fence}\n`;
  }

  private static joined(change: string, issues: IssueTextParams[]): ChangeFileParams[] {
    const found = new Map<string, Map<number, string>>();

    for (const { body } of issues) {
      const markers = [...body.matchAll(MARKER)];

      markers.forEach((marker, index) => {
        if (marker[1] !== "file") return;

        const [path = "", order = ""] = (marker[2] ?? "").split(" ");
        const segment = body.slice(marker.index + marker[0].length + 1, markers[index + 1]?.index ?? body.length).replace(/\n$/, "");

        const text = Number(order) === 0
          ? ChangeIssuesValueObject.unescaped(segment.slice(segment.indexOf("\n") + 1, segment.lastIndexOf("\n")))
          : ChangeLinksValueObject.written(ChangeIssuesValueObject.restored(ChangeIssuesValueObject.unescaped(segment)));

        found.set(path, (found.get(path) ?? new Map()).set(Number(order), text));
      });
    }

    return [...found].sort(([left], [right]) => left.localeCompare(right)).map(([path, slices]) => {
      const orders = [...slices.keys()].sort((left, right) => left - right);

      if (orders.some((order, index) => order !== orders[0]! + index))
        throw new PlanningException(`the issues of ${change} lack a part of ${path}`);

      return { path, text: orders.map((order) => slices.get(order)!).join("") };
    });
  }

  /** A line of the text that reads like a marker gets a backslash, so it is not taken for one. */
  private static escaped(text: string): string {
    return text.replace(/^\\*<!-- factory:/gm, "\\$&");
  }

  private static unescaped(text: string): string {
    return text.replace(/^\\(\\*<!-- factory:)/gm, "$1");
  }

  private static neutralized(text: string): string {
    return ChangeIssuesValueObject.outsideLiterals(text, (prose) =>
      prose.replace(REFERENCE, (reference) => `${reference[0]}${SEPARATOR}${reference.slice(1)}`));
  }

  private static restored(text: string): string {
    return ChangeIssuesValueObject.outsideLiterals(text, (prose) =>
      prose.replace(NEUTRALIZED, (reference) => `${reference[0]}${reference.slice(1 + SEPARATOR.length)}`));
  }

  private static outsideLiterals(text: string, edit: (prose: string) => string): string {
    let result = "";
    let read = 0;

    for (const literal of PlanPiecesValueObject.literalsOf(text)) {
      result += edit(text.slice(read, literal.index)) + literal[0];
      read = literal.index + literal[0].length;
    }

    return result + edit(text.slice(read));
  }
}
