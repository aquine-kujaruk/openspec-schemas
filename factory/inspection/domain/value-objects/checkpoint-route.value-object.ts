import type { DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import { ReadingNameSchema, type CheckpointDeclaration } from "../../../shared/domain/schemas/line-types.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { CheckpointNameSchema, CheckpointRouteSchema, type CheckpointFaultParams } from "../schemas/checkpoint.schema.ts";

/** What a project's checkpoint waits for, reads and may take when it does not say. */
const WAITS = ["certificates"];
const READS = [ReadingNameSchema.enum.product];
const MINUTES = 15;

/** The checkpoints of a change, the shipped ones and the project's own, and which waits for which. */
export class CheckpointRouteValueObject {
  readonly checkpoints!: CheckpointDeclaration[];
  private readonly declarationFaults!: CheckpointFaultParams[];

  constructor(props: { checkpoints: CheckpointDeclaration[]; declarationFaults: CheckpointFaultParams[] }) {
    validateSchema(this, CheckpointRouteSchema, props);
  }

  static from({ shipped, declared }: { shipped: CheckpointDeclaration[]; declared: DeclaredCheckpointParams[] }): CheckpointRouteValueObject {
    const names = [...shipped, ...declared].map(({ name }) => name);

    return new CheckpointRouteValueObject({
      checkpoints: this.inOrder([...shipped, ...declared.map((checkpoint) => this.resolved(checkpoint))]),
      declarationFaults: declared.flatMap((checkpoint, index) => this.faultsOf(checkpoint, names, shipped.length + index)),
    });
  }

  private static resolved({ name, run = "", root, reads, waitsFor = WAITS, keys = [], minutes = MINUTES }: DeclaredCheckpointParams): CheckpointDeclaration {
    const known = reads?.flatMap((reading) => ReadingNameSchema.safeParse(reading).data ?? []);

    return { name, waitsFor, reads: known ?? READS, run: { kind: "command", command: run, root, keys, minutes } };
  }

  /** Each one after those it waits for, and otherwise as it was declared. */
  private static inOrder(checkpoints: CheckpointDeclaration[]): CheckpointDeclaration[] {
    const left = [...checkpoints];
    const ordered: CheckpointDeclaration[] = [];

    while (left.length) {
      const next = left.findIndex(({ waitsFor }) => !waitsFor.some((awaited) => left.some(({ name }) => name === awaited)));
      ordered.push(...left.splice(Math.max(next, 0), 1));
    }

    return ordered;
  }

  /** names: every checkpoint, the shipped ones first; position: where this one is among them. */
  private static faultsOf({ name, run, reads = [], waitsFor = [] }: DeclaredCheckpointParams, names: string[], position: number): CheckpointFaultParams[] {
    const fault = (said: string, repair: string): CheckpointFaultParams => ({ checkpoint: name, fault: said, repair });

    return [
      ...(names.indexOf(name) < position ? [fault(`the name ${name} is taken`, `give it a name that is none of: ${names.slice(0, position).join(", ")}`)] : []),
      ...(CheckpointNameSchema.safeParse(name).success ? [] : [fault(`the name "${name}" has not the form of a name`, "write it in lower-case words joined by dashes")]),
      ...waitsFor.filter((awaited) => !names.includes(awaited))
        .map((awaited) => fault(`it waits for ${awaited}, which nobody declares`, `wait for one of: ${names.filter((other) => other !== name).join(", ")}`)),
      ...reads.filter((reading) => !ReadingNameSchema.safeParse(reading).success)
        .map((reading) => fault(`it reads ${reading}, which is no reading`, `read any of: ${ReadingNameSchema.options.join(", ")}`)),
      ...(run?.trim() ? [] : [fault("it names no command", "give it `run`, the command that exits with status 0 when it passes")]),
    ];
  }

  /** What is wrong with what the project declares, a circle told once. */
  get faults(): CheckpointFaultParams[] {
    // Two of one name would seem to wait for each other: that the name is taken says it already.
    const alone = this.checkpoints.filter(({ name }) => this.checkpoints.filter((other) => other.name === name).length === 1);
    const circling = alone.filter(({ name }) => this.waits(name, name)).map(({ name }) => name);
    const [first] = circling;

    return [
      ...this.declarationFaults,
      ...(first ? [{ checkpoint: first, fault: `${circling.join(", ")} wait for each other in a circle`, repair: "take one of them out of a `waitsFor`" }] : []),
    ];
  }

  /** The ones that do not hold and wait for nothing that does not. */
  mayRun(held: string[]): string[] {
    return this.checkpoints.filter(({ name, waitsFor }) => !held.includes(name) && waitsFor.every((awaited) => held.includes(awaited))).map(({ name }) => name);
  }

  /** Whether `later` waits for `earlier`, directly or through others. */
  private waits(later: string, earlier: string, seen = new Set<string>()): boolean {
    return this.checkpoints.filter(({ name }) => name === later).flatMap(({ waitsFor }) => waitsFor).some((awaited) => {
      if (awaited === earlier) return true;
      if (seen.has(awaited)) return false;
      seen.add(awaited);

      return this.waits(awaited, earlier, seen);
    });
  }
}
