import { realpathSync } from "node:fs";
import { spawnSync } from "node:child_process";
import type { DispatchAdapterInterface } from "../adapter-interfaces/dispatch.adapter-interface.ts";

export class DispatchAdapter implements DispatchAdapterInterface {
  private readonly root: string;
  private readonly assess: DispatchAdapterInterface["validateWorkOrder"];
  private readonly runner: DispatchAdapterInterface["getRunner"];

  constructor(root: string, assess: DispatchAdapterInterface["validateWorkOrder"], runner: DispatchAdapterInterface["getRunner"]) {
    this.root = root;
    this.assess = assess;
    this.runner = runner;
  }

  validateWorkOrder(name: string) { return this.assess(name); }

  checkout(path = this.root) { return realpathSync(path); }

  getRunner() { return this.runner(); }

  async runCommand(command: string) {
    return spawnSync("sh", ["-c", command], { cwd: this.root, stdio: "inherit" }).status;
  }
}
