import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** This repository installs its last release as `factory` and imports its working tree by self-reference. */
const REPOSITORY = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(join(REPOSITORY, "package.json"), "utf8"));

describe("the repository resolves itself and its release apart", () => {
  it("is named factory and exports its sdk", () => {
    expect(manifest.name).toBe("factory");
    expect(manifest.exports["./sdk"]).toBe("./factory/sdk.ts");
  });

  it("imports factory/sdk from its own working tree", () => {
    const resolve = createRequire(join(REPOSITORY, "schemas/spec-plan/schema.ts")).resolve;

    expect(resolve("factory/sdk")).toBe(join(REPOSITORY, "factory/sdk.ts"));
  });

  it("runs its working tree through factory:dev", () => {
    expect(manifest.scripts["factory:dev"]).toBe("node factory/main.ts");
  });
});
