import { once } from "node:events";
import { appendFileSync, existsSync, globSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { CACHE, leftIn, projectWithAFailingProduct, startCommand, until } from "../support/every-kind-of-product.ts";
import { write } from "../support/factory-fixtures.ts";

/** What a run answers, without the times and without what `fallow` says of its own cache. */
const answerOf = ({ status, output }: { status: number | null; output: string }) => ({
  status,
  lines: output.split("\n").map((line) => line.replace(/\d+(\.\d+)?\s?m?s\b.*/, "").trim())
    .filter((line) => line && !/^(Start at|Duration|Finished in)|Graph cache/.test(line)).sort(),
});

describe("Rule: Runs at once answer as they would alone", () => {
  const root = projectWithAFailingProduct();
  const alone = new Map<string, ReturnType<typeof answerOf>>();
  const run = async (command: string) => answerOf(await startCommand(root, command.split(" ")).ended);

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it.each([
    ["gauge run unit --product api", "gauge run unit --product worker"],
    ["gauge run unit --product worker", "gauge run integration --product worker"],
    ["gauge run unit --product worker", "gauge run unit --product worker"],
    ["line check --whole --product api", "line check --whole --product worker"],
    ["line check --whole --product api", "line check --whole --product api"],
    ["module check orders --product worker", "gauge run acceptance --product api"],
  ])("`%s` and `%s` at once each answer as they do alone", async (first, second) => {
    for (const command of [first, second]) if (!alone.has(command)) alone.set(command, await run(command));

    expect(await Promise.all([run(first), run(second)])).toEqual([alone.get(first), alone.get(second)]);
    expect(leftIn(root)).toEqual([]);
  }, 180_000);

  it("two type checks of a project that compiles incrementally share what was built, and leave nothing else", async () => {
    const compiled = projectWithAFailingProduct();
    write(compiled, "tsconfig.json", JSON.stringify({ compilerOptions: { incremental: true, target: "es2023", module: "preserve", noEmit: true, strict: true, skipLibCheck: true, types: [] }, include: ["apps"] }));
    symlinkSync(fileURLToPath(new URL("../../../node_modules/typescript", import.meta.url)), join(compiled, "node_modules/typescript"), "dir");
    const check = async (product: string) => answerOf(await startCommand(compiled, ["line", "check", "--whole", "--product", product]).ended);

    try {
      const [api, worker] = [await check("api"), await check("worker")];

      expect(await Promise.all([check("api"), check("worker"), check("api")])).toEqual([api, worker, api]);
      expect(leftIn(compiled).sort()).toEqual(["types.apps%2Fapi.tsbuildinfo", "types.apps%2Fworker.tsbuildinfo"]);
      expect(globSync("**/*.tsbuildinfo", { cwd: compiled, exclude: (name) => name === "node_modules" })).toEqual([]);
    } finally {
      rmSync(compiled, { recursive: true, force: true });
    }
  }, 180_000);

  it("the two products answer otherwise alone, so an answer given for the other is seen", () => {
    expect(alone.get("gauge run unit --product api")?.status).toBe(0);
    expect(alone.get("gauge run unit --product worker")?.status).toBe(1);
  });
});

describe("Rule: A run leaves none of its files behind", () => {
  it.each([
    ["passes", "none of its files"],
    ["fails", "none of its files"],
    ["is killed, and another run starts", "none of its files"],
  ])("a run that `%s` leaves `%s`", async (ends) => {
    const root = projectWithAFailingProduct();
    const product = ends === "fails" ? "worker" : "api";
    const runs = join(root, CACHE, "runs");

    try {
      const run = startCommand(root, ["gauge", "run", "unit", "--product", product], { HOLD: "1" });
      await until(() => existsSync(runs) && readdirSync(runs).length === 1);
      const [name] = readdirSync(runs);

      if (ends.startsWith("is killed")) {
        const beside = join(root, `.factory-${name}-graph.tsconfig.json`);
        writeFileSync(beside, "{}");
        appendFileSync(join(runs, name!, "beside"), `${beside}\n`);
        const killed = once(run.command, "exit");
        run.command.kill("SIGKILL");
        await killed;
        expect(leftIn(root)).toContain(`.factory-${name}-graph.tsconfig.json`);
        writeFileSync(join(root, "go"), "");
        expect((await startCommand(root, ["gauge", "run", "unit", "--product", product]).ended).status).toBe(0);
      } else {
        writeFileSync(join(root, "go"), "");
        expect((await run.ended).status).toBe(product === "worker" ? 1 : 0);
      }

      expect(leftIn(root)).toEqual([]);
    } finally {
      writeFileSync(join(root, "go"), "");
      rmSync(root, { recursive: true, force: true });
    }
  }, 120_000);
});
