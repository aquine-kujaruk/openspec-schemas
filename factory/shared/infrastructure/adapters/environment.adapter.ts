import { fileSystem } from "./file-system.adapter.ts";
import { join } from "node:path";

const { existsSync, readFileSync } = fileSystem;

export class EnvironmentAdapter {
  variables(): NodeJS.ProcessEnv {
    return process.env;
  }

  readonly loadEnv = (
    root: string,
    env: NodeJS.ProcessEnv,
  ): Record<string, string | undefined> => {
    const file = join(root, ".env");
    const fromFile: Record<string, string> = {};

    if (existsSync(file))
      for (const line of readFileSync(file, "utf8").split("\n")) {
        const match =
          /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);

        if (match && !line.trim().startsWith("#"))
          fromFile[match[1]!] = match[2]!.replace(/^(["'])(.*)\1$/, "$2");
      }

    return { ...fromFile, ...env };
  };
}

export const environment = new EnvironmentAdapter();
