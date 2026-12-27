import { posix } from "node:path";
import { anchorOf } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { PieceLinksSchema, type PieceLinksParams, type PieceParams } from "../schemas/plan-pieces.schema.ts";
import { PlanPiecesValueObject } from "./plan-pieces.value-object.ts";

const LINK = /^\]\(([^()\s"]+)\)$/;
const SCHEME = /^(?:[a-z][a-z0-9+.-]*:|\/)/i;
// A plan may come from an issue anyone with access wrote, so nothing but a picture is taken for one.
const PICTURE = /\.(?:png|jpe?g|gif|webp|svg|avif)$/i;
const EMBEDDED = /!\[[^[\]\n]*$/;

/** The links between what a plan says outside its phases and each phase. A heading is translated with its piece and its anchor changes with it, so a link to another piece names the file alone. */
export class PieceLinksValueObject {
  readonly plan!: PieceParams;
  readonly phases!: PieceParams[];

  constructor(props: PieceLinksParams) {
    validateSchema(this, PieceLinksSchema, props);
  }

  /** The text of a piece, with each link to a heading of another one leading to that one's file. */
  linked(path: string): string {
    const piece = this.pieces.find((candidate) => candidate.path === path);

    return PlanPiecesValueObject.edited(piece?.text ?? "", (literal) => {
      const [file, anchor] = LINK.exec(literal)?.[1]?.split("#") ?? [];
      if (!anchor || (file && posix.normalize(file) !== this.plan.path)) return literal;

      const named = PieceLinksValueObject.decoded(anchor);
      const holders = this.pieces.filter(({ text }) => PlanPiecesValueObject.headingsOf(text).some((heading) => anchorOf(heading) === named));
      const [holder] = holders;

      return !holder || holders.some((candidate) => candidate.path === path) ? literal : `](${holder.path})`;
    });
  }

  /** The pictures the pieces embed, each once, by its path from the plan. */
  get pictures(): string[] {
    const embedded: string[] = [];

    for (const { text } of this.pieces) {
      PlanPiecesValueObject.edited(text, (literal, before) => {
        const target = EMBEDDED.test(before) ? LINK.exec(literal)?.[1] : undefined;
        const path = target === undefined || SCHEME.test(target) ? "" : PieceLinksValueObject.decoded(target.split("#")[0]!);
        if (PICTURE.test(path)) embedded.push(posix.normalize(path));

        return literal;
      });
    }

    return [...new Set(embedded)];
  }

  private get pieces(): PieceParams[] {
    return [this.plan, ...this.phases];
  }

  /** A path or an anchor with its escapes read, or as it is when they cannot be. */
  private static decoded(written: string): string {
    try {
      return decodeURI(written);
    } catch {
      return written;
    }
  }
}
