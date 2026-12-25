import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { ScopedCheckResponseSchema, ArchitectureViolationResponseSchema } from "../adapter-interfaces/lint.adapter-interface.ts";
import { basename, dirname, join, matchesGlob, relative, resolve, sep } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { NodeToolAdapter, type RunNodeTool } from "../../../shared/infrastructure/adapters/node-tool.adapter.ts";
import typescript from "typescript";
import { RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { ProcessAdapter, capture, jsonOf } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { FallowReportSchema, InspectionRecordSchema, TypescriptManifestResponseSchema } from "../adapter-interfaces/lint.adapter-interface.ts";

import type {
  Architecture, Check, InspectionFinding, InspectionTools, Layer, LintRules, OxlintOverride,
  PlatformParams, QualityCheck, Rule, VetoedParams,
} from "../adapter-interfaces/lint.adapter-interface.ts";

import type { LintAdapterInterface, RulesPorts } from "../adapter-interfaces/lint.adapter-interface.ts";
import type * as RuleCatalogue from "../adapter-interfaces/lint.adapter-interface.ts";

const fileSystem = new FileSystemAdapter();

const TSC_ERROR = /^(.+?)\((\d+),(\d+)\): error (TS\d+): /;
const TSC_ERROR_WITHOUT_FILE = /^error (TS\d+): /;

export const layersOf = (architecture: Architecture): Layer[] =>
  architecture.workstreams.flatMap((workstream) => workstream.layers);

export const COVERAGE_RULE = "every-file-in-a-zone";

/** The finding of a check whose import graph could not be read, or lacks a source file of the product. */
const GRAPH_RULE = "import-graph-is-read";
const GRAPH_TITLE = "the rules read every source file of the product through the import graph";
const UNJUDGED = "The rules of names, shape and imports judged nothing";

export const oxlintOverrides = (architecture: Architecture): OxlintOverride[] =>
  layersOf(architecture).flatMap((layer) => layer.oxlint?.(architecture.platform) ?? []);

export const oxlintConfig = (overrides: OxlintOverride[], root?: string) => ({
  categories: { correctness: "off" },
  overrides: root
    ? overrides.map((options) => ({
        ...options,
        files: options.files?.map((fallow) => `${root}/${fallow}`),
      }))
    : overrides,
});

export const fallowConfig = (architecture: Architecture) => {
  const fallows = layersOf(architecture).flatMap((layer) => (layer.fallow ? [layer.fallow] : []));
  const zones = fallows.flatMap((fallow) => fallow.zones);
  const names = zones.map((zone) => zone.name);

  const callees = (what: "all" | "persistence") =>
    (what === "all" ? architecture.platform.all : architecture.platform.persistence).map(
      (glob) => `${glob}.*`,
    );

  return {
    ignorePatterns: architecture.ignore,
    boundaries: {
      zones,
      rules: fallows.flatMap((fallow) =>
        fallow.boundaries.map((boundary) => ({
          from: boundary.from,
          allow: boundary.allow === "*" ? names.filter((name) => name !== boundary.from) : boundary.allow,
        })),
      ),
      calls: {
        forbidden: fallows.flatMap((fallow) =>
          fallow.forbiddenCalls.map((check) => ({
            from: check.from,
            callee: callees(check.what),
          })),
        ),
      },
      coverage: { requireAllFiles: true, allowUnmatched: architecture.allowUnmatched },
    },
  };
};

export type ImportVeto = {
  id: string;
  names: string[];
  patterns: string[];
  message: string;
};

const restrictedImportsOf = (vetoes: ImportVeto[]): LintRules => ({
  "no-restricted-imports": [
    "error",
    {
      paths: vetoes.flatMap((violation) =>
        violation.names.map((name) => ({ name, message: `[${violation.id}] ${violation.message}` })),
      ),
      patterns: vetoes.flatMap((violation) =>
        violation.patterns.length
          ? [{ group: violation.patterns, message: `[${violation.id}] ${violation.message}` }]
          : [],
      ),
    },
  ],
});

export const restrictedImports = (
  id: string,
  names: string[],
  patterns: string[],
  message: string,
): LintRules => restrictedImportsOf([{ id, names, patterns, message }]);

export const restrictedGlobals = (
  id: string,
  names: string[],
  where = "in infrastructure/adapters",
): LintRules => ({
  "no-restricted-globals": [
    "error",
    ...names.map((name) => ({
      name,
      message: `[${id}] ${name} only ${where}`,
    })),
  ],
});

export const coreRules = (
  vetoed: VetoedParams,
  platform: PlatformParams,
  message: string,
  more: ImportVeto[] = [],
): LintRules => ({
  ...restrictedImportsOf([
    {
      id: "no-framework-import",
      names: vetoed.packages,
      patterns: vetoed.patterns,
      message,
    },
    ...more,
  ]),
  ...restrictedGlobals("no-environment", platform.all),
});

export const schemaPackageVeto = (options: {
  schemaPackage: string;
}): ImportVeto => ({
  id: "schema-package-only-at-boundaries",
  names: [options.schemaPackage],
  patterns: [`${options.schemaPackage}/*`],
  message: `${options.schemaPackage} is imported only in domain/schemas, infrastructure/adapter-interfaces and infrastructure/adapters`,
});

const createRules = ({
  workingDirectory,
  projectFiles,
  extractGraph,
  withUpstream,
  product,
  digest,
}: RulesPorts): Pick<typeof RuleCatalogue, "archunitRules" | "graphFiles" | "idsInMessages" | "ownRuleIds" | "ruleIds" | "deterministicIds" | "ledger"> => {
  const { existsSync, writeFileSync, readFileSync } = fileSystem;

  const projectTsconfig = (): string => {
    const own = join(product.root, "tsconfig.json");
    if (product.root !== "." && existsSync(own)) return own;
    if (existsSync("tsconfig.json")) return "tsconfig.json";
    const root = workingDirectory();
    const path = new RunFilesAdapter(root).own("tsconfig.json");

    writeFileSync(
      path,
      JSON.stringify({
        compilerOptions: {
          target: "es2023",
          module: "esnext",
          moduleResolution: "bundler",
          allowImportingTsExtensions: true,
          jsx: "preserve",
          noEmit: true,
          skipLibCheck: true,
        },
        include: [`${root}/**/*.ts`, `${root}/**/*.tsx`],
        exclude: [`${root}/**/${HarnessAdapter.paths.dependencies}/**`],
      }),
    );

    return path;
  };

  const archunitRules = (
    architecture: Architecture,
    tsconfig?: string,
    modules?: string[],
  ): Array<{ layer: string; rules: Rule[] }> =>
    layersOf(architecture).map((eachLayer) => ({
      layer: eachLayer.name,
      rules:
        eachLayer.archunit?.({
          files: () => projectFiles(tsconfig ?? projectTsconfig()),
          opts: { allowEmptyTests: true },
          modules,
        }) ?? [],
    }));

  const graphFiles = async (tsconfig: string): Promise<string[]> =>
    [...new Set((await extractGraph(tsconfig)).flatMap((edge) => [edge.source, edge.target]))];

  const ID_IN_MESSAGE = /\[([a-z0-9]+(?:-[a-z0-9]+)*)\]/g;

  const idsInMessages = (text: string): string[] =>
    [...text.matchAll(ID_IN_MESSAGE)].map((match) => match[1]);

  const idsOf = (architecture: Architecture, ids: Set<string>): Set<string> => {
    const only = {
      ...architecture,
      workstreams: architecture.workstreams.filter((workstream) => ids.has(workstream.id)),
    };

    const fallow = layersOf(only).flatMap((layer) =>
      [
        ...(layer.fallow?.boundaries ?? []),
        ...(layer.fallow?.forbiddenCalls ?? []),
      ].flatMap((result) => (result.id ? [result.id] : [])),
    );

    const oxlint = idsInMessages(JSON.stringify(oxlintOverrides(only)));

    const archunit = archunitRules(only).flatMap((layerRules) =>
      layerRules.rules.map((result) => result.id),
    );

    const checks = only.workstreams.flatMap((workstream) => workstream.checks.map((check) => check.id));

    return new Set([
      ...fallow,
      ...oxlint,
      ...archunit,
      ...checks,
      ...(fallow.length ? [COVERAGE_RULE] : []),
      ...(archunit.length ? [GRAPH_RULE] : []),
    ]);
  };

  const ownRuleIds = (architecture: Architecture, workstream: string): Set<string> =>
    idsOf(architecture, new Set([workstream]));

  const ruleIds = (architecture: Architecture, workstream: string): Set<string> =>
    idsOf(architecture, new Set(withUpstream(architecture.workstreams, workstream).map((workstream) => workstream.id)));

  const deterministicIds = (architecture: Architecture): Set<string> =>
    new Set([
      ...idsOf(architecture, new Set(architecture.workstreams.map((workstream) => workstream.id))),
      ...(architecture.checks ?? []).map((check) => check.id),
    ]);

  const sections = (text: string): Array<{ heading: string; body: string }> =>
    text.split(/^## /m).slice(1).map((part) => ({
      heading: part.slice(0, part.indexOf("\n")).trim(),
      body: part,
    }));

  const messagesWith = (value: unknown, id: string): string[] => {
    if (typeof value === "string") return value.includes(`[${id}]`) ? [value] : [];
    if (Array.isArray(value)) return value.flatMap((item) => messagesWith(item, id));

    return value && typeof value === "object"
      ? Object.values(value).flatMap((item) => messagesWith(item, id))
      : [];
  };

  const ledger = (
    architecture: Architecture,
    exampleFiles: string[],
    rubricFiles: string[],
  ): Record<string, string> => {
    const examples = exampleFiles.flatMap((file) => sections(readFileSync(file, "utf8")));

    const casesOf = (id: string) =>
      examples.filter(({ heading }) => heading === id || heading.startsWith(`${id} ·`)).map(({ body }) => body);

    const titles = new Map(
      archunitRules(architecture).flatMap((layerRules) => layerRules.rules.map((result) => [result.id, result.title] as const)),
    );

    const overrides = oxlintOverrides(architecture);

    const fallow = new Map(
      layersOf(architecture).flatMap((layer) =>
        [...(layer.fallow?.boundaries ?? []), ...(layer.fallow?.forbiddenCalls ?? [])]
          .flatMap((result) => (result.id ? [[result.id, JSON.stringify(result)] as const] : [])),
      ),
    );

    const checks = new Map(
      [...architecture.workstreams.flatMap((workstream) => workstream.checks), ...(architecture.checks ?? [])].map((check) => [check.id, check.args.join(" ")] as const),
    );

    const rules = [...deterministicIds(architecture)].map((id) => [
      id,
      [titles.get(id), fallow.get(id), checks.get(id), ...messagesWith(overrides, id)].filter(Boolean).join("\n"),
    ] as const);

    const rows = rubricFiles.flatMap((file) =>
      readFileSync(file, "utf8").split("\n").flatMap((line) => {
        const id = /^\|\s*(S\d+)\s*\|/.exec(line)?.[1];

        return id ? [[id, line] as const] : [];
      }),
    );

    return Object.fromEntries(
      [...rules, ...rows]
        .map(([id, definition]) => [id, digest([id, definition, ...casesOf(id)].join("\n"))] as const)
        .sort(([left], [right]) => left.localeCompare(right)),
    );
  };

  return { archunitRules, graphFiles, idsInMessages, ownRuleIds, ruleIds, deterministicIds, ledger };
};

const createCheck = (tools: InspectionTools, runTool: RunNodeTool): {check: QualityCheck} => {
  const { fileOf, generate, withUpstream, runFiles, PROJECT_ROOT, architecture, config, product, archunitRules, graphFiles } = tools;
  const { globSync, writeFileSync } = tools.files ?? fileSystem;
  const { existsSync } = new FileSystemAdapter();

  type Selection = { layers: Layer[]; checks: Check[]; whole: boolean };

  const option = (args: string[], name: string): string | undefined => {
    const index = args.indexOf(name);

    return index === -1 ? undefined : args[index + 1];
  };

  const scopeCheck = (body: ReturnType<Check["config"]>): ReturnType<Check["config"]> => {
    const excluded = [...product.elsewhere, ...config.ignore];

    if (!excluded.length) return body;
    const { ignorePatterns = [] } = ScopedCheckResponseSchema.parse(body);

    return { ...body, ignorePatterns: [...ignorePatterns, ...excluded] };
  };

  const check = async (
    args: string[],
    record?: (finding: InspectionFinding) => void,
    say: (line: string) => void = console.log,
  ): Promise<number> => {
    const all = architecture.workstreams;
    const layer = option(args, "--layer");
    const workstream = option(args, "--workstream");
    const onlyModule = option(args, "--module");

    if (args.includes("--module") && (!onlyModule || onlyModule.startsWith("--"))) {
      console.error("Name the module with --module <module>.");

      return 2;
    }

    if (onlyModule && args.includes("--whole")) {
      console.error("--whole checks the product and cannot be used with --module.");

      return 2;
    }

    const select = (): Selection | undefined => {
      if (args.includes("--layer")) {
        const found = all
          .flatMap((workstream) => workstream.layers)
          .find((eachLayer) => eachLayer.name === layer);

        if (found) return { layers: [found], checks: [], whole: false };
        const known = all.flatMap((workstream) => workstream.layers.map((layer) => layer.name));
        console.error(`Unknown layer: ${layer}. Layers: ${known.join(", ")}`);

        return undefined;
      }

      if (args.includes("--workstream")) {
        if (all.some((eachWorkstream) => eachWorkstream.id === workstream)) {
          const workstreams = withUpstream(all, workstream!);

          return {
            layers: workstreams.flatMap((workstream) => workstream.layers),
            checks: workstreams.flatMap((workstream) => workstream.checks),
            whole: false,
          };
        }

        console.error(
          `Unknown workstream: ${workstream}. Workstreams: ${all.map((workstream) => workstream.id).join(", ")}`,
        );

        return undefined;
      }

      if (args.includes("--whole"))
        return { layers: [], checks: architecture.checks ?? [], whole: false };

      return {
        layers: all.flatMap((workstream) => workstream.layers),
        checks: [
          ...all.flatMap((workstream) => workstream.checks),
          ...(architecture.checks ?? []),
        ],
        whole: true,
      };
    };

    const selected = select();
    if (!selected) return 2;
    const { layers, checks, whole } = selected;

    const roots = ModuleRootsValueObject.of(config);
    const rootFor = (module: string) => config.modules.replace(/\/\*$/, "") + "/" + module;

    const foldersFor = (module: string) => [
      rootFor(module),
      roots.testRoot("acceptance", module),
      roots.testRoot("unit", module),
      roots.testRoot("integration", module),
    ];

    const selectedRoots = onlyModule ? foldersFor(onlyModule) : [];
    const sharedRoots = onlyModule && onlyModule !== "shared" ? foldersFor("shared") : [];
    const inputFolders = [...selectedRoots, ...sharedRoots];

    const otherModules = onlyModule ? globSync(config.modules)
      .map((folder) => basename(folder))
      .filter((name) => name !== onlyModule && name !== "shared") : [];

    const ignorePatterns = [
      ...architecture.ignore,
      ...product.elsewhere,
      ...otherModules.flatMap((name) => foldersFor(name).map((folder) => folder + "/**")),
    ];

    const moduleRoots = selectedRoots.map((folder) => resolve(PROJECT_ROOT, folder) + sep);

    const inModule = (file: string): boolean =>
      !onlyModule || moduleRoots.some((root) => resolve(PROJECT_ROOT, file).startsWith(root));

    const compose = (name: string, body: unknown): string => {
      const path = runFiles.own(name);
      writeFileSync(path, JSON.stringify(body, null, 2));

      return path;
    };

    const projectTsconfig = (): string | undefined =>
      [join(product.root ?? ".", "tsconfig.json"), "tsconfig.json"].map((path) => resolve(PROJECT_ROOT, path)).find(existsSync);

    /** The TypeScript files the rules must read: the module's, or what the product's type check reads. */
    const sourcesToRead = (): string[] => {
      const all = (folder: string) => [`${folder}/**/*.ts`, `${folder}/**/*.tsx`];

      const patterns = onlyModule
        ? inputFolders.flatMap(all)
        : [
            ...config.entry,
            ...all(config.modules.replace(/\/\*$/, "")),
            ...(["acceptance", "unit", "integration", "e2e"] as const).flatMap((kind) => all(roots.testRoot(kind, "*"))),
          ];

      const left = onlyModule ? [] : [...config.ignore, ...product.elsewhere].filter((pattern) => !pattern.startsWith("!"));

      return [...new Set(patterns.flatMap((pattern) => globSync(pattern, { cwd: PROJECT_ROOT, exclude: ["**/node_modules/**"] })))]
        .map((file) => file.split(sep).join("/"))
        .filter((file) => /\.tsx?$/.test(file) && (onlyModule || !file.endsWith(".feature.test.ts")) && !left.some((pattern) => matchesGlob(file, pattern)))
        .sort();
    };

    /**
     * The configuration the import graph is read from. ArchUnit names every file from the folder of its tsconfig,
     * and the rules match paths from the root of the project, so it is written there, whatever tsconfig the project has.
     */
    const graphTsconfig = (sources: string[]): string | undefined => {
      if (!sources.length) return undefined;
      const original = projectTsconfig();
      const file = runFiles.beside(PROJECT_ROOT, "graph.tsconfig.json");
      const files = sources.map((source) => resolve(PROJECT_ROOT, source));
      const defaults = { compilerOptions: { module: "esnext", moduleResolution: "bundler", jsx: "preserve" }, include: [] };

      const body = onlyModule
        ? { ...(original ? { extends: original } : defaults), files, include: [] }
        : { ...(original ? { extends: original, references: [{ path: original }] } : defaults), files };

      writeFileSync(file, JSON.stringify(body));

      return file;
    };

    /** What the import graph does not hold: every source it lacks, or the configuration when it cannot be read at all. */
    const unread = async (tsconfig: string, sources: string[]): Promise<Array<{ file: string; message: string }>> => {
      try {
        const held = new Set((await graphFiles(tsconfig)).map((file) => file.split(sep).join("/")));

        return sources.filter((source) => !held.has(source)).map((file) => ({
          file,
          message: `this source file of the product is not in the import graph. ${UNJUDGED} about it. Check that the project's tsconfig.json can read it as TypeScript and run the check again.`,
        }));
      } catch (error) {
        const original = projectTsconfig();
        const reason = (error instanceof Error ? error.message : String(error)).split("\n")[0]!.replaceAll(tsconfig, original ?? tsconfig);

        return [{
          file: relative(PROJECT_ROOT, original ?? tsconfig).split(sep).join("/"),
          message: `the import graph of the product could not be read: ${reason} ${UNJUDGED}. Repair the file and run the check again.`,
        }];
      }
    };

    let failed = false;

    const zones = new Set(
      layers.flatMap((layer) => layer.fallow?.zones.map((zone) => zone.name) ?? []),
    );

    if (zones.size) {
      say(
        `\n▶ fallow (imports, calls, coverage) in zones ${[...zones].join(", ")}`,
      );

      const { stdout } = runTool("fallow", [
        "architecture",
        "--format",
        "json",
        "--quiet",
        ...(onlyModule ? ["--no-cache"] : []),
        "--config",
        compose("fallow.json", fallowConfig(onlyModule ? { ...architecture, ignore: ignorePatterns } : architecture)),
      ]);

      const result = FallowReportSchema.parse(jsonOf(stdout));

      const found = [
        ...result.boundary_violations
          .filter((violation) => zones.has(violation.from_zone) && inModule(violation.from_path))
          .map((violation) => `${violation.from_path}: ${violation.from_zone} → ${violation.to_zone}`),
        ...result.boundary_call_violations
          .filter((violation) => zones.has(violation.zone) && inModule(violation.path))
          .map((violation) => `${violation.path}: forbidden call in ${violation.zone}`),
        ...result.boundary_coverage_violations
          .filter((violation) => inModule(violation.path))
          .map((violation) => `${violation.path}: [${COVERAGE_RULE}]`),
      ];

      for (const fallow of found) {
        say(`  ${fallow}`);
        record?.({ file: fallow.split(": ")[0]!, standard: fallow.match(/\[([^\]]+)\]/)?.[1] ?? "architecture", tool: "fallow" });
      }

      if (found.length) failed = true;
      else say("  no violations");
    }

    const overrides = layers.flatMap(
      (layer) => layer.oxlint?.(architecture.platform) ?? [],
    );

    const lintFiles = [
      ...new Set(
        overrides
          .flatMap((options) => options.files ?? [])
          .flatMap((pattern) =>
            globSync(pattern, { exclude: (fallow) => fallow.includes(HarnessAdapter.paths.dependencies) }),
          ),
      ),
    ].filter((fallow) => /\.tsx?$/.test(fallow) && inModule(fallow));

    if (lintFiles.length) {
      say(
        `\n▶ oxlint (packages and globals) over ${lintFiles.length} files`,
      );

      const result = runTool(
        "oxlint",
        [
          "-c",
          compose("oxlint.json", oxlintConfig(overrides, PROJECT_ROOT)),
          ...lintFiles,
        ],
        { show: true },
      );

      if (result.status !== 0) {
        failed = true;
        record?.({ file: "", standard: "lint", tool: "oxlint" });
      }
    } else say("\n▶ oxlint: no files");

    const sources = layers.length ? sourcesToRead() : [];
    const projectConfig = graphTsconfig(sources);

    try {
      if (layers.length && (!onlyModule || projectConfig)) {
        say("\n▶ archunit (names and shape)");

        const only = {
          ...architecture,
          workstreams: [{ id: "", layers, checks: [], dependsOn: [] }],
        };

        const missing = projectConfig ? await unread(projectConfig, sources) : [];
        let broken = missing.length;
        if (missing.length) say(`  ${GRAPH_RULE} · ${GRAPH_TITLE}`);

        for (const { file, message } of missing) {
          say(`    ${file}: [${GRAPH_RULE}] ${message}`);
          record?.({ file, standard: GRAPH_RULE, tool: "archunit" });
        }

        for (const { rules } of missing.length ? [] : archunitRules(only, projectConfig, onlyModule ? [onlyModule, "shared"] : undefined))
          for (const rule of rules) {
            const violations = (await rule.check()).filter((violation) => {
              if (!onlyModule) return true;
              const { cycle } = ArchitectureViolationResponseSchema.parse(violation);

              return cycle
                ? cycle.some(({ sourceLabel }) => inModule(sourceLabel))
                : inModule(fileOf(violation));
            });

            if (!violations.length) continue;
            broken += violations.length;
            say(`  ${rule.id} · ${rule.title}`);

            for (const violation of violations) {
              const file = fileOf(violation);
              const { message } = ArchitectureViolationResponseSchema.parse(violation);
              say(`    ${file}${message ? `: ${message}` : ""}`);
              record?.({ file, standard: rule.id, tool: "archunit" });
            }
          }

        if (broken) failed = true;
        else say("  no violations");
      }
    } finally {
      if (projectConfig) runFiles.discard(projectConfig);
    }

    const findTsc = (folder: string): string | undefined => {
      const stop = resolve(PROJECT_ROOT);

      for (let dir = resolve(folder); ; dir = dirname(dir)) {
        const manifest = join(dir, HarnessAdapter.paths.dependencies, "typescript", "package.json");

        if (existsSync(manifest)) {
          const { bin } = TypescriptManifestResponseSchema.parse(JSON.parse(fileSystem.readFileSync(manifest, "utf8")));
          const path = typeof bin === "string" ? bin : bin?.tsc;
          if (path) return join(dirname(manifest), path);
        }

        if (dir === stop || dirname(dir) === dir) return undefined;
      }
    };

    /** Whether TypeScript keeps what it built from one check to the next, which the project may say in a configuration this one extends. */
    const compilesIncrementally = (tsconfig: string): boolean => {
      const { options } = typescript.parseJsonConfigFileContent(
        typescript.readConfigFile(tsconfig, typescript.sys.readFile).config ?? {}, { ...typescript.sys, readDirectory: () => [] }, dirname(tsconfig),
      );

      return Boolean(options.incremental || options.composite);
    };

    const typeCheck = (eachCheck: Check): boolean => {
      const folder = resolve(PROJECT_ROOT, product.root ?? ".");
      const tsc = findTsc(folder);

      if (!tsc) {
        say(`  no TypeScript found for ${eachCheck.id}: run setup (factory equipment inspect) and install the project's typescript`);
        record?.({ file: "", standard: eachCheck.id, tool: "tsc" });

        return true;
      }

      const defaults = compose(`${eachCheck.id}.defaults.json`, eachCheck.config(config));
      const absolute = (pattern: string) => resolve(PROJECT_ROOT, pattern);
      const sourcesOf = (pattern: string) => [`${pattern}.ts`, `${pattern}.tsx`];
      const modulesRoot = config.modules.replace(/\/\*$/, "");

      const original = [join(product.root ?? ".", "tsconfig.json"), "tsconfig.json"]
        .map(absolute)
        .find(existsSync);

      const include = [
        ...config.entry,
        ...sourcesOf(`${modulesRoot}/**/*`),
        ...(["acceptance", "unit", "integration"] as const).flatMap((kind) =>
          sourcesOf(roots.testPattern(kind, "**/*")),
        ),
      ].map(absolute);

      const exclude = [
        ...config.ignore,
        ...product.elsewhere,
        `**/${HarnessAdapter.paths.dependencies}/**`,
        "**/*.feature.test.ts",
      ].filter((pattern) => !pattern.startsWith("!")).map(absolute);

      const file = runFiles.beside(folder, `${eachCheck.id}.tsconfig.json`);
      const built = original && compilesIncrementally(original) ? runFiles.kept(`types.${encodeURIComponent(product.root ?? ".")}.tsbuildinfo`) : undefined;

      writeFileSync(file, JSON.stringify({
        extends: original ? [defaults, original] : [defaults],
        ...(built ? { compilerOptions: { tsBuildInfoFile: built.path } } : {}),
        files: [],
        include,
        exclude,
      }, null, 2));

      try {
        const result = capture(
          new ProcessAdapter().nodeExecutable,
          [tsc, "-p", file, "--noEmit", "--pretty", "false", ...eachCheck.args],
          { cwd: folder },
        );

        const named = relative(folder, original ?? join(folder, "tsconfig.json"));
        const lines = `${result.stdout}${result.stderr}`.replaceAll(basename(file), named).split("\n").map((line) => line.trimEnd()).filter(Boolean);

        for (const line of lines) {
          say(`  ${line}`);
          const found = TSC_ERROR.exec(line);

          if (found)
            record?.({ file: relative(PROJECT_ROOT, resolve(folder, found[1]!)), standard: eachCheck.id, tool: "tsc" });
          else if (TSC_ERROR_WITHOUT_FILE.test(line))
            record?.({ file: "", standard: eachCheck.id, tool: "tsc" });
        }

        if (result.status !== 0 && !lines.some((line) => TSC_ERROR.test(line) || TSC_ERROR_WITHOUT_FILE.test(line)))
          record?.({ file: "", standard: eachCheck.id, tool: "tsc" });

        if (result.status === 0) say("  no type errors");

        return result.status !== 0;
      } finally {
        runFiles.discard(file);
        built?.keep();
      }
    };

    for (const eachCheck of onlyModule ? [] : checks) {
      say(`\n▶ ${eachCheck.id} (whole product)`);

      if (eachCheck.tool === "tsc") {
        if (typeCheck(eachCheck)) failed = true;
        continue;
      }

      const result = runTool(
        "fallow",
        [
          ...eachCheck.args,
          "--config",
          compose(`${eachCheck.id}.json`, scopeCheck(eachCheck.config(config))),
        ],
        { show: true },
      );

      if (result.status !== 0) {
        failed = true;
        record?.({ file: "", standard: eachCheck.id, tool: "fallow" });
      }
    }

    if (whole && !onlyModule) {
      say("\n▶ generated tests are fresh");

      if ((await generate(["--check"])) !== 0) {
        failed = true;
        record?.({ file: "", standard: "generated-tests-are-fresh", tool: "feat2test" });
      }
    }

    if (whole && !onlyModule && config.modulePackages) {
      say("\n▶ module packages are fresh");

      const { status, output } = new ProcessAdapter().self(PROJECT_ROOT, ["line", "prepare", "--check"]);

      if (status !== 0) {
        failed = true;
        say(output);
        record?.({ file: "", standard: "module-packages-are-fresh", tool: "factory" });
      }
    }

    return failed ? 1 : 0;
  };

  return { check };
};

export class LintAdapter extends NodeToolAdapter implements LintAdapterInterface {
  inspectLine(_line: string, scope: readonly string[]) {
    return this.collect(this.check, scope, "defects", InspectionRecordSchema).catch((cause: unknown) => {
      throw new QualityException("Unable to inspect the line", { cause });
    });
  }

  async brokenBy(wanted: Set<string>): Promise<Map<string, string[]>> {
    const broken = new Map<string, string[]>();

    await this.check([], ({ standard, file }) => {
      if (wanted.has(standard)) broken.set(standard, [...new Set([...broken.get(standard) ?? [], file || "the whole product"])]);
    }, (line) => console.error(line));

    return broken;
  }

  static rules = createRules;
  readonly check: QualityCheck;

  constructor(tools: InspectionTools) {
    super(tools.runTool);
    this.check = createCheck(tools, this.runTool).check;
  }
}
