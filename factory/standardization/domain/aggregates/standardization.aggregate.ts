import { operationsOf, tagOf, type BlockParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StandingRecordEntity } from "../entities/standing-record.entity.ts";
import type { OriginParams } from "../schemas/origin.schema.ts";
import { OriginValueObject } from "../value-objects/origin.value-object.ts";
import { StandardizationSchema, type ArchiveFinding, type Certificate, type StandingChange, type StandardizationParams } from "../schemas/standardization.schema.ts";

type Kind = "Decision" | "Procedure";
type Standing = { decisions: ReadonlyMap<string, { file: string }>; procedures: ReadonlyMap<string, { file: string }> };
type StandardWork = { standing: Standing; folders: Record<Kind, string> };
type File = { header: string; before: string | null; records: StandingRecordEntity[] };

const TAG_RULES = new Set(["operation-tag-holds", "operation-records-base", "one-operation-tag"]);
const VERIFIED = "verified";

export class StandardizationAggregate {
  readonly workOrder!: string;
  readonly origin!: OriginParams;
  readonly lines!: string[];
  readonly decisions!: BlockParams[];
  readonly procedures!: BlockParams[];
  private readonly proposed: Map<Kind, Map<string, StandingRecordEntity>>;

  constructor(props: StandardizationParams) {
    validateSchema(this, StandardizationSchema, props);
    const origin = new OriginValueObject(this.origin);

    this.proposed = new Map([
      ["Decision", new Map(this.decisions.map((block) => [block.slug, StandingRecordEntity.from("Decision", block, origin)]))],
      ["Procedure", new Map(this.procedures.map((block) => [block.slug, StandingRecordEntity.from("Procedure", block, origin)]))],
    ]);
  }

  filesToRead(work: StandardWork): string[] {
    return [...new Set(this.revisions(work).flatMap(({ from, target }) => [...(from ? [from] : []), ...(target ? [target] : [])]))];
  }

  standardize(work: StandardWork, snapshot: ReadonlyMap<string, string | null>): StandingChange[] {
    const files = new Map<string, File>();

    const open = (path: string, kind: Kind): File => {
      const current = files.get(path);
      if (current) return current;
      const before = snapshot.get(path) ?? null;
      const [heading, ...blocks] = (before ?? "").split(new RegExp(`^(?=### ${kind}: )`, "m"));

      const records = blocks.map((text) => new StandingRecordEntity({
        slug: new RegExp(`^### ${kind}: (\\S+)`).exec(text)![1]!,
        text: text.trimEnd(),
      }));

      const file = { header: heading!.trimEnd(), before, records };
      files.set(path, file);

      return file;
    };

    for (const { kind, block, operation, from, target } of this.revisions(work)) {
      const next = this.proposed.get(kind)!.get(block.slug)!;

      if (operation.name === "adds") {
        open(target!, kind).records.push(next);

        continue;
      }

      const records = open(from!, kind).records;
      const index = records.findIndex((record) => record.slug === operation.value);

      if (operation.name === "renames") records[index] = records[index]!.renamed(kind, block, new OriginValueObject(this.origin));
      else if (operation.name === "removes") records.splice(index, 1);
      else if (from === target) records[index] = next;
      else {
        records.splice(index, 1);
        open(target!, kind).records.push(next);
      }
    }

    return [...files].map(([path, { before, header, records }]) => ({
      path,
      before,
      after: records.length
        ? `${header || `# ${path.split("/").at(-1)!.replace(/\.md$/, "")}`}\n\n${records.map(({ text }) => text).join("\n\n")}\n`
        : null,
    }));
  }

  static closingOrder(active: Array<{ name: string; created: string }>): string[] {
    return [...active].sort((first, second) => first.created.localeCompare(second.created) || first.name.localeCompare(second.name)).map(({ name }) => name);
  }

  static needsDigest(certificate: Certificate | null): boolean {
    return certificate?.verdict === VERIFIED;
  }

  static certificateHold(certificate: Certificate | null, currentDigest: string | undefined): string | undefined {
    if (!certificate) return "it has no evidence: verify it first";
    if (!StandardizationAggregate.needsDigest(certificate)) return "its evidence reports it not verified";
    if (certificate.digest !== currentDigest) return "the change or the product changed since it was verified: verify it again";

    return undefined;
  }

  static staleTags(findings: ArchiveFinding[]): Array<ArchiveFinding & { block: string }> {
    return findings.filter((finding): finding is ArchiveFinding & { block: string } => Boolean(finding.block) && TAG_RULES.has(finding.rule));
  }

  static validationHold(findings: ArchiveFinding[]): string | undefined {
    const stale = StandardizationAggregate.staleTags(findings);
    if (stale.length) return `a tag of its plan no longer holds: ${stale.map(({ block }) => block).join(", ")}`;
    const [first] = findings;
    if (!first) return undefined;

    return first.rule === "not-validatable" ? first.message : `validation reports it not ready: ${first.message}`;
  }

  /** The product whose folder keeps a decision: the change's own or, in one of several, the one its `@product` names; none when it binds them all. */
  private lineOf(block: BlockParams): string | undefined {
    return this.lines.length > 1 ? tagOf(block, "product")?.value : this.lines[0];
  }

  private revisions(work: StandardWork) {
    const revise = (kind: Kind, blocks: BlockParams[]) => blocks.map((block) => {
      const standing = kind === "Decision" ? work.standing.decisions : work.standing.procedures;

      const home = () => [
        work.folders[kind], kind === "Decision" ? this.lineOf(block) ?? "" : "",
        tagOf(block, kind === "Decision" ? "area" : "purpose")?.value ?? "",
        `${tagOf(block, "topic")?.value}.md`,
      ].filter(Boolean).join("/");

      const operation = operationsOf(block)[0]!;
      const from = operation.name !== "adds" && operation.value ? standing.get(operation.value)!.file : undefined;

      // In a change of several products, a standing decision that names none of them stays in its file.
      const stays = kind === "Decision" && this.lines.length > 1 && from !== undefined && !this.lineOf(block);

      const target = operation.name === "adds" || (!stays && (operation.name === "modifies" || operation.name === "replaces") && tagOf(block, "topic"))
        ? home() : from;

      return { kind, block, operation, from, target };
    });

    return [...revise("Decision", this.decisions), ...revise("Procedure", this.procedures)];
  }
}
