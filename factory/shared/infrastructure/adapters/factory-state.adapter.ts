import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import type { FactoryStateAdapterInterface } from "../adapter-interfaces/factory-state.adapter-interface.ts";

export class FactoryStateAdapter implements FactoryStateAdapterInterface {
  fileOf(root: string, change: string, name: "hold.json" | "judgements.json" | "published.json" | "line-check.json"): string {
    const project = resolve(root);
    const hash = createHash("sha256").update(project).digest("hex");

    return join(tmpdir(), "factory-state", `${basename(project)}-${hash}`, change, name);
  }
}
