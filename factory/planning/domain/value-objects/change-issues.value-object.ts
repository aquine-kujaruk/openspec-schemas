import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { PublishedStateParams } from "../../../shared/domain/schemas/change-files.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { PlanningException } from "../exceptions/planning.exceptions.ts";
import { ChangeIssuesSchema, type ChangeFileParams, type ChangeIssuesParams, type IssueTextParams, type PublishedIssueParams } from "../schemas/change-issues.schema.ts";

const BODY_LIMIT = 65_536;
const TITLE_LIMIT = 256;
const PLAN = "plan.md";
const SPECS = "specs/";
const SPEC_FILE = "/spec.md";
const PLAN_LABEL = "plan";
const APPROVED_LABEL = "approved";
const BUILDING_LABEL = "building";
const ARCHIVED_LABEL = "archived";
const MODULE_LABEL = "spec:";
const LABEL_LIMIT = 50;

const MARKER = /^<!-- factory:(change|file|note)(?: ([^\n]*?))? -->$/gm;
const NOTE = "<!-- factory:note -->";
// GitHub keeps an empty span everywhere; a table drops an empty comment, and mentions and links all the same.
const SEPARATOR = "<span></span>";

// What GitHub shows as written: fenced blocks, code spans, comments and link targets.
const LITERAL = /^[ \t>]*(?:(`{3,})[^`\n]*|(~{3,})[^\n]*)$[\s\S]*?(?:^[ \t>]*(?:\1|\2)[`~]*[ \t\r]*$|(?![\s\S]))|(?<!`)(`+)(?!`)(?:(?!\n[ \t\r]*\n)[\s\S])*?(?<!`)\3(?!`)|`+|<!--[\s\S]*?-->|\]\([^()\s]*\)|https?:\/\/[^\s<>()`]+/gm;

// A mention or an issue number, with the separators already between it and its name.
const REFERENCE = /(?<![A-Za-z0-9/])@(?:<span><\/span>)*(?=\w)|#(?:<span><\/span>)*(?=\d)/g;
const NEUTRALIZED = /(?<![A-Za-z0-9/])@(?:<span><\/span>)+(?=\w)|#(?:<span><\/span>)+(?=\d)/g;

type Slices = { front?: string; head: string; phases: string[]; tail: string };
type OtherFile = { path: string; url: string };
type ArchivedFile = OtherFile & { committed: boolean };

/** What an issue says besides its files: where the standing specs are, the files it cannot hold and the name the change was archived under. */
type Surroundings = { standing: string; others?: OtherFile[]; origin?: string };

/** What tells the issues of one change apart: the phase or the delta spec each one holds, and neither for the plan's. */
type Identity = Pick<IssueTextParams, "phase" | "spec">;

/** A change as the issues that hold it: the plan's first, then one per phase and one per delta spec. Each slice of a file is marked, so they join back byte for byte. */
export class ChangeIssuesValueObject {
  readonly change!: string;
  readonly issues!: IssueTextParams[];
  readonly files!: ChangeFileParams[];

  constructor(props: ChangeIssuesParams) {
    validateSchema(this, ChangeIssuesSchema, props);
  }

  static fromFiles(change: string, files: ChangeFileParams[], surroundings: Surroundings): ChangeIssuesValueObject {
    const plan = files.find(({ path }) => path === PLAN);
    if (!plan) throw new PlanningException(`${change} has no ${PLAN} to publish`);

    const issues = ChangeIssuesValueObject.written(change, plan.text, files.filter(({ path }) => path !== PLAN), surroundings);
    const long = issues.find(({ body }) => [...body].length > BODY_LIMIT);

    if (long) {
      const holder = long.spec ?? (long.phase === null ? "the plan's own text" : `phase ${long.phase}`);
      const split = long.spec === null ? "split it in the plan" : "split it into specs of one use case each";

      throw new PlanningException(`${holder} of ${change} takes ${[...long.body].length} characters and an issue holds ${BODY_LIMIT}: ${split}`);
    }

    const joined = ChangeIssuesValueObject.fromIssues(issues);

    if (!ChangeIssuesValueObject.same(joined.files, files))
      throw new PlanningException(`the issues of ${change} would not give its files back as they are: nothing is published`);

    return new ChangeIssuesValueObject({ change, issues, files });
  }

  /** An archived change as its issues: what they cannot hold is linked, so a commit has to hold it as it is. */
  static fromArchived(
    change: string, files: ChangeFileParams[], surroundings: { standing: string; others: ArchivedFile[]; origin: string },
  ): ChangeIssuesValueObject {
    const loose = surroundings.others.filter(({ committed }) => !committed);

    if (loose.length) {
      throw new PlanningException(
        `an issue cannot hold ${loose.map(({ path }) => path).join(", ")} and no commit holds it as it is: commit it first, so the archived plan can link it`,
      );
    }

    return ChangeIssuesValueObject.fromFiles(change, files, surroundings);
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

  /** What a checkout records once these issues are written under `numbers`, in their order. */
  recordedAs(numbers: number[]): PublishedStateParams {
    return {
      files: new ChangeFilesValueObject({ change: this.change, files: this.files }).fingerprint,
      issues: Object.fromEntries(this.issues.map(({ body }, index) => [numbers[index]!, ChangeFilesValueObject.fingerprintOf(body)])),
    };
  }

  /** The same issues, with the plan's list of its phases and specs linking the ones `holders` already hold. */
  linkedTo(holders: PublishedIssueParams[]): ChangeIssuesValueObject {
    const [plan, ...children] = this.issues;
    const unlinked = ChangeIssuesValueObject.index(children);
    if (!plan || !unlinked) return this;

    const body = plan.body.replace(unlinked, () => ChangeIssuesValueObject.index(children, holders));

    return new ChangeIssuesValueObject({ change: this.change, issues: [{ ...plan, body }, ...children], files: this.files });
  }

  changedSince(published: PublishedIssueParams[]): IssueTextParams[] {
    return this.issues.filter((issue) => {
      const before = published.find((candidate) => ChangeIssuesValueObject.holdsSame(candidate, issue));

      return !before || before.title !== issue.title || before.body !== issue.body;
    });
  }

  /** Refuses to overwrite a published issue somebody edited since this checkout last saw it. */
  requireUnedited(published: PublishedIssueParams[], state: PublishedStateParams | null): void {
    // A publication cut short leaves the plan without its links, so both of its texts are this checkout's.
    const own = [...this.issues, ...this.linkedTo(published).issues];

    const edited = published.filter((before) =>
      state?.issues[before.number] !== ChangeFilesValueObject.fingerprintOf(before.body)
      && !own.some((issue) => ChangeIssuesValueObject.holdsSame(issue, before) && issue.body === before.body));

    if (!edited.length) return;

    const numbers = edited.map(({ number }) => `#${number}`).join(", ");

    throw new PlanningException(
      `${numbers} changed in GitHub since this checkout last saw it: run \`pnpm exec factory artifact fetch ${this.change}\`, and publish with --merged once both versions are merged`,
    );
  }

  /** The published issues of the phases and the delta specs this change no longer has. */
  leftIn(published: PublishedIssueParams[]): PublishedIssueParams[] {
    return published.filter((before) => !this.issues.some((issue) => ChangeIssuesValueObject.holdsSame(issue, before)));
  }

  /** True when no issue differs from what this checkout last published or fetched. */
  isRecordedIn(published: PublishedIssueParams[], state: PublishedStateParams | null): boolean {
    return state !== null
      && Object.keys(state.issues).length === published.length
      && published.every(({ number, body }) => state.issues[number] === ChangeFilesValueObject.fingerprintOf(body));
  }

  /** True when writing these files over `local` loses nothing this checkout wrote. */
  canReplace(local: ChangeFileParams[], state: PublishedStateParams | null): boolean {
    return !local.length
      || ChangeIssuesValueObject.same(local, this.files)
      || new ChangeFilesValueObject({ change: this.change, files: local }).isRecordedIn(state);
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
    change: string, plan: string, files: ChangeFileParams[], { standing, others = [], origin }: Surroundings,
  ): IssueTextParams[] {
    const { front, head, phases, tail } = ChangeIssuesValueObject.slices(plan);

    const phaseIssues = phases.map((text, index): IssueTextParams => ({
      phase: index + 1,
      spec: null,
      title: ChangeIssuesValueObject.titleOf(text, `Phase ${index + 1}`),
      body: `${ChangeIssuesValueObject.slice(PLAN, index + 2, text)}${NOTE}`,
    }));

    const specs = files.filter(({ path }) => path.startsWith(SPECS));
    const children = [...phaseIssues, ...specs.map((file) => ChangeIssuesValueObject.deltaSpec(file, standing))];
    const records = files.filter(({ path }) => !path.startsWith(SPECS));

    const body = [
      `<!-- factory:change ${change} -->\n`,
      origin === undefined ? "" : ChangeIssuesValueObject.note(`\nArchived as \`${origin}\`.\n`),
      front === undefined ? "" : ChangeIssuesValueObject.fold("front matter", ChangeIssuesValueObject.fenced(PLAN, front)),
      ChangeIssuesValueObject.slice(PLAN, 1, head),
      ChangeIssuesValueObject.index(children),
      tail ? ChangeIssuesValueObject.slice(PLAN, phases.length + 2, tail) : "",
      others.length ? ChangeIssuesValueObject.note(`\n**Other files**\n\n${others.map(({ path, url }) => `- [${path}](${url})`).join("\n")}\n`) : "",
      ...records.map((file) => ChangeIssuesValueObject.fold(file.path, ChangeIssuesValueObject.fenced(file.path, file.text))),
      NOTE,
    ].join("");

    const title = /^# (.+)$/m.exec(head)?.[1]?.trim() || change;

    return [{ phase: null, spec: null, title: title.slice(0, TITLE_LIMIT), body }, ...children];
  }

  private static slices(plan: string): Slices {
    const front = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(plan)?.[0];
    const text = plan.slice(front?.length ?? 0);
    const visible = text.replace(LITERAL, (literal) => literal.replace(/[^\n]/g, " "));
    const starts: number[] = [];
    let end = text.length;
    let inPhases = false;

    for (const heading of visible.matchAll(/^(#{1,3}) [^\n]*$/gm)) {
      if (heading[1]!.length < 3) {
        if (starts.length) {
          end = heading.index;
          break;
        }

        inPhases = heading[0].trim().toLowerCase() === "## phases";
      } else if (inPhases && /^### Phase\b/.test(heading[0])) starts.push(heading.index);
    }

    return {
      front,
      head: text.slice(0, starts[0] ?? text.length),
      phases: starts.map((start, index) => text.slice(start, starts[index + 1] ?? end)),
      tail: starts.length ? text.slice(end) : "",
    };
  }

  private static titleOf(phase: string, fallback: string): string {
    return (/^### (.+)$/m.exec(phase)?.[1]?.trim() || fallback).slice(0, TITLE_LIMIT);
  }

  private static note(text: string): string {
    return `${NOTE}\n${text}\n`;
  }

  private static fold(label: string, content: string): string {
    return `${ChangeIssuesValueObject.note(`\n<details><summary>${label}</summary>\n`)}${content}${ChangeIssuesValueObject.note("\n</details>\n")}`;
  }

  /** A delta spec alone in its issue: the standing spec it goes to, then its text. */
  private static deltaSpec({ path, text }: ChangeFileParams, standing: string): IssueTextParams {
    const goesTo = path.slice(SPECS.length);
    const name = goesTo.endsWith(SPEC_FILE) ? goesTo.slice(0, -SPEC_FILE.length) : goesTo;
    const link = ChangeIssuesValueObject.note(`\nGoes to [openspec/specs/${goesTo}](${standing}/${encodeURI(goesTo)}).\n`);

    return {
      phase: null,
      spec: path,
      title: `Spec: ${name}`.slice(0, TITLE_LIMIT),
      body: `${link}${ChangeIssuesValueObject.slice(path, 1, text)}${NOTE}`,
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
          : ChangeIssuesValueObject.restored(ChangeIssuesValueObject.unescaped(segment));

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

    for (const literal of text.matchAll(LITERAL)) {
      result += edit(text.slice(read, literal.index)) + literal[0];
      read = literal.index + literal[0].length;
    }

    return result + edit(text.slice(read));
  }
}
