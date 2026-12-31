import { PlantException } from "../../../shared/domain/exceptions/plant.exceptions.ts";
import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { basename, join, posix } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { TurnAdapter } from "../../../shared/infrastructure/adapters/turn.adapter.ts";
import { E2eToolReportSchema, GaugeKindResponseSchema } from "../adapter-interfaces/gauge-run.adapter-interface.ts";

import type { E2eTest, E2eRun, E2eRunner } from "../adapter-interfaces/gauge-run.adapter-interface.ts";
import type { GaugeRunAdapterInterface, GaugeRunnerTools } from "../adapter-interfaces/gauge-run.adapter-interface.ts";
import type * as GaugeRunAdapterInterfaceModule from "../adapter-interfaces/gauge-run.adapter-interface.ts";

/** Milliseconds a test may take. */
const PATIENCE = 120_000;

const runtime = new ProcessAdapter();

const fileSystem = new FileSystemAdapter();

const createTest = (tools: GaugeRunnerTools): Pick<typeof GaugeRunAdapterInterfaceModule, "E2E_TOOLS" | "testsOf" | "runE2e" | "test"> => {
  const { PROJECT_ROOT } = tools;
  const { readFileSync, rmSync, writeFileSync, existsSync, globSync } = fileSystem;
  const { spawnSync, environment, nodeExecutable } = runtime;

  const roots = () => ModuleRootsValueObject.of(tools.config);

  const KINDS = {
    acceptance: () => roots().testPattern("acceptance", "**/*.test.ts"),
    integration: () => roots().testPattern("integration", "**/*.test.ts"),
    unit: () => roots().testPattern("unit", "**/*.test.ts"),
  };

  const E2E_TOOLS = {
    e2e: "0.22.0",
    "@e2e-dev/web": "0.15.4",
    "@e2e-dev/acp": "0.1.0",
  } as const;




  const outcomes = { skipped: "skipped", passed: "passed", flaky: "flaky" } as const;

  const testsOf = (report: unknown): E2eTest[] =>
    (report == null ? [] : E2eToolReportSchema.parse(report).run?.results ?? [])
      .filter((result) => result.status !== outcomes.skipped)
      .map((result) => ({
        test: `${basename(result.file).replace(/\.e2e\.[cm]?[jt]s$/, "")} · ${result.titlePath.at(-1)}`,
        result:
          result.status === outcomes.passed || result.status === outcomes.flaky ? "passed" : "failed",
      }));

  /** What a product needs to run its end-to-end tests: a server calls its product with the library alone, without a browser engine or a model. */
  const toolsOf = (platform: string): string[] =>
    Object.entries(E2E_TOOLS)
      .filter(([name]) => platform === "web" || name === "e2e")
      .map(([name, version]) => `${name}@${version}`);

  /** The real tool: `e2e run <root> --reporter json`, its telemetry off, replaying a committed cache strictly. */
  const realRunner = (platform: string): E2eRunner => (cwd, root, env) => {
    const bin = join(cwd, "node_modules/.bin/e2e");

    const binary = existsSync(bin)
      ? bin
      : join(PROJECT_ROOT, "node_modules/.bin/e2e");

    if (!existsSync(binary))
      return {
        status: 2,
        output: `the project has no end-to-end tool: add ${toolsOf(platform).join(", ")} to its development dependencies`,
      };

    const strict = existsSync(join(cwd, ".e2e/cache"))
      ? ["--strict-cache"]
      : [];

    const report = join(cwd, ".e2e/report.json");
    rmSync(report, { force: true });

    const result = spawnSync(
      binary,
      ["run", root, "--reporter", "list", ...strict],
      { cwd, env, encoding: "utf8" },
    );

    return {
      status: result.status,
      output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
      report: existsSync(report)
        ? JSON.parse(readFileSync(report, "utf8"))
        : undefined,
    };
  };

  const runE2e = (
    { platform, cwd, root, holdsTests }: { platform: string; cwd: string; root: string; holdsTests: boolean },
    run: E2eRunner = realRunner(platform),
  ): { status: number; output: string; tests: E2eTest[] } => {
    // A server may have no entry to prove yet; a web product always has journeys, so the tool decides for it.
    if (platform !== "web" && !holdsTests)
      return { status: 0, output: "the product has no end-to-end tests: nothing to run", tests: [] };

    let result: E2eRun;
    let tests: E2eTest[];

    try {
      result = run(cwd, root, { ...environment(), E2E_TELEMETRY_DISABLED: "1" });
      tests = testsOf(result.report);
    } catch (cause) {
      throw new QualityException("Unable to read the end-to-end report", { cause });
    }

    if (result.status === 0 || result.status === 1)
      return { status: result.status, output: result.output, tests };

    const why =
      result.status === 3
        ? "the app, the browser or the model could not be reached"
        : result.status === 4
          ? "the end-to-end tool failed inside"
          : result.status === 130
            ? "the run was interrupted"
            : "the configuration, a credential or the selection is wrong";

    return {
      status: 2,
      output: `the end-to-end run could not start (status ${result.status}): ${why}\n${result.output}`,
      tests,
    };
  };

  const test = async (args: string[]): Promise<number> => {
    const [kind] = args;
    const report = args.indexOf("--report");
    const option = args.indexOf("--module");
    const module = option === -1 ? undefined : args[option + 1];

    if (option !== -1 && !module) {
      console.error("Name a module after --module.");

      return 2;
    }

    if (kind === "e2e") {
      const { config, product } = tools;

      // One module's folder, or every module's tests: the tool takes a glob of files, never one of folders.
      const selection = module
        ? roots().testRoot("e2e", module)
        : config.e2e.includes("{module}") ? roots().testPattern("e2e", "**/*.e2e.ts") : config.e2e;

      const tests = selection.endsWith(".e2e.ts") ? selection : join(selection, "**/*.e2e.ts");

      // The tool keeps its report in the folder of the product and serves it on the port the project chose, which another product may choose too.
      const command = ["gauge run", ...args, ...(product.name ? ["--product", product.name] : [])].join(" ");
      let leave: () => void;

      try {
        leave = new TurnAdapter(PROJECT_ROOT).take("end-to-end tests", "writing", command);
      } catch (cause) {
        if (!(cause instanceof PlantException)) throw cause;
        console.error(cause.message);

        return 2;
      }

      let result: ReturnType<typeof runE2e>;

      try {
        result = runE2e({
          platform: config.platform.name,
          holdsTests: globSync(tests, { cwd: PROJECT_ROOT }).length > 0,
          cwd: join(PROJECT_ROOT, product.root),
          // The tool reads the selection relative to the `e2e.config.ts` of the product it runs in.
          root: posix.relative(product.root, selection),
        });
      } finally {
        leave();
      }

      console.log(result.output);

      if (report !== -1)
        writeFileSync(
          args[report + 1]!,
          JSON.stringify({ tests: result.tests }, null, 2),
        );

      return result.status;
    }

    const gauge = GaugeKindResponseSchema.safeParse(kind);

    if (!gauge.success) {
      console.error(
        `Unknown kind of test: ${kind}. Kinds: ${[...Object.keys(KINDS), "e2e"].join(", ")}`,
      );

      return 2;
    }

    const runner = join(PROJECT_ROOT, "node_modules/vitest/vitest.mjs");

    if (!existsSync(runner)) {
      console.error(
        "the project has no test runner: add vitest to its development dependencies",
      );

      return 2;
    }

    const root = module ? roots().testRoot(gauge.data, module) + "/**/*.test.ts" : KINDS[gauge.data]();
    const path = new RunFilesAdapter(PROJECT_ROOT).own(`vitest.${kind}.config.mjs`);

    writeFileSync(
      path,
      `export default ${JSON.stringify({
        root: PROJECT_ROOT,
        test: {
          include: [root],
          environment: "node",
          passWithNoTests: true,
          // A test that waits for a process is slow on a loaded machine, and nothing is wrong with it.
          testTimeout: PATIENCE,
          // Runs share these notes and the first one empties them after an installation, while the checks of other modules use them.
          fsModuleCache: false,
        },
      })};\n`,
    );

    const reporters =
      report === -1
        ? []
        : [
            "--reporter=default",
            "--reporter=json",
            `--outputFile.json=${args[report + 1]}`,
          ];

    const result = spawnSync(
      nodeExecutable,
      [runner, "run", "--config", path, ...reporters],
      {
        stdio: "inherit",
      },
    );

    return result.status ?? 1;
  };

  return { E2E_TOOLS, testsOf, runE2e, test };
};

export class GaugeRunAdapter implements GaugeRunAdapterInterface {
  readonly E2E_TOOLS: typeof GaugeRunAdapterInterfaceModule.E2E_TOOLS;
  readonly testsOf: typeof GaugeRunAdapterInterfaceModule.testsOf;
  readonly runE2e: typeof GaugeRunAdapterInterfaceModule.runE2e;
  readonly test: typeof GaugeRunAdapterInterfaceModule.test;

  constructor(tools: GaugeRunnerTools) {
    const runner = createTest(tools);
    this.E2E_TOOLS = runner.E2E_TOOLS;
    this.testsOf = runner.testsOf;
    this.runE2e = runner.runE2e;
    this.test = runner.test;
  }
}
