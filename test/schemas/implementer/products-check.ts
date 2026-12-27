import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { appendFileSync, chmodSync, existsSync, globSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { products } from "../../../factory/plant.ts";
import { sources as inspection } from "../../../factory/inspection/framework/handlers/inspection.routes.ts";
import { sources as planning } from "../../../factory/planning/framework/handlers/planning.routes.ts";
import type { CliSource } from "../../../factory/shared/framework/router/index.ts";
import { inTurn } from "../../../factory/shared/framework/router/turns.ts";
import { TurnAdapter } from "../../../factory/shared/infrastructure/adapters/turn.adapter.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { writeCrossingChange } from "../../../factory/shared/test/integration/ready-change.fixture.ts";
import { EVERY_KIND, startCommand, TWO_SERVERS } from "../support/every-kind-of-product.ts";
import { write } from "../support/factory-fixtures.ts";

/** Spec: `implementer`, "Checks run over each product alone" and "Each product's specs and acceptance tests live under that product". */
const CLI = fileURLToPath(new URL("../../../factory/main.ts", import.meta.url));

const activeProduct = (name: string) => ({ root: `apps/${name}`, schema: "clean-backend", transports: ["cli"] });

const monorepo = (entries: object = { api: activeProduct("api"), worker: activeProduct("worker") }) => {
  const root = mkdtempSync(join(tmpdir(), "products-check-"));
  write(
    root,
    "factory.config.ts",
    `export default ${JSON.stringify({
      products: entries,
    })};\n`,
  );
  return root;
};

/** A file in the domain of `product` that breaks a rule of its layer: an entity importing the schema package. */
const breakRule = (root: string, product: string) =>
  write(
    root,
    `apps/${product}/src/orders/domain/entities/order.entity.ts`,
    'import { z } from "zod";\nexport const id = z.string();\n',
  );

const check = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, [CLI, "line", "check", "--layer", "domain", ...args], {
    cwd: root,
    encoding: "utf8",
  });

describe("Rule: Checks run over each product alone", () => {
  it.each([{ broken: "api", failing: "api" }, { broken: "worker", failing: "worker" }])(
    "a rule broken in `$broken` fails `$failing`",
    ({ broken, failing }) => {
      const root = monorepo();
      breakRule(root, broken);
      const r = check(root);
      expect(r.status).not.toBe(0);
      expect(r.stdout).toContain(`failing products: ${failing}\n`);
    },
    120_000,
  );

  it("--product runs the check of that product only", () => {
    const root = monorepo();
    breakRule(root, "api");
    expect(check(root, "--product", "worker").status).toBe(0);
    expect(check(root, "--product", "api").status).not.toBe(0);
  }, 120_000);
});

const spec = (name: string, rows: number) => `# ${name} Specification

## Purpose

Scratch capability that doubles a number, to check acceptance generation per product.

## Requirements

### Requirement: A thing is done

The system SHALL double the given number.

#### Scenario Outline: doubling \`<input>\` gives \`<output>\`

- **GIVEN** the number \`<input>\` <!-- numberGiven -->
- **WHEN** the thing is done <!-- thingDone -->
- **THEN** the result is \`<output>\` <!-- resultIs -->

##### Examples:

  | input | output |
  | ----- | ------ |
${Array.from({ length: rows }, (_, i) => `  | ${i} | ${i * 2} |`).join("\n")}
`;

describe("Rule: Each product's specs and acceptance tests live under that product", () => {
  const rows = [
    { product: "api", path: "openspec/specs/api/orders/list/spec.md", gauge: "apps/api/test/acceptance/orders/list.feature.test.ts", count: 2, other: "apps/worker/test/acceptance/orders" },
    { product: "worker", path: "openspec/specs/worker/billing/charge/spec.md", gauge: "apps/worker/test/acceptance/billing/charge.feature.test.ts", count: 1, other: "apps/api/test/acceptance/billing" },
  ];
  let root: string;

  beforeAll(() => {
    root = monorepo();
    for (const { path, count } of rows) write(root, path, spec(path, count));
    const result = spawnSync(process.execPath, [CLI, "gauge", "make"], { cwd: root, encoding: "utf8" });
    expect(result.status, result.stdout + result.stderr).toBe(0);
  });

  for (const { path, product, gauge, count, other } of rows) {
    it(`the spec \`${path}\` of \`${product}\` generates \`${gauge}\``, () => {
      expect(readFileSync(join(root, gauge), "utf8").match(/\btest\(/g)).toHaveLength(count);
      expect(existsSync(join(root, other))).toBe(false);
    });
  }
});

describe("Rule: A legacy product is declared by its folder alone and no check runs over it", () => {
  const checks = [
    { other: "api-legacy", legacy: true, checked: ["api"], unchecked: "api-legacy" },
    { other: "worker", legacy: false, checked: ["api", "worker"], unchecked: "none" },
  ];

  for (const { other, legacy, checked, unchecked } of checks) {
    const declarations = `api at apps/api, ${other} at apps/${other}${legacy ? " marked legacy" : ""}`;

    it(`with the products \`${declarations}\`, \`factory line check\` checks \`${checked.join(", ")}\` and names \`${unchecked}\` as legacy`, () => {
      const root = monorepo({
        api: activeProduct("api"),
        [other]: legacy ? { root: `apps/${other}`, legacy: true } : activeProduct(other),
      });
      breakRule(root, other);

      const result = check(root);
      const reported = [...result.stdout.matchAll(/^■ product ([^:\n]+)$/gm)].map((match) => match[1]);
      expect(reported).toEqual(checked);
      if (legacy) {
        expect(result.stdout).toContain(`■ product ${other}: legacy, unchecked`);
        expect(result.stdout).not.toContain("failing products:");
        expect(result.status, result.stderr).toBe(0);
      } else {
        expect(result.stdout).not.toContain("legacy, unchecked");
        expect(result.stdout).toContain(`failing products: ${other}`);
        expect(result.status).not.toBe(0);
      }
    }, 120_000);
  }

  it("a product declared \`api-legacy at apps/api-legacy marked legacy\` is \`accepted\`", async () => {
    const root = monorepo({ "api-legacy": { root: "apps/api-legacy", legacy: true } });
    await expect(products.projectProducts(root)).resolves.toEqual([]);
  });

  it("a product declared \`api-legacy at apps/api-legacy with no schema\` is \`refused, naming the root and the schema\`", async () => {
    const root = monorepo({ "api-legacy": { root: "apps/api-legacy" } });
    await expect(products.projectProducts(root)).rejects.toThrow(/api-legacy .* root and a schema/);
  });
});

/** A change of the products `api` (clean-backend) and `web` (clean-react), in a project that declares a third one, `worker`. */
describe("a change that crosses two products, through the command", () => {
  const project = crossingProject();
  const environment = { ...process.env, OPENAI_API_KEY: "", CLAUDE_PROJECT_DIR: project.root };
  const run = (...args: string[]) => project.cli(environment, ...args);
  const entityOf = (product: string) => `apps/${product}/src/billing/domain/entities/invoice.entity.ts`;

  beforeAll(() => writeCrossingChange(project));
  afterAll(() => rmSync(project.root, { recursive: true, force: true }));

  it("validates", () => {
    expect(run("work-order", "validate", "check-order")).toEqual({ status: 0, output: "ready: check-order (clean-backend)" });
  });

  it("does not validate without the walk of its crossing", () => {
    writeCrossingChange(project, { walk: null });
    const { status, output } = run("work-order", "validate", "check-order");
    writeCrossingChange(project);

    expect(status).toBe(1);
    expect(output).toContain("crossing-walked");
  });

  describe("once started", () => {
    beforeAll(() => {
      const started = run("stage", "start", "check-order");
      expect(started.status, started.output).toBe(0);
    });

    it.each([
      { product: "api", status: 0 },
      { product: "web", status: 0 },
      { product: "worker", status: 2 },
    ])("its guard answers $status to a file of $product", ({ product, status }) => {
      const authorized = run("write", "authorize", entityOf(product));

      expect(authorized.status, authorized.output).toBe(status);
      if (status) expect(authorized.output).toContain("belongs to the product worker");
    });
  });

  it("is verified over the specs and the workstreams of both products, and not without its walk", () => {
    writeCrossingChange(project, { done: true });
    const unwalked = run("work-order", "inspect", "check-order");
    const walked = run("work-order", "inspect", "check-order", "--procedure", "local-walk@local=passed");

    expect(unwalked.status).toBe(1);
    expect(unwalked.output).toContain("api/billing/pay-invoice · Paying an invoice");
    expect(unwalked.output).toContain("web/billing/pay-invoice · Paying an invoice");
    expect(unwalked.output).toMatch(/checks: failing in .*api\/app-domain.*web\/app-domain/);
    expect(unwalked.output).not.toContain("worker/");
    expect(unwalked.output).toContain("procedure local-walk in local: not executed");
    expect(walked.output).not.toContain("procedure local-walk in local: not executed");
  }, 240_000);
});

describe("a change that crosses products of every kind, through the command", () => {
  const project = crossingProject(EVERY_KIND);
  const environment = { ...process.env, OPENAI_API_KEY: "", CLAUDE_PROJECT_DIR: project.root };
  const run = (...args: string[]) => project.cli(environment, ...args);
  const many = ["api", "billing", "notifier", "web", "admin", "store", "mobile", "contracts"];

  afterAll(() => rmSync(project.root, { recursive: true, force: true }));

  it("names the one product no walk proves, and validates once a walk names them all but the one that serves nothing", () => {
    writeCrossingChange(project, { products: many, walk: "@env:local @product:api,billing,notifier,web,admin,store" });
    const without = run("work-order", "validate", "check-order");
    writeCrossingChange(project, { products: many, walk: "@env:local @product:api,billing,notifier,web,admin,store,mobile" });

    expect(without.output.match(/no walk proves \w+/g)).toEqual(["no walk proves mobile"]);
    expect(run("work-order", "validate", "check-order")).toEqual({ status: 0, output: "ready: check-order (clean-backend)" });
  });

  it("opens every folder it names and no other", () => {
    const started = run("stage", "start", "check-order");
    expect(started.status, started.output).toBe(0);

    const files = [...many.filter((name) => name !== "contracts"), "worker"].map((name) =>
      [name, name === "mobile" ? "apps/mobile/ios/OrdersView.swift" : `apps/${name}/src/billing/domain/entities/invoice.entity.ts`] as const);
    const opened = files.filter(([, file]) => run("write", "authorize", file).status === 0).map(([name]) => name);

    expect(opened).toEqual(["api", "billing", "notifier", "web", "admin", "store", "mobile"]);
  }, 120_000);

  it("is verified by the walk of an app whose schema has no workstreams, and by none of its checks", () => {
    writeCrossingChange(project, { products: ["api", "mobile"], done: true });
    const { output } = run("work-order", "inspect", "check-order");

    expect(output).toContain("procedure local-walk in local: not executed");
    expect(output).toMatch(/checks: failing in api\/app-domain(?!.*mobile)/);
    expect(output).not.toContain("end-to-end run of mobile");
  }, 240_000);
});

/** A project of two servers with tests of every kind, where the unit tests of one fail and the code of both breaks rules. */
const projectWithAFailingProduct = () => {
  const { root, write: add } = crossingProject(TWO_SERVERS);

  for (const product of ["api", "worker"]) {
    add(`apps/${product}/src/orders/domain/entities/${product}.entity.ts`, `import { readFileSync } from "node:fs";\nexport const ${product}Text = readFileSync("${product}");\n`);

    for (const kind of ["unit", "integration", "acceptance"])
      add(`apps/${product}/test/${kind}/orders/${product}-${kind}.test.ts`, `import { existsSync } from "node:fs";
import { expect, it } from "vitest";

it("judges the ${kind} tests of ${product}", async () => {
  while (process.env.HOLD && !existsSync("go")) await new Promise((resolve) => setTimeout(resolve, 20));
  expect("${product}").toBe("${kind === "unit" ? "api" : product}");
}, 60_000);
`);
  }

  return root;
};

const CACHE = "node_modules/.cache/factory";

/** The files a run left in the checkout; the folders of the runs and the turns stay, empty. */
const leftIn = (root: string) => [
  ...globSync(`${CACHE}/**/*`, { cwd: root, withFileTypes: true }).filter((entry) => entry.isFile()).map(({ name }) => name),
  ...["runs", "turns/checkout"].flatMap((folder) => existsSync(join(root, CACHE, folder)) ? readdirSync(join(root, CACHE, folder)) : []),
  ...globSync(["**/.factory-*"], { cwd: root, exclude: (name) => name === "node_modules" }),
];

/** What a run answers, without the times and without what `fallow` says of its own cache. */
const answerOf = ({ status, output }: { status: number | null; output: string }) => ({
  status,
  lines: output.split("\n").map((line) => line.replace(/\d+(\.\d+)?\s?m?s\b.*/, "").trim())
    .filter((line) => line && !/^(Start at|Duration|Finished in)|Graph cache/.test(line)).sort(),
});

const until = async (happens: () => boolean) => {
  for (let tries = 0; !happens() && tries < 1200; tries += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  expect(happens()).toBe(true);
};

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
