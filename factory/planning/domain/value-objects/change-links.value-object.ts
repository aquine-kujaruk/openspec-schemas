import { posix } from "node:path";
import { anchorOf } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ChangeLinksSchema, type AddressesParams, type ChangeFileParams, type ChangeLinksParams, type LinkedPieceParams, type OtherFileParams } from "../schemas/change-issues.schema.ts";
import { PlanPiecesValueObject } from "./plan-pieces.value-object.ts";

const CHANGES = "openspec/changes";
const ARCHIVE = "archive";
const PLAN = "plan.md";
const SCHEME = /^(?:[a-z][a-z0-9+.-]*:|\/)/i;
const WRITTEN = /^\]\(([^()\s"]+)\)$/;
const LINKED = /^\]\([^()\s]* "factory:([^"\n]*)"\)$/;
const LOOSE = /^\]<span><\/span>\(([^()\s]*), not in GitHub yet\)$/;
const EMBEDDED = /!\[[^[\]\n]*$/;

/** Where each link a change writes for its files leads once issues hold them. What was written stays in the title of the link, so a text is given back as it was. */
export class ChangeLinksValueObject {
  readonly change!: string;
  readonly pieces!: LinkedPieceParams[];
  readonly others!: OtherFileParams[];
  readonly addresses!: AddressesParams;

  constructor(props: ChangeLinksParams) {
    validateSchema(this, ChangeLinksSchema, props);
  }

  /** The other changes that the files of a change link. */
  static changesIn(change: string, files: ChangeFileParams[]): string[] {
    const named = files.flatMap(({ path, text }) => ChangeLinksValueObject.targetsIn(text).flatMap((target) => {
      if (SCHEME.test(target)) return [];

      const [folder, name] = ChangeLinksValueObject.resolved(change, path, target.split("#")[0]!).split(`${CHANGES}/`);

      return folder === "" && name ? [name.split("/")[0]!] : [];
    }));

    return [...new Set(named)].filter((name) => name !== change && name !== ARCHIVE && name !== "").sort();
  }

  /** A text as an issue says it: each link of the file `path` leads to what it names, or stays when nothing holds it. */
  linked(path: string, text: string): string {
    return ChangeLinksValueObject.edited(text, (literal, before) => {
      const target = WRITTEN.exec(literal)?.[1];
      if (target === undefined || SCHEME.test(target)) return literal;

      const other = this.otherAt(path, target);
      if (other && !other.pushed) return `]<span></span>(${target}, not in GitHub yet)`;

      const address = other ? `${other.url}${EMBEDDED.test(before) ? "?raw=true" : ""}` : this.addressOf(path, target);

      return address ? `](${address} "factory:${target}")` : literal;
    });
  }

  /** The text as its file has it. */
  static written(text: string): string {
    return ChangeLinksValueObject.edited(text, (literal) => {
      const target = LINKED.exec(literal)?.[1] ?? LOOSE.exec(literal)?.[1];

      return target === undefined ? literal : `](${target})`;
    });
  }

  private addressOf(from: string, target: string): string | undefined {
    const [path = "", anchor = ""] = target.split("#");
    const file = path ? ChangeLinksValueObject.resolved(this.change, from, path) : `${CHANGES}/${this.change}/${from}`;
    if (file.startsWith("../") || file === "..") return undefined;

    const [name, ...rest] = file.startsWith(`${CHANGES}/`) ? file.slice(CHANGES.length + 1).split("/") : [];
    if (!name || name === ARCHIVE) return `${this.addresses.files}/${encodeURI(file)}${anchor && `#${anchor}`}`;
    if (name !== this.change) return this.issue(this.addresses.plans[name]);

    return this.issue(this.holderOf(rest.join("/"), anchor, path !== ""));
  }

  /** The issue that holds a file of the change, or the heading of it an anchor names. */
  private holderOf(path: string, anchor: string, named: boolean): number | undefined {
    const pieces = this.pieces.filter((piece) => piece.path === path);
    const headed = anchor ? pieces.find(({ text }) => PlanPiecesValueObject.headingsOf(text).some((heading) => anchorOf(heading) === ChangeLinksValueObject.decoded(anchor))) : undefined;

    return (headed ?? (named ? pieces[0] : undefined))?.number;
  }

  private issue(number: number | undefined): string | undefined {
    return number === undefined ? undefined : `${this.addresses.issues}/${number}`;
  }

  private otherAt(from: string, target: string): OtherFileParams | undefined {
    const file = ChangeLinksValueObject.resolved(this.change, from, target.split("#")[0]!);

    return this.others.find(({ path }) => file === `${CHANGES}/${this.change}/${path}`);
  }

  /** A link's path from the root of the repository. The files of an archived change were written in its open folder. */
  private static resolved(change: string, from: string, path: string): string {
    return posix.normalize(posix.join(CHANGES, change, posix.dirname(from === "" ? PLAN : from), ChangeLinksValueObject.decoded(path)));
  }

  private static targetsIn(text: string): string[] {
    return PlanPiecesValueObject.literalsOf(text).flatMap(([literal]) => WRITTEN.exec(literal)?.[1] ?? []);
  }

  private static edited(text: string, edit: (literal: string, before: string) => string): string {
    let result = "";
    let read = 0;

    for (const literal of PlanPiecesValueObject.literalsOf(text)) {
      const before = text.slice(read, literal.index);
      result += before + edit(literal[0], before);
      read = literal.index + literal[0].length;
    }

    return result + text.slice(read);
  }

  /** A path with its escapes read, or as it is when they cannot be. */
  private static decoded(path: string): string {
    try {
      return decodeURI(path);
    } catch {
      return path;
    }
  }
}
