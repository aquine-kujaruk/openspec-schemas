import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { ChangePiecesSchema, type ChangePiecesParams, type KeptPiecesParams, type MergedPiecesParams } from "../schemas/change-pieces.schema.ts";
import { PlanPiecesValueObject } from "./plan-pieces.value-object.ts";

const PLAN = "plan.md";
const PHASE = "phase ";

/** The files of a change cut into what two checkouts may change apart: what its plan says outside its phases, each phase and each other file. */
export class ChangePiecesValueObject {
  readonly files!: ChangePiecesParams["files"];
  readonly kept?: KeptPiecesParams;

  constructor(props: ChangePiecesParams) {
    validateSchema(this, ChangePiecesSchema, props);
  }

  static phaseNamed(phase: number): string {
    return `${PHASE}${phase}`;
  }

  static isPhase(piece: string): boolean {
    return piece.startsWith(PHASE);
  }

  /** The fingerprint of each piece, by its name. */
  get fingerprints(): KeptPiecesParams {
    return Object.fromEntries([...this.texts].map(([piece, text]) => [piece, ChangeFilesValueObject.fingerprintOf(text)]));
  }

  /** The pieces that differ from the ones this checkout kept: every one when it kept none. */
  get changed(): string[] {
    return this.changedSince(this.kept);
  }

  private changedSince(kept: KeptPiecesParams | undefined): string[] {
    const own = this.fingerprints;

    return [...new Set([...Object.keys(own), ...Object.keys(kept ?? {})])].filter((piece) => own[piece] !== kept?.[piece]);
  }

  /** These files with every piece only `remote` changed since the ones this checkout kept; a piece both changed stays, and its other text is given apart. */
  mergedWith(remote: ChangePiecesValueObject): MergedPiecesParams {
    const here = this.texts;
    const there = remote.texts;
    const changedHere = this.changed;
    const differing = remote.changedSince(this.fingerprints);
    const taken = remote.changedSince(this.kept).filter((piece) => differing.includes(piece));
    const updated = taken.filter((piece) => !changedHere.includes(piece));
    const pieces = new Map([...there.keys(), ...here.keys()].map((piece) => [piece, updated.includes(piece) ? there.get(piece) : here.get(piece)]));

    return {
      files: this.joined(pieces, updated.includes(PLAN) ? remote : this),
      updated,
      incoming: taken.filter((piece) => changedHere.includes(piece))
        .map((piece) => ({ piece, path: ChangePiecesValueObject.isPhase(piece) ? `${piece.replace(" ", "-")}.md` : piece, text: there.get(piece) ?? "" })),
    };
  }

  private get plan(): PlanPiecesValueObject | undefined {
    const plan = this.files.find(({ path }) => path === PLAN);

    return plan && PlanPiecesValueObject.from(plan.text);
  }

  private get texts(): Map<string, string> {
    const { plan } = this;

    return new Map([
      ...(plan ? [[PLAN, `${plan.front ?? ""}${plan.head}\n${plan.tail}`] as const] : []),
      ...(plan?.phases ?? []).map((text, index) => [ChangePiecesValueObject.phaseNamed(index + 1), text] as const),
      ...this.files.filter(({ path }) => path !== PLAN).map(({ path, text }) => [path, text] as const),
    ]);
  }

  private joined(pieces: Map<string, string | undefined>, own: ChangePiecesValueObject): ChangePiecesParams["files"] {
    const held = [...pieces].flatMap(([piece, text]) => text === undefined ? [] : [{ path: piece, text }]);
    const phases = held.filter(({ path }) => ChangePiecesValueObject.isPhase(path)).sort((left, right) => left.path.localeCompare(right.path, "en", { numeric: true }));
    const { plan } = own;
    const others = held.filter(({ path }) => path !== PLAN && !ChangePiecesValueObject.isPhase(path));
    if (!plan) return others;

    return [{ path: PLAN, text: [plan.front ?? "", plan.head, ...phases.map(({ text }) => text), plan.tail].join("") }, ...others];
  }
}
