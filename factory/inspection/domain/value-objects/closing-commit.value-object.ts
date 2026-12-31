import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { CertificateSubjectSchema, ClosingCommitSchema, type CertificateSubjectParams, type ClosingCommitParams, type PassedCheckParams, type PassedTestParams } from "../schemas/certificate.schema.ts";

type Attests = ClosingCommitParams["attests"];

const STAGE = "Factory-Stage";
const CHECKPOINT = "Factory-Checkpoint";
const READS = "Factory-Reads";
const ATTESTS = "Factory-Attests";
const RULES = "Factory-Rules";
const NODE = "Factory-Node";
const TREE = "Factory-Tree";

const TRAILER = /^(Factory-[A-Z][a-z]+): (.+)$/;
const SUBJECT_LINE = /^(?:feat|chore)\([^)]*\): (?:phase \d+, )?(.*)$/;
const TEST_LINE = /^passed (\S+) (.+?) › (.*?) › (.*)$/;
const READING = /^([^=\s]+)=(\S+)$/;
const COUNTED = /^([^=\s]+)=(\d+)$/;
const NONE = "-";

/** What a commit of the factory says that passed, and on which tree. */
export class ClosingCommitValueObject {
  readonly closes?: ClosingCommitParams["closes"];
  readonly checkpoint?: ClosingCommitParams["checkpoint"];
  readonly attests!: Attests;
  readonly rules!: string;
  readonly node!: string;
  readonly tree!: string;

  constructor(props: ClosingCommitParams) {
    validateSchema(this, ClosingCommitSchema, props);
  }

  /** Undefined for a message with no trailer of the factory, and for one whose tree is not the tree of its commit. */
  static read({ tree, message }: { id: string; tree: string; message: string }): ClosingCommitValueObject | undefined {
    const said = ClosingCommitValueObject.trailersOf(message);
    const [named] = said.get(TREE) ?? [];
    if (!named || named !== tree) return undefined;

    const attests = ClosingCommitValueObject.attestsOf(said.get(ATTESTS) ?? [], message);
    const closes = ClosingCommitValueObject.closedBy(message);
    const checkpoint = ClosingCommitValueObject.checkpointOf(said);

    return new ClosingCommitValueObject({ ...(closes ? { closes } : {}), ...(checkpoint ? { checkpoint } : {}), attests, rules: said.get(RULES)?.[0] ?? "", node: said.get(NODE)?.[0] ?? "", tree });
  }

  /** The phase a message says it closes, whatever the tree of its commit: a rebase undoes what it attests and not that the phase was closed. */
  static closedBy(message: string): ClosingCommitParams["closes"] {
    const [, change, phase] = /^(\S+) (\d+)$/.exec(ClosingCommitValueObject.trailersOf(message).get(STAGE)?.[0] ?? "") ?? [];
    if (!change || !phase) return undefined;

    return { change, phase: Number(phase), title: SUBJECT_LINE.exec(message.split("\n")[0]!)?.[1] ?? "" };
  }

  private static checkpointOf(said: Map<string, string[]>): ClosingCommitParams["checkpoint"] {
    const [, change, name] = /^(\S+) (\S+)$/.exec(said.get(CHECKPOINT)?.[0] ?? "") ?? [];
    if (!change || !name) return undefined;

    const reads = (said.get(READS) ?? []).flatMap((line) => {
      const [, reading, id] = READING.exec(line) ?? [];

      return reading && id ? [[reading, id] as const] : [];
    });

    return { change, name, reads: Object.fromEntries(reads) };
  }

  /** The trailers of the last paragraph of a message: a text that names one elsewhere says nothing. */
  private static trailersOf(message: string): Map<string, string[]> {
    const found = new Map<string, string[]>();

    for (const line of message.trimEnd().split(/\n\s*\n/).at(-1)!.split("\n")) {
      const [, name, value] = TRAILER.exec(line.trimEnd()) ?? [];
      if (name && value) found.set(name, [...(found.get(name) ?? []), value]);
    }

    return found;
  }

  /** The tests are listed in the order of what attests them, so each line takes as many of its kind as it counts. */
  private static attestsOf(lines: string[], message: string): Attests {
    const listed = new Map<string, PassedTestParams[]>();

    for (const line of message.split("\n")) {
      const [, kind, file, group, title] = TEST_LINE.exec(line) ?? [];
      if (kind) listed.set(kind, [...(listed.get(kind) ?? []), { file: file!, group: group!, title: title! }]);
    }

    return lines.flatMap((line) => {
      const [product, name, module, ...counts] = line.trim().split(/\s+/);
      const subject = CertificateSubjectSchema.safeParse({ name, ...this.named({ product, module }) });
      if (!subject.success) return [];

      const passed = counts.flatMap((counted) => {
        const [, check, count] = COUNTED.exec(counted) ?? [];
        if (!check) return [];
        const tests = listed.get(check)?.splice(0, Number(count));

        return [{ check, count: Number(count), ...(tests ? { tests } : {}) }];
      });

      return [{ subject: subject.data, passed }];
    });
  }

  private static named(places: { product?: string; module?: string }) {
    return Object.fromEntries(Object.entries(places).filter(([, place]) => place && place !== NONE));
  }

  /** The same subject, written once: the key of what a checkout remembers. */
  static keyOf({ product, module, name }: CertificateSubjectParams): string {
    return [product ?? NONE, name, module ?? NONE].join(" ");
  }

  /** The subject as it is told: `infrastructure of billing`, after its product when it has one. */
  static nameOf({ product, module, name }: CertificateSubjectParams): string {
    return [product, name].filter(Boolean).join("/") + (module ? ` of ${module}` : "");
  }

  /** The subject, the tests that passed and the trailers. With no file it changes nothing a version could name, so it is typed as a chore. */
  messageOver(files: number): string {
    const { closes, checkpoint, attests } = this;

    const tests = attests.flatMap(({ passed }) => passed.flatMap(({ check, tests = [] }) =>
      ClosingCommitValueObject.sorted(tests).map(({ file, group, title }) => `passed ${check} ${[file, group, title].map((part) => part.replace(/\s+/g, " ").trim()).join(" › ")}`)));

    const trailers = [
      ...(closes ? [`${STAGE}: ${closes.change} ${closes.phase}`] : []),
      ...(checkpoint ? [`${CHECKPOINT}: ${checkpoint.change} ${checkpoint.name}`, ...Object.entries(checkpoint.reads).map(([reading, id]) => `${READS}: ${reading}=${id}`)] : []),
      ...attests.map(({ subject, passed }) =>
        `${ATTESTS}: ${[ClosingCommitValueObject.keyOf(subject), ...passed.map(({ check, count }) => `${check}=${count}`)].join(" ")}`),
      `${RULES}: ${this.rules}`, `${NODE}: ${this.node}`, `${TREE}: ${this.tree}`,
    ];

    return [this.subjectOver(files), ...(tests.length ? [tests.join("\n")] : []), trailers.join("\n")].join("\n\n") + "\n";
  }

  private subjectOver(files: number): string {
    const { closes, checkpoint, attests } = this;
    if (closes) return `${files ? "feat" : "chore"}(${closes.change}): phase ${closes.phase}, ${closes.title.replace(/\s+/g, " ")}`;
    if (checkpoint) return `chore(${checkpoint.change}): checkpoint ${checkpoint.name} passed`;

    return `chore(certificates): attest ${attests.length} part${attests.length === 1 ? "" : "s"} that passed again`;
  }

  passedOf(subject: CertificateSubjectParams): PassedCheckParams[] | undefined {
    const key = ClosingCommitValueObject.keyOf(subject);

    return this.attests.find((attested) => ClosingCommitValueObject.keyOf(attested.subject) === key)?.passed;
  }

  private static sorted(tests: PassedTestParams[]): PassedTestParams[] {
    const written = ({ file, group, title }: PassedTestParams) => [file, group, title].join("\n");

    return tests.toSorted((left, right) => written(left).localeCompare(written(right)));
  }
}
