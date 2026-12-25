import type { AccessParams } from "../../domain/schemas/turn.schema.ts";

export interface TurnAdapterInterface {
  /** This run. */
  readonly run: string;
  /** Waits until this run may use `place`, saying what it waits for, and gives how to leave it. */
  take(place: string, access: AccessParams, command: string): () => void;
  /** Whether `run` has its turn over `place`, so what it starts goes with it. */
  isHeld(place: string, run: string): boolean;
}
