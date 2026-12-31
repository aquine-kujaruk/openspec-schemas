import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { AttestedParams, CloseMarkParams, ClosingCommitParams, PassedCheckParams, ZoneParams, ZoneRunParams } from "../../domain/schemas/certificate.schema.ts";

export interface CertificateRepositoryInterface {
  /** The route of an open change, each phase with the product it builds; undefined for a change this checkout does not hold. */
  routeOf(change: string): Promise<RouteParams | undefined>;
  /** The last closing commit of each phase the history holds, by its number. */
  closingsOf(change: string): Promise<Record<number, string>>;
  holdsUncommitted(): Promise<boolean>;
  zonesOf(products: (string | undefined)[]): Promise<ZoneParams[]>;
  /** What the last commit of the history that attests the zone says of it. */
  attestedOf(zone: ZoneParams): Promise<AttestedParams | undefined>;
  /** What the last run of the zone that passed in this checkout says of it. */
  rememberedOf(zone: ZoneParams): Promise<AttestedParams | undefined>;
  runZone(zone: ZoneParams): Promise<ZoneRunParams>;
  rememberRun(zone: ZoneParams, passed: PassedCheckParams[]): Promise<void>;
  /** Commits whatever the checkout has uncommitted, or refuses it and says why. */
  commitClosing(closing: Pick<ClosingCommitParams, "closes" | "attests">): Promise<{ commit: string } | { refused: string[] }>;
  markClosed(change: string, phase: number): Promise<CloseMarkParams>;
}
