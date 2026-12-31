import type { CoreRoleParams } from "../../../shared/domain/schemas/line-types.schema.ts";
import { rubricRowsOf } from "../../../shared/domain/schemas/rubric-table.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditException } from "../exceptions/audit.exceptions.ts";
import type { AuditFileParams, AuditRubricParams as AuditRubricResponse, AuditRowParams, CoreLayoutParams } from "../schemas/audit-material.schema.ts";
import { RubricSchema, type RubricParams } from "../schemas/rubric.schema.ts";
import { AuditFindingValueObject } from "../value-objects/audit-finding.value-object.ts";
import { RubricRowKind, RubricRowSchema, type RubricRowParams } from "../schemas/rubric-row.schema.ts";
import { RubricRowValueObject } from "../value-objects/rubric-row.value-object.ts";
import { AuditLedgerEntity } from "./audit-ledger.entity.ts";

type Row = AuditRowParams & Pick<RubricRowParams, "kind">;

const VOCABULARY = /^Product vocabulary[^:]*:\s*(.*)$/m;

export class RubricEntity {
  readonly id!: string;
  readonly rows: RubricRowValueObject[];

  private constructor(props: RubricParams) {
    const valid = validateSchema(this, RubricSchema, props);
    this.rows = valid.rows.map((row) => new RubricRowValueObject(row));
  }

  static fromDocuments(documents: AuditRubricResponse[], packages: string[], hashContent: (content: string) => string): RubricEntity {
    const rows = this.loadDocuments(documents, packages);
    const asked = rows.filter((row) => row.verdict === "accepted" && !row.crossFile);

    return new RubricEntity({ id: AuditLedgerEntity.rubricHash(asked, hashContent), rows });
  }

  static precondition(key: string | undefined, rubrics: string[], keyVariable: string): string | undefined {
    if (!key) return `${keyVariable} is not set: factory line audit needs the decision model's key in the environment or in .env`;
    if (!rubrics.length) return "the schema this project is checked with has no rubric: there is nothing to review";

    return undefined;
  }

  askedRows(): RubricRowValueObject[] {
    return this.rows.filter((row) => row.verdict === "accepted" && !row.crossFile);
  }

  askedFolders(): string[] {
    return [...new Set(this.askedRows().flatMap((row) => row.folders))];
  }

  skippedRows(): string[] {
    return this.rows
      .filter((row) => row.verdict === "accepted" && row.crossFile && row.kind !== RubricRowKind.Inventory)
      .map((row) => row.id);
  }

  inventoryRow(): RubricRowValueObject | undefined {
    return this.rows.find((row) => row.verdict === "accepted" && row.kind === RubricRowKind.Inventory);
  }

  gapsFor(selected: number, coreFiles: number): string[] {
    return [
      ...this.rows.filter((row) => row.verdict === "rejected").map((row) => `a row was rejected: ${row.id} ${row.reason}`),
      ...(!selected && coreFiles ? ["no core file selected"] : []),
    ];
  }

  /** changed: the paths the branch changed; with them, only the contexts that hold one are told. */
  missingEntities(paths: string[], layout: CoreLayoutParams, changed?: string[]): AuditFindingValueObject[] {
    const inventory = this.rows.filter((row) => row.verdict === "accepted" && row.kind === RubricRowKind.Inventory);
    if (!inventory.length || !layout.domainFolder || !layout.roles.entity) return [];

    const boundary = `/${layout.domainFolder}/`;
    const contexts = new Map<string, boolean>();

    for (const path of paths) {
      const domain = path.lastIndexOf(boundary);
      if (domain === -1) continue;

      const context = path.slice(0, domain);
      if (context === "shared" || context.endsWith("/shared")) continue;

      const entity = !!RubricEntity.roleFile(path, layout, "entity");
      contexts.set(context, contexts.get(context) === true || entity);
    }

    const told = (context: string) => !changed || changed.some((path) => path.startsWith(`${context}/`));

    return [...contexts].flatMap(([file, hasEntity]) => hasEntity || !told(file) ? [] : inventory.map(
      (row) => new AuditFindingValueObject({ file, row: row.id, title: row.title }),
    ));
  }

  warningTitle(row: RubricRowValueObject, file: AuditFileParams, inventory: AuditFileParams[], layout: CoreLayoutParams): string {
    if (row.kind !== RubricRowKind.Ownership) return row.title;

    const service = RubricEntity.roleFile(file.path, layout, "service");
    if (!service) return row.title;

    const ownerName = RubricEntity.className(service.stem);
    const owners: CoreRoleParams[] = ["entity", "aggregate", "value-object"];

    const candidates = inventory.flatMap((other) => owners.flatMap((role) => {
      const classSuffix = layout.roles[role]?.classSuffix;
      if (!classSuffix || !other.path.startsWith(`${service.domain}/`)) return [];

      const model = RubricEntity.roleFile(other.path, layout, role);
      if (!model) return [];

      const name = RubricEntity.className(model.stem);
      const owner = name + classSuffix;

      return name === ownerName || RubricEntity.mentions(file.content, owner) ? [{ name, owner }] : [];
    }));

    const namedOwner = candidates.find(({ name }) => name === ownerName)?.owner;
    const proposedOwner = namedOwner ?? (candidates.length === 1 ? candidates[0].owner : undefined);

    return proposedOwner
      ? `${row.title}. Consider moving this logic to ${proposedOwner}.`
      : `${row.title}. Consider modelling ${ownerName} as the domain object that owns this logic.`;
  }

  ownershipRows(): RubricRowValueObject[] {
    return this.askedRows().filter((row) => row.kind === RubricRowKind.Ownership);
  }

  entitySchemas(files: readonly { path: string; content: string }[], layout: CoreLayoutParams): Set<string> {
    const schema = layout.roles.schema;
    if (!schema) return new Set();

    return new Set(files.flatMap(({ path, content }) => {
      const entity = RubricEntity.roleFile(path, layout, "entity");
      if (!entity) return [];

      const identifier = /\bvalidateSchema\(\s*this\s*,\s*(\w+)/.exec(content)?.[1];
      const imports = [...content.matchAll(/\bimport\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/g)];
      const prefix = `../${schema.folder}/`;

      const imported = imports.find(([, names, source]) => source.startsWith(prefix) &&
        names.split(",").some((name) => name.trim().split(/\s+as\s+/).at(-1) === identifier))?.[2].slice(prefix.length);

      const extension = schema.suffix.endsWith(".tsx") ? ".tsx" : ".ts";

      const filename = imported
        ? /\.tsx?$/.test(imported) ? imported : imported + extension
        : `${entity.stem}.${schema.suffix}`;

      return [`${entity.domain}/${schema.folder}/${filename}`];
    }));
  }

  private static roleFile(path: string, layout: CoreLayoutParams, role: CoreRoleParams): { domain: string; stem: string } | undefined {
    const entry = layout.roles[role];
    if (!entry || !layout.domainFolder) return undefined;

    const prefix = `/${layout.domainFolder}/${entry.folder}/`;
    const start = path.lastIndexOf(prefix);
    const suffix = `.${entry.suffix}`;
    const file = path.endsWith(suffix) ? path : path.replace(/\.tsx$/, ".ts");
    if (start === -1 || !file.endsWith(suffix)) return undefined;

    const stem = file.slice(start + prefix.length, -suffix.length).split("/").at(-1);
    if (!stem) return undefined;

    return { domain: path.slice(0, start + layout.domainFolder.length + 1), stem };
  }

  private static parseRubric(
    markdown: string,
  ): { rows: Row[]; product: string[] } {
    const product = [
      ...(VOCABULARY.exec(markdown)?.[1] ?? "").matchAll(/`([^`]+)`/g),
    ].map((match) => match[1].toLowerCase());

    const rows = rubricRowsOf(markdown).map(({ rule, kind: declaredKind, ...row }): Row => {
      const kind = RubricRowSchema.shape.kind.safeParse(declaredKind);
      if (!kind.success) throw new AuditException(`rubric row ${row.id}: unknown kind ${declaredKind}`, { cause: kind.error });

      const crossFile = row.crossFile || kind.data === RubricRowKind.Inventory;

      return {
        ...row, crossFile,
        ...(kind.data ? { kind: kind.data } : {}),
        title: RubricEntity.firstSentence(rule),
        folders: crossFile ? [] : row.folders,
      };
    });

    return { rows, product };
  }

  private static checkGeneric(
    question: string,
    vocabulary: { packages: string[]; product: string[] },
  ): string | undefined {
    const named = [
      ...RubricEntity.terms(vocabulary.packages).filter((term) => RubricEntity.mentions(question, term)),
      ...RubricEntity.terms(vocabulary.product).filter((term) => RubricEntity.mentions(question, term)),
    ];

    return named.length
      ? `names ${named.map((name) => `\`${name}\``).join(", ")}`
      : undefined;
  }

  private static loadRubric(markdown: string, packages: string[]): RubricRowParams[] {
    const { rows, product } = this.parseRubric(markdown);

    return rows.map((row) => {
      const reason = row.question
        ? this.checkGeneric(row.question, { packages, product })
        : "has no question";

      return reason
        ? { ...row, checklist: row.checklist ?? [], verdict: "rejected", reason }
        : { ...row, checklist: row.checklist ?? [], verdict: "accepted" };
    });
  }

  private static loadDocuments(documents: AuditRubricResponse[], packages: string[]): RubricRowParams[] {
    const from = new Map<string, string>();
    const rows: RubricRowParams[] = [];

    for (const { path, markdown } of documents)
      for (const row of this.loadRubric(markdown, packages)) {
        if (from.has(row.id))
          throw new AuditException(
            `rubric row ${row.id} is in ${from.get(row.id)} and in ${path}: a row id belongs to one rubric`,
          );

        from.set(row.id, path);
        rows.push(row);
      }

    return rows;
  }

  private static firstSentence(text: string): string {
    const plain = text.replace(/[*_]/g, "");
    const end = plain.search(/[.;](\s|$)/);

    return end === -1 ? plain : plain.slice(0, end);
  }

  private static className(stem: string): string {
    return stem.split(/[-_]/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
  }

  private static terms(words: string[]): string[] {
    return [
    ...new Set(
      words
        .flatMap((word) => [word, word.replace(/^@[^/]+\//, "")])
        .map((word) => word.toLowerCase()),
    ),
  ];
  }

  private static mentions(question: string, term: string): boolean {
    return new RegExp(
      `(^|[^\\p{L}\\p{N}@/])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
      "iu",
    ).test(question);
  }
}
