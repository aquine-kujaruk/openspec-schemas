import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { CheckpointRecordEntity } from "../entities/checkpoint-record.entity.ts";
import { CheckpointStateSchema, type CheckpointReadingParams, type RaisedParams } from "../schemas/checkpoint.schema.ts";
import { VerificationSchema, type VerificationParams } from "../schemas/verification.schema.ts";
import type { CheckpointRouteValueObject } from "../value-objects/checkpoint-route.value-object.ts";

const { failed: FAILED, waiting: WAITING } = CheckpointStateSchema.enum;

type Owner = { phase?: number; workstream: string };

/** The checkpoints of a change as they stand, and the verdict they come to. */
export class VerificationAggregate {
  readonly change!: string;
  private readonly route!: CheckpointRouteValueObject;
  private readonly records!: CheckpointRecordEntity[];
  private readonly open!: VerificationParams["open"];
  private readonly notes!: VerificationParams["notes"];

  constructor(props: VerificationParams) {
    validateSchema(this, VerificationSchema, props);
  }

  static from(input: VerificationParams): VerificationAggregate {
    return new VerificationAggregate(input);
  }

  private get held(): string[] {
    return this.records.filter(({ current }) => current).map(({ declaration }) => declaration.name);
  }

  /** With no checkpoint nothing was verified. */
  get verdict(): "verified" | "not verified" {
    const { checkpoints } = this.route;

    return checkpoints.length > 0 && checkpoints.every(({ name }) => this.held.includes(name)) ? "verified" : "not verified";
  }

  /** One per checkpoint, in the order of the route. */
  get readings(): CheckpointReadingParams[] {
    const { held } = this;
    const mayRun = this.route.mayRun(held);

    return this.route.checkpoints.flatMap(({ name, waitsFor, run }) => {
      const record = this.records.find(({ declaration }) => declaration.name === name);
      if (!record) return [];
      const waits = !record.current && !mayRun.includes(name);
      const note = this.notes[name] ?? (record.state === FAILED ? record.kept?.output : undefined);

      return [{
        name, kind: run.kind, state: waits ? WAITING : record.state, kept: record.current && !record.ran,
        commit: record.current ? record.attested?.commit : undefined, note, waitsFor, moved: record.moved,
        open: this.open[name] ?? 0, standing: record.standing.length, findings: record.findings, families: "families" in run ? run.families : [], mayRun: mayRun.includes(name),
      }];
    });
  }

  /** Each finding that stands, together by who answers for what it names: its cell when somebody owns it, or its file. What nobody owns is of the change. */
  raisedBy(ownerOf: (named: string) => Owner | undefined): RaisedParams[] {
    const raised = new Map<string, RaisedParams>();

    const raise = ({ workstream, phase }: Owner, finding: RaisedParams["findings"][number]) => {
      const key = `${workstream} ${phase ?? ""}`;
      const { findings } = raised.get(key) ?? { findings: [] };
      raised.set(key, { names: workstream, ...(phase === undefined ? {} : { phase }), findings: [...findings, finding] });
    };

    for (const { declaration: { name }, standing, state, kept } of this.records) {
      for (const { finding, cell, file, observed } of standing)
        raise(ownerOf(cell) ?? (file ? ownerOf(file) : undefined) ?? { workstream: this.change }, { finding, says: observed, ...(file ? { file } : {}) });

      // A family that never ran dry fails its checkpoint with no finding left to raise.
      if (state === FAILED && !standing.length) raise({ workstream: this.change }, { finding: name, says: kept?.output ?? `the checkpoint ${name} failed` });
    }

    return [...raised.values()];
  }
}
