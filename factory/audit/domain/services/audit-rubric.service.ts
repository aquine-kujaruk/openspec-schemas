import { AuditException } from "../exceptions/audit.exceptions.ts";
import type { AuditFileParams, AuditRubricParams, AuditRowParams as Row, LoadedAuditRowParams as LoadedRow } from "../schemas/audit-material.schema.ts";
import { AuditFindingValueObject } from "../value-objects/audit-finding.value-object.ts";

const CROSS_FILE = "across files";

const VOCABULARY = /^Product vocabulary[^:]*:\s*(.*)$/m;

const RUBRIC_HEADING = /^### Reviewer rubric/m;

export class AuditRubricService {
  entitySchemas(files: readonly { path: string; content: string }[]): Set<string> {
    return new Set(files.flatMap(({ path, content }) => {
      const match = /^(.*\/domain)\/entities\/([^/]+)\.entity\.tsx?$/.exec(path);
      if (!match) return [];
      const identifier = /\bvalidateSchema\(\s*this\s*,\s*(\w+)/.exec(content)?.[1];
      const imports = [...content.matchAll(/\bimport\s*\{([^}]+)\}\s*from\s*["']\.\.\/schemas\/([^"']+)["']/g)];
      const schema = imports.find(([, names]) => names!.split(",").some((name) => name.trim().split(/\s+as\s+/).at(-1) === identifier))?.[2];
      const filename = schema ?? `${match[2]}.schema`;

      return [`${match[1]}/schemas/${filename.endsWith(".ts") ? filename : `${filename}.ts`}`];
    }));
  }

  precondition(key: string | undefined, rubrics: string[], keyVariable: string): string | undefined {
    if (!key) return `${keyVariable} is not set: factory line audit needs the decision model's key in the environment or in .env`;
    if (!rubrics.length) return "the schema this project is checked with has no rubric: there is nothing to review";

    return undefined;
  }

  gaps(rows: LoadedRow[], selected: number, coreFiles: number): string[] {
    return [
      ...rows.filter((row) => row.verdict === "rejected").map((row) => `a row was rejected: ${row.id} ${row.reason}`),
      ...(!selected && coreFiles ? ["no core file selected"] : []),
    ];
  }

  inventoryRow(rows: Row[]): Row | undefined {
    return rows.find((row) => row.id === "S27" && row.crossFile);
  }

  appliesOwnershipReview(rows: Row[]): boolean {
    return rows.some((row) => row.id === "S28" && !row.crossFile);
  }

  warningTitle(row: Row, file: AuditFileParams, inventory: AuditFileParams[]): string {
    const service = /^(.*\/domain)\/services\/(?:.*\/)?([\w-]+)\.service\.ts$/.exec(file.path);
    if (row.id !== "S28" || !service) return row.title;

    const [, domain, stem] = service;
    const roles = { entity: "Entity", aggregate: "Aggregate", "value-object": "ValueObject" };
    const ownerName = AuditRubricService.className(stem);

    const candidates = inventory.flatMap((other) => {
      if (!other.path.startsWith(`${domain}/`)) return [];

      const model = /\/(?:entities|aggregates|value-objects)\/([\w-]+)\.(entity|aggregate|value-object)\.ts$/.exec(other.path);
      if (!model) return [];

      const name = AuditRubricService.className(model[1]);
      const owner = name + roles[model[2] as keyof typeof roles];

      return name === ownerName || AuditRubricService.mentions(file.content, owner) ? [{ name, owner }] : [];
    });

    const namedOwner = candidates.find(({ name }) => name === ownerName)?.owner;
    const proposedOwner = namedOwner ?? (candidates.length === 1 ? candidates[0].owner : undefined);

    return proposedOwner
      ? `${row.title}. Consider moving this logic to ${proposedOwner}.`
      : `${row.title}. Consider modelling ${ownerName} as the domain object that owns this logic.`;
  }

  missingEntities(paths: string[], row: Row): AuditFindingValueObject[] {
    const contexts = new Map<string, boolean>();

    for (const path of paths) {
      const domain = path.lastIndexOf("/domain/");
      if (domain === -1) continue;
      const context = path.slice(0, domain);
      if (context === "shared" || context.endsWith("/shared")) continue;

      const entity = /^entities\/.+\.entity\.ts$/.test(path.slice(domain + "/domain/".length));
      contexts.set(context, contexts.get(context) === true || entity);
    }

    return [...contexts].flatMap(([file, hasEntity]) => hasEntity ? [] : [
      new AuditFindingValueObject({ file, row: row.id, title: row.title }),
    ]);
  }

  parseRubric(
    markdown: string,
  ): { rows: Row[]; product: string[] } {
    const start = markdown.search(RUBRIC_HEADING);
    const section = start === -1 ? "" : markdown.slice(start);

    const product = [
      ...(VOCABULARY.exec(section)?.[1] ?? "").matchAll(/`([^`]+)`/g),
    ].map((match) => match[1].toLowerCase());

    const rows: Row[] = [];

    for (const line of section.split("\n")) {
      const cells = AuditRubricService.cells(line);
      if (!cells || !/^S\d{2}$/.test(cells[0])) continue;

      if (cells.length < 4)
        throw new AuditException(
          `rubric row ${cells[0]}: expected ID, rule, question and layers (${cells.length} cells)`,
        );

      const [id, rule, question, layers, hides = ""] = cells;
      const crossFile = layers === CROSS_FILE;
      const checklist = hides.split(";").map((sign) => sign.trim()).filter(Boolean);

      rows.push({
        id,
        title: AuditRubricService.firstSentence(rule),
        question,
        folders: crossFile
          ? []
          : layers
              .split(",")
              .map((cell) => cell.trim())
              .filter(Boolean),
        crossFile,
        ...(checklist.length ? { checklist } : {}),
      });
    }

    return { rows, product };
  }

  checkGeneric(
    question: string,
    vocabulary: { packages: string[]; product: string[] },
  ): string | undefined {
    const named = [
      ...AuditRubricService.terms(vocabulary.packages).filter((term) => AuditRubricService.mentions(question, term)),
      ...AuditRubricService.terms(vocabulary.product).filter((term) => AuditRubricService.mentions(question, term)),
    ];

    return named.length
      ? `names ${named.map((name) => `\`${name}\``).join(", ")}`
      : undefined;
  }

  loadRubric(markdown: string, packages: string[]): LoadedRow[] {
    const { rows, product } = this.parseRubric(markdown);

    return rows.map((row) => {
      const reason = row.question
        ? this.checkGeneric(row.question, { packages, product })
        : "has no question";

      return reason
        ? { ...row, verdict: "rejected", reason }
        : { ...row, verdict: "accepted" };
    });
  }

  loadDocuments(documents: AuditRubricParams[], packages: string[]): LoadedRow[] {
    const from = new Map<string, string>();
    const rows: LoadedRow[] = [];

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

  private static cells(line: string): string[] | undefined {
    return /^\|(.*)\|\s*$/
      .exec(line)?.[1]
      .split(" | ")
      .map((cells) => cells.trim());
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
