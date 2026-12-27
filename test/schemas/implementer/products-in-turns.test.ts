import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { sources as inspection } from "../../../factory/inspection/framework/handlers/inspection.routes.ts";
import { sources as planning } from "../../../factory/planning/framework/handlers/planning.routes.ts";
import type { CliSource } from "../../../factory/shared/framework/router/index.ts";
import { inTurn } from "../../../factory/shared/framework/router/turns.ts";
import { TurnAdapter } from "../../../factory/shared/infrastructure/adapters/turn.adapter.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { EVERY_KIND, leftIn, startCommand, TWO_SERVERS, until } from "../support/every-kind-of-product.ts";

describe("Rule: What cannot be shared is used in turns", () => {
  const { root, write: add } = crossingProject({ ...TWO_SERVERS, web: { ...EVERY_KIND.web, modulePackages: false }, admin: { ...EVERY_KIND.admin, modulePackages: false } });
  const declared: Record<string, CliSource> = Object.fromEntries([...Object.values(inspection), ...Object.values(planning)].map((source) => [source.command, source]));

  for (const product of ["web", "admin"]) {
    const tool = `apps/${product}/node_modules/.bin/e2e`;
    add(tool, "#!/bin/sh\ntouch started\nwhile [ -n \"$HOLD\" ] && [ ! -e ../../go ]; do sleep 0.05; done\n");
    chmodSync(join(root, tool), 0o755);
  }

  const alive: Promise<unknown>[] = [];
  const start = (args: string[], environment?: NodeJS.ProcessEnv) => {
    const run = startCommand(root, args, environment);
    alive.push(run.ended);

    return run;
  };
  const release = () => writeFileSync(join(root, "go"), "");

  /** `first` while it runs: the end-to-end tool is the one that waits, and any other command takes the turns its route says. */
  const running = (first: string) => {
    const [subject, verb, ...args] = first.split(" ");
    const command = `${subject} ${verb}`;
    if (args[0] === "e2e") return start(first.split(" "), { HOLD: "1" }).ended;

    return inTurn(new TurnAdapter(root), {}, { command, args, input: {}, workingDirectory: root }, declared[command]!.uses!(args), async () => {
      await until(() => existsSync(join(root, "go")));

      return {};
    });
  };

  beforeEach(() => ["go", "apps/web/started", "apps/admin/started"].forEach((file) => rmSync(join(root, file), { force: true })));
  // A test that fails leaves no run waiting for the next one.
  afterEach(async () => { release(); await Promise.all(alive.splice(0)); });
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it.each([
    ["gauge run unit", "line check", "goes with it"],
    ["gauge make", "gauge run unit", "waits for it to end"],
    ["gauge run unit", "gauge make", "waits for it to end"],
    ["gauge make", "gauge make --check", "waits for it to end"],
    ["gauge run e2e --product web", "gauge run e2e --product admin", "waits for it to end"],
    ["artifact publish", "artifact publish", "waits for it to end"],
  ])("while `%s` runs, `%s` `%s`", async (first, second, does) => {
    const before = running(first);
    alive.push(before);
    if (first.includes("e2e")) await until(() => existsSync(join(root, "apps/web/started")));
    const after = start(second.split(" "));
    let ended = false;
    void after.ended.then(() => { ended = true; });
    const waiting = `waiting for \`factory ${first}\` (process `;

    if (does === "goes with it") {
      await until(() => ended);
      expect(after.output()).not.toContain("waiting for");
    } else {
      await until(() => after.output().includes(waiting));
      expect(ended).toBe(false);
      expect(existsSync(join(root, "apps/admin/started"))).toBe(false);
    }

    release();
    await before;
    await after.ended;
    expect(leftIn(root)).toEqual([]);
  }, 120_000);

  it("A turn that does not come is refused", async () => {
    const first = start(["gauge", "run", "e2e", "--product", "web"], { HOLD: "1" });
    await until(() => existsSync(join(root, "apps/web/started")));
    const said: string[] = [];
    const operation = { ran: false };

    const refused = await inTurn(
      new TurnAdapter(root, (line) => said.push(line), 200), {}, { command: "gauge make", args: [], input: {}, workingDirectory: root }, { checkout: "writing" },
      async () => { operation.ran = true; return {}; },
    );

    expect(refused.failure).toMatchObject({ kind: "refused" });
    expect(refused.failure?.message).toContain("`factory gauge run e2e --product web` (process ");
    expect(said).toHaveLength(1);
    expect(operation.ran).toBe(false);
    release();
    expect((await first.ended).status).toBe(0);
  }, 120_000);

  it.each([["reading", "goes on"], ["writing", "fails"]] as const)("where nothing can be written, a run %s %s", (access, does) => {
    const closed = mkdtempSync(join(tmpdir(), "products-check-"));
    chmodSync(closed, 0o555);
    const take = () => new TurnAdapter(closed).take("checkout", access, "work-order validate");

    try {
      if (does === "goes on") expect(take()).toBeTypeOf("function");
      else expect(take).toThrow("EACCES");
    } finally {
      chmodSync(closed, 0o755);
      rmSync(closed, { recursive: true, force: true });
    }
  });

  it("a command that a run starts goes in the turn of that run", async () => {
    const environment: NodeJS.ProcessEnv = {};
    const request = { command: "gauge make", args: [], input: {}, workingDirectory: root };

    const nested = await inTurn(new TurnAdapter(root), environment, request, { checkout: "writing" }, async () => {
      const started = await start(["gauge", "make", "--check", "--product", "api"], environment).ended;

      return { data: started };
    });

    expect(nested.data).toMatchObject({ status: 0 });
  }, 120_000);
});
