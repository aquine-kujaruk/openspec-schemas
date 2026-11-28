import type { spawnSync } from "node:child_process";

export interface ProcessAdapterInterface {
  spawnSync: typeof spawnSync;
}
