import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { basename, dirname, join, relative } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { NodeToolAdapter, type RunNodeTool } from "../../../shared/infrastructure/adapters/node-tool.adapter.ts";
import { randomUUID } from "node:crypto";
import { AstBuilder, compile, GherkinClassicTokenMatcher, Parser } from "@cucumber/gherkin";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { GaugeRunRecordSchema, type DrawingRecord, type DrawingTools } from "../adapter-interfaces/gherkin.adapter-interface.ts";
import type { GaugeLayout, GeneratedPorts, GherkinAdapterInterface, Layout, Options } from "../adapter-interfaces/gherkin.adapter-interface.ts";

const { runTool } = new ProcessAdapter();

const { existsSync, globSync, lstatSync, mkdirSync, readFileSync, rmSync } = new FileSystemAdapter();

function scenariosOfDelta(file: string) {
  const feature = runTool("opsx-gherkin", [file], { bin: "opsx-to-feature" });
  if (feature.status !== 0) throw new QualityException(`Invalid scenario specification ${file}: ${feature.stderr.trim()}`, { cause: feature });
  const document = new Parser(new AstBuilder(randomUUID), new GherkinClassicTokenMatcher()).parse(feature.stdout);
  const requirements = new Map<string, string>();

  for (const { rule } of document.feature?.children ?? []) {
    if (!rule || rule.tags.some(tag => ["@openspec-removed", "@openspec-renamed"].includes(tag.name))) continue;

    for (const { scenario } of rule.children)
      if (scenario) requirements.set(scenario.id, rule.name);
  }

  return compile(document, file, randomUUID).flatMap(scenario => {
    const requirement = requirements.get(scenario.astNodeIds[0]!);

    return requirement ? [{ requirement, scenario: scenario.name }] : [];
  });
}


const createGenerated = ({
  ARCHITECTURE_SPECS,
  FACTORY_REPOSITORY,
  SOURCE_EXT,
  productOf,
  holderNames,
  loadHolder,
}: GeneratedPorts): GaugeLayout => {
  const productTestOf = (spec: string, options: Options): string =>
    join(ModuleRootsValueObject.of(options).testRoot("acceptance", basename(dirname(spec))), `${basename(spec)}.feature.test.ts`);

  const testOf = (spec: string, layout: Layout): string | undefined => {
    if (!layout.repository) return productTestOf(spec, layout.options);
    const [folder] = layout.adapterFolders(spec);

    return folder === undefined
      ? undefined
      : join(folder, `${basename(spec)}.feature.test.ts`);
  };

  const layoutOf = async (root: string, named?: string): Promise<Layout> => {
    const { config, name } = await productOf(root, named);

    if (root !== FACTORY_REPOSITORY)
      return {
        repository: false,
        options: config,
        product: name || undefined,
        adapterFolders: () => [],
      };

    const owners = new Map<string, Set<string>>();

    for (const holder of await holderNames(root))
      for (const dir of Object.values(
        (await loadHolder(holder, root)).workstreamDirs,
      ))
        for (const rules of globSync(`*.rules${SOURCE_EXT}`, { cwd: dir })) {
          const layer = basename(rules, `.rules${SOURCE_EXT}`);
          const folders = owners.get(layer) ?? new Set<string>();
          folders.add(relative(root, dir));
          owners.set(layer, folders);
        }

    const adapters = new Map(
      globSync("**/*.feature.steps.ts", {
        cwd: root,
        exclude: (file) => [HarnessAdapter.paths.dependencies, "dist", "workstreams"].includes(file),
      }).map((file) => [basename(file, ".feature.steps.ts"), dirname(file)]),
    );

    const layers = relative(
      join(root, HarnessAdapter.paths.specifications),
      join(root, ARCHITECTURE_SPECS),
    );

    return {
      repository: true,
      options: config,
      adapterFolders: (spec) => {
        const name = basename(spec);
        const folders = dirname(spec) === layers ? owners.get(name) : undefined;
        const adapter = adapters.get(name);

        return folders ? [...folders] : adapter ? [adapter] : [];
      },
    };
  };

  return { productTestOf, testOf, layoutOf };
};

const createGenerate = <Loaded>({
  layoutOf,
  productTestOf,
  mergedSpecs,
  DEVELOPING,
  PROJECT_ROOT,
  rubricExamples,
  config,
  loadSchema,
  schemaNames,
  emitSchema,
  schemaFiles,
}: DrawingTools<Loaded>, runTool: RunNodeTool): { generate(args: string[], record?: (drawing: DrawingRecord) => void): Promise<number> } => {
  const generate = async (args: string[], record?: (drawing: DrawingRecord) => void): Promise<number> => {
    const check = args.includes("--check");
    const flag = args.lastIndexOf("--product-specs");
    const productSpecs = flag >= 0 ? args[flag + 1]! : config.productSpecs;
    let failed = false;

    const write = (spec: string, dir: string, name: string, path?: string) => {
      const gherkin = runTool("opsx-gherkin", [spec], {
        bin: "opsx-to-feature",
      });

      if (gherkin.status !== 0) {
        failed = true;
        console.error(`${spec}: ${gherkin.stderr.trim()}`);

        return;
      }

      const feature = gherkin.stdout + (DEVELOPING && !path ? rubricExamples(dir, name) : "");

      const generated = runTool(
        "feat2test",
        [
          "generate",
          dir,
          "--stdin",
          "--format",
          "feature",
          "--source",
          `${name}.feature`,
          "--runner",
          "vitest",
          ...(check ? ["--check"] : []),
        ],
        { input: feature, show: true },
      );

      if (generated.status !== 0) failed = true;
      else if (path) record?.({ path, file: join(dir, `${name}.feature.test.ts`), gherkin: gherkin.stdout });
    };

    if (DEVELOPING) {
      for (const name of schemaNames()) {
        const schema = await loadSchema(name);
        const dir = join(PROJECT_ROOT, HarnessAdapter.paths.installedSchemas, name);

        if (existsSync(dir) && lstatSync(dir).isSymbolicLink()) continue;

        if (!check) {
          rmSync(dir, { recursive: true, force: true });
          emitSchema(schema, dir);
        } else if (
          Object.entries(schemaFiles(schema)).some(
            ([path, text]) =>
              !existsSync(join(dir, path)) ||
              readFileSync(join(dir, path), "utf8") !== text,
          )
        ) {
          failed = true;

          console.error(
            `out of date: ${HarnessAdapter.paths.installedSchemas}/${name}: run \`pnpm exec factory gauge make\``,
          );
        }
      }
    }

    let merged: Awaited<ReturnType<typeof mergedSpecs>>;

    try {
      merged = await mergedSpecs(PROJECT_ROOT);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));

      return 1;
    }

    try {
      const from = merged?.root ?? PROJECT_ROOT;

      if (DEVELOPING) {
        const layout = await layoutOf(PROJECT_ROOT);

        for (const file of globSync(`${HarnessAdapter.paths.specifications}/**/spec.md`, {
          cwd: from,
        }).sort()) {
          const spec = relative(HarnessAdapter.paths.specifications, dirname(file));
          for (const folder of layout.adapterFolders(spec)) write(join(from, file), folder, basename(spec));
        }
      }

      for (const spec of globSync(productSpecs, { cwd: from }).sort()) {
        const useCase = basename(dirname(spec));
        const test = productTestOf(dirname(spec), config);
        const dir = dirname(test);
        if (!check) mkdirSync(dir, { recursive: true });
        write(join(from, spec), dir, useCase, relative(HarnessAdapter.paths.specifications, dirname(spec)));
      }
    } finally {
      merged?.dispose();
    }

    return failed ? 1 : 0;
  };

  return { generate };
};

export class GherkinAdapter<Loaded> extends NodeToolAdapter implements GherkinAdapterInterface {
  static layout = createGenerated;
  static scenariosOfDelta = scenariosOfDelta;

  makeGauges(args: readonly string[]) {
    return this.collect(this.generate, args, "drawings", GaugeRunRecordSchema);
  }

  readonly generate: GherkinAdapterInterface["generate"];

  constructor(tools: DrawingTools<Loaded>) {
    super(tools.runTool);
    this.generate = createGenerate(tools, this.runTool).generate;
  }
}
