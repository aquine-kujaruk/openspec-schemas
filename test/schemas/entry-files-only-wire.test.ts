import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { modulePackageProject } from "../../factory/shared/test/integration/module-packages.fixture.ts";

const ENTRY = globSync("factory/*.ts").filter((file) => !file.endsWith("/sdk.ts"));
const TRANSPORT = /\bconsole\.(?:log|error|warn|info)\b|\bprocess\.(?:argv|exit|stdin)\b|readFileSync\(0\b/;
const CALLS_USE_CASE = /\.execute\(/;

describe("the entry files only wire", () => {
  it.each(ENTRY)("%s neither speaks to the transport nor runs a use case", (file) => {
    const text = readFileSync(file, "utf8");

    expect(text).not.toMatch(TRANSPORT);
    expect(text).not.toMatch(CALLS_USE_CASE);
  });
});

/** Writes down every file of the command a run loads. */
const RECORDER = `data:text/javascript,${encodeURIComponent(`
  import { registerHooks } from "node:module";
  import { appendFileSync } from "node:fs";
  registerHooks({ load(url, context, next) { appendFileSync(process.env.LOADED_FILES, url + "\\n"); return next(url, context); } });
`)}`;

/** The contexts whose files an order loads. The routes of every context are left out: the entry reads them to know the orders there are. */
function contextsLoadedBy(...order: string[]): string[] {
  const { root, cliWithEnvironment } = modulePackageProject();
  const loaded = join(root, "loaded.txt");
  cliWithEnvironment({ ...process.env, LOADED_FILES: loaded, NODE_OPTIONS: `--import ${RECORDER}` }, ...order);

  const contexts = readFileSync(loaded, "utf8").split("\n")
    .filter((url) => !url.endsWith(".routes.ts"))
    .flatMap((url) => /\/factory\/([a-z-]+)\/(?:domain|application|infrastructure|framework)\//.exec(url)?.[1] ?? []);

  return [...new Set(contexts)].filter((context) => context !== "shared").sort();
}

describe("an order loads only the contexts it uses", () => {
  // Every order builds on the process and the checks of a line; what else one loads voids the kept results of the tests that start it.
  it.each([
    { order: ["line", "audit"], contexts: ["audit", "engineering", "inspection"] },
    { order: ["commit", "authorize"], contexts: ["change-control", "engineering", "inspection"] },
    { order: ["process", "list"], contexts: ["engineering", "inspection", "maintenance"] },
    { order: ["stage", "start", "none"], contexts: ["engineering", "floor", "inspection"] },
    { order: ["module", "check", "none"], contexts: ["engineering", "inspection", "maintenance"] },
    // `check:vite-plus` names the contexts of the next three in `vite.config.ts`.
    { order: ["line", "prepare"], contexts: ["engineering", "inspection", "maintenance"] },
    { order: ["line", "check"], contexts: ["engineering", "inspection", "maintenance"] },
    { order: ["gauge", "run", "unit"], contexts: ["engineering", "inspection", "maintenance"] },
    { order: ["equipment", "inspect"], contexts: ["engineering", "inspection", "maintenance"] },
    { order: ["work-order", "validate", "none"], contexts: ["engineering", "inspection", "planning"] },
    { order: ["artifact", "move", "none"], contexts: ["engineering", "inspection", "standardization"] },
  ])("$order loads $contexts", ({ order, contexts }) => {
    expect(contextsLoadedBy(...order)).toEqual(contexts);
  });
});
