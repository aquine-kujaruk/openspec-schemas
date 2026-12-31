import type { AuditRunResponse, CheckpointRunAdapterInterface } from "../../../infrastructure/adapter-interfaces/checkpoint-run.adapter-interface.ts";
import type { StageCertificationResponse } from "../../../infrastructure/adapter-interfaces/stage-hold.adapter-interface.ts";

type Zone = StageCertificationResponse["unowned"][number];

/** What each run comes to, as the test says, and everything that was asked. */
export class InMemoryCheckpointRunAdapter implements CheckpointRunAdapterInterface {
  private zones: Zone[] = [];
  private held: string[] = [];
  private status = 0;
  readonly runs: string[] = [];

  /** The commit that attests the zone of each workstream of billing; one that is stale is said to be so. */
  attested(commits: Record<string, string>, state: Zone["state"] = "current"): void {
    this.zones = Object.entries(commits).map(([name, commit]) => ({
      subject: { module: "billing", name }, kinds: [], wholeChecks: false, state, commit, moved: [], ran: false, passed: [], failed: [], findings: [],
    }));
  }

  holds(...keys: string[]): void {
    this.held = keys;
  }

  exits(status: number): void {
    this.status = status;
  }

  async command(command: string, root: string, minutes: number) {
    this.runs.push(`${command} in ${root} for ${minutes}`);

    return { status: this.status, output: `${command} ended` };
  }

  unset(keys: string[]): string[] {
    return keys.filter((key) => !this.held.includes(key));
  }

  async certify(change: string, checkOnly: boolean): Promise<StageCertificationResponse> {
    this.runs.push(`certify ${change}${checkOnly ? " only to check" : ""}`);

    return { change, phases: [], unowned: this.zones, certified: true, refused: [], marks: [], mayStart: [] };
  }

  async audit(change: string): Promise<AuditRunResponse> {
    this.runs.push(`audit ${change}`);

    return { complete: false, causes: ["OPEN_CODE_API_KEY is not set"], warnings: [] };
  }
}
