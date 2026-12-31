import type { OpenedCheckoutResponse, WorktreeAdapterInterface } from "../../../../shared/infrastructure/adapter-interfaces/worktree.adapter-interface.ts";
import type { RaisedResponse } from "../../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { RouteResponse, StageCheckoutAdapterInterface } from "../../../infrastructure/adapter-interfaces/stage-checkout.adapter-interface.ts";
import type { CertificationResponse } from "../../../infrastructure/adapter-interfaces/stage-start.adapter-interface.ts";

type Given = {
  worktrees?: { path: string; branch: string }[];
  record?: OpenedCheckoutResponse[];
  /** What each checkout has uncommitted, by its folder; the one of the change is `.`. */
  uncommitted?: Record<string, string[]>;
  /** What each checkout certifies, by its folder. */
  certifications?: Record<string, CertificationResponse>;
  /** What was raised in each checkout, by its folder. */
  raised?: Record<string, RaisedResponse[]>;
  findings?: string[];
  route?: RouteResponse;
  plan?: string;
  /** What the preparation of a checkout prints when it fails. */
  fails?: string;
};

/** The worktrees, the branches and the answers of the commands of one repository, with each call it was asked. */
export class InMemoryStageCheckoutAdapter implements StageCheckoutAdapterInterface {
  readonly calls: string[] = [];
  readonly record: OpenedCheckoutResponse[];
  private readonly held: Given;

  constructor(given: Given = {}) {
    this.held = given;
    this.record = [...given.record ?? []];
  }

  readonly worktrees: WorktreeAdapterInterface = {
    place: () => ({ home: "/home/ana", repository: "shop" }),
    worktrees: () => this.held.worktrees ?? [],
    opened: (change) => this.record.filter((opened) => opened.change === change && (this.held.worktrees ?? []).some(({ path }) => path === opened.checkout)),
    keep: (opened) => {
      this.calls.push(`keep ${opened.checkout}`);
      this.record.push(opened);
    },
    add: (path, branch) => {
      this.calls.push(`add ${path} ${branch}`);
      this.held.worktrees = [...this.held.worktrees ?? [], { path, branch }];

      return { status: 0, output: "" };
    },
    uncommitted: (path = ".") => this.held.uncommitted?.[path] ?? [],
    putAway: (path, branch, message) => {
      this.calls.push(`put away ${path}: ${message}`);

      return (this.held.uncommitted?.[path] ?? []).length > 0 && branch !== "";
    },
    merge: (branch, message) => {
      this.calls.push(`merge ${branch}: ${message}`);

      return { commit: "m1" };
    },
    remove: (path, branch, keepBranch) => {
      this.calls.push(`remove ${path}${keepBranch ? ` keeping ${branch}` : ""}`);
    },
    closings: () => [],
    left: () => [],
  };

  async declaresProducts() {
    return false;
  }

  async routeOf(change: string) {
    return this.held.route?.change === change ? this.held.route : undefined;
  }

  async certification(_change: string, checkout = ".") {
    return this.held.certifications?.[checkout] ?? { phases: [] };
  }

  async findings() {
    return this.held.findings ?? [];
  }

  builders() {
    return ["factory-app-domain", "factory-seams"];
  }

  async kinds() {
    return ["app-domain", "infrastructure"];
  }

  prepare(path: string, change: string, phase: number, repair: boolean) {
    this.calls.push(`prepare ${path} for ${change} ${phase}${repair ? " to repair it" : ""}`);

    return this.held.fails === undefined ? { status: 0, output: "" } : { status: 1, output: this.held.fails };
  }

  planOf() {
    return this.held.plan ?? "";
  }

  closeSeams(path: string) {
    this.calls.push(`close the seams in ${path}`);

    return { commit: "c0" };
  }

  bringPhase(path: string, _change: string, phase: number) {
    this.calls.push(`bring phase ${phase} from ${path}`);
  }

  release(_change: string, phase: number) {
    this.calls.push(`release ${phase}`);
  }

  raisedIn(path: string) {
    return this.held.raised?.[path] ?? [];
  }

  async takeFeedback(path: string) {
    this.calls.push(`take the feedback of ${path}`);
  }

  async raise(_change: string, phase: number, says: string) {
    this.calls.push(`raise on ${phase}: ${says}`);
  }
}
