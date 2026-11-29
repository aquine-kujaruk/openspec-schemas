import { FallowReportSchema, InspectionRecordSchema } from "../adapter-interfaces/lint.adapter-interface.ts";

import type {
  Architecture, Check, InspectionFinding, InspectionTools, Layer, LintRules, OxlintOverride,
  PlatformParams, QualityCheck, Rule, VetoedParams,
} from "../adapter-interfaces/lint.adapter-interface.ts";

import type { LintAdapterInterface, RulesPorts } from "../adapter-interfaces/lint.adapter-interface.ts";
import type * as RuleCatalogue from "../adapter-interfaces/lint.adapter-interface.ts";

export const layersOf = (a: Architecture): Layer[] =>
  a.workstreams.flatMap((w) => w.layers);

export const COVERAGE_RULE = "every-file-in-a-zone";

export const oxlintOverrides = (a: Architecture): OxlintOverride[] =>
  layersOf(a).flatMap((l) => l.oxlint?.(a.platform) ?? []);

export const oxlintConfig = (overrides: OxlintOverride[], root?: string) => ({
  categories: { correctness: "off" },
  overrides: root
    ? overrides.map((o) => ({
        ...o,
        files: o.files?.map((f) => `${root}/${f}`),
      }))
    : overrides,
});

export const fallowConfig = (a: Architecture) => {
  const fallows = layersOf(a).flatMap((l) => (l.fallow ? [l.fallow] : []));
  const zones = fallows.flatMap((f) => f.zones);
  const names = zones.map((z) => z.name);

  const callees = (what: "all" | "persistence") =>
    (what === "all" ? a.platform.all : a.platform.persistence).map(
      (g) => `${g}.*`,
    );

  return {
    ignorePatterns: a.ignore,
    boundaries: {
      zones,
      rules: fallows.flatMap((f) =>
        f.boundaries.map((b) => ({
          from: b.from,
          allow: b.allow === "*" ? names.filter((n) => n !== b.from) : b.allow,
        })),
      ),
      calls: {
        forbidden: fallows.flatMap((f) =>
          f.forbiddenCalls.map((c) => ({
            from: c.from,
            callee: callees(c.what),
          })),
        ),
      },
      coverage: { requireAllFiles: true, allowUnmatched: a.allowUnmatched },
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
      paths: vetoes.flatMap((v) =>
        v.names.map((name) => ({ name, message: `[${v.id}] ${v.message}` })),
      ),
      patterns: vetoes.flatMap((v) =>
        v.patterns.length
          ? [{ group: v.patterns, message: `[${v.id}] ${v.message}` }]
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

export const schemaPackageVeto = (o: {
  schemaPackage: string;
}): ImportVeto => ({
  id: "schema-package-only-at-boundaries",
  names: [o.schemaPackage],
  patterns: [`${o.schemaPackage}/*`],
  message: `${o.schemaPackage} is imported only in domain/schemas, infrastructure/adapter-interfaces and infrastructure/adapters`,
});

const createRules = ({
  workingDirectory,
  existsSync,
  writeFileSync,
  join,
  projectFiles,
  withUpstream,
  cacheDir,
  product,
  readFileSync,
  digest,
}: RulesPorts): Pick<typeof RuleCatalogue, "archunitRules" | "idsInMessages" | "ownRuleIds" | "ruleIds" | "deterministicIds" | "ledger"> => {
  const projectTsconfig = (): string => {
    const own = join(product.root, "tsconfig.json");
    if (product.root !== "." && existsSync(own)) return own;
    if (existsSync("tsconfig.json")) return "tsconfig.json";
    const root = workingDirectory();
    const path = join(cacheDir(root), "tsconfig.json");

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
        exclude: [`${root}/**/node_modules/**`],
      }),
    );

    return path;
  };

  const archunitRules = (
    a: Architecture,
    tsconfig?: string,
  ): Array<{ layer: string; rules: Rule[] }> =>
    layersOf(a).map((l) => ({
      layer: l.name,
      rules:
        l.archunit?.({
          files: () => projectFiles(tsconfig ?? projectTsconfig()),
          opts: { allowEmptyTests: true },
        }) ?? [],
    }));

  const ID_IN_MESSAGE = /\[([a-z0-9]+(?:-[a-z0-9]+)*)\]/g;

  const idsInMessages = (text: string): string[] =>
    [...text.matchAll(ID_IN_MESSAGE)].map((m) => m[1]);

  const idsOf = (a: Architecture, ids: Set<string>): Set<string> => {
    const only = {
      ...a,
      workstreams: a.workstreams.filter((w) => ids.has(w.id)),
    };

    const fallow = layersOf(only).flatMap((l) =>
      [
        ...(l.fallow?.boundaries ?? []),
        ...(l.fallow?.forbiddenCalls ?? []),
      ].flatMap((r) => (r.id ? [r.id] : [])),
    );

    const oxlint = idsInMessages(JSON.stringify(oxlintOverrides(only)));

    const archunit = archunitRules(only).flatMap((l) =>
      l.rules.map((r) => r.id),
    );

    const checks = only.workstreams.flatMap((w) => w.checks.map((c) => c.id));

    return new Set([
      ...fallow,
      ...oxlint,
      ...archunit,
      ...checks,
      ...(fallow.length ? [COVERAGE_RULE] : []),
    ]);
  };

  const ownRuleIds = (a: Architecture, workstream: string): Set<string> =>
    idsOf(a, new Set([workstream]));

  const ruleIds = (a: Architecture, workstream: string): Set<string> =>
    idsOf(a, new Set(withUpstream(a.workstreams, workstream).map((w) => w.id)));

  const deterministicIds = (a: Architecture): Set<string> =>
    new Set([
      ...idsOf(a, new Set(a.workstreams.map((w) => w.id))),
      ...(a.checks ?? []).map((c) => c.id),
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
    a: Architecture,
    exampleFiles: string[],
    rubricFiles: string[],
  ): Record<string, string> => {
    const examples = exampleFiles.flatMap((file) => sections(readFileSync(file, "utf8")));

    const casesOf = (id: string) =>
      examples.filter(({ heading }) => heading === id || heading.startsWith(`${id} ·`)).map(({ body }) => body);

    const titles = new Map(
      archunitRules(a).flatMap((l) => l.rules.map((r) => [r.id, r.title] as const)),
    );

    const overrides = oxlintOverrides(a);

    const fallow = new Map(
      layersOf(a).flatMap((l) =>
        [...(l.fallow?.boundaries ?? []), ...(l.fallow?.forbiddenCalls ?? [])]
          .flatMap((r) => (r.id ? [[r.id, JSON.stringify(r)] as const] : [])),
      ),
    );

    const checks = new Map(
      [...a.workstreams.flatMap((w) => w.checks), ...(a.checks ?? [])].map((c) => [c.id, c.args.join(" ")] as const),
    );

    const rules = [...deterministicIds(a)].map((id) => [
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

  return { archunitRules, idsInMessages, ownRuleIds, ruleIds, deterministicIds, ledger };
};

const createCheck = ({
  globSync,
  writeFileSync,
  join,
  resolve,
  sep,
  COVERAGE_RULE,
  fallowConfig,
  oxlintConfig,
  fileOf,
  generate,
  withUpstream,
  cacheDir,
  jsonOf,
  PROJECT_ROOT,
  runTool,
  architecture,
  config,
  product,
  archunitRules,
}: InspectionTools): {check: QualityCheck} => {
  type Selection = { layers: Layer[]; checks: Check[]; whole: boolean };

  const option = (args: string[], name: string): string | undefined => {
    const at = args.indexOf(name);

    return at === -1 ? undefined : args[at + 1];
  };

  const scopeCheck = (body: ReturnType<Check["config"]>): ReturnType<Check["config"]> => {
    const excluded = [...product.elsewhere, ...config.ignore];
    if (!excluded.length) return body;
    const { ignorePatterns = [] } = body as { ignorePatterns?: string[] };

    return { ...body, ignorePatterns: [...ignorePatterns, ...excluded] };
  };

  const check = async (
    args: string[],
    record?: (finding: InspectionFinding) => void,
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
          .flatMap((w) => w.layers)
          .find((l) => l.name === layer);

        if (found) return { layers: [found], checks: [], whole: false };
        const known = all.flatMap((w) => w.layers.map((l) => l.name));
        console.error(`Unknown layer: ${layer}. Layers: ${known.join(", ")}`);

        return undefined;
      }

      if (args.includes("--workstream")) {
        if (all.some((w) => w.id === workstream)) {
          const ws = withUpstream(all, workstream!);

          return {
            layers: ws.flatMap((w) => w.layers),
            checks: ws.flatMap((w) => w.checks),
            whole: false,
          };
        }

        console.error(
          `Unknown workstream: ${workstream}. Workstreams: ${all.map((w) => w.id).join(", ")}`,
        );

        return undefined;
      }

      if (args.includes("--whole"))
        return { layers: [], checks: architecture.checks ?? [], whole: false };

      return {
        layers: all.flatMap((w) => w.layers),
        checks: [
          ...all.flatMap((w) => w.checks),
          ...(architecture.checks ?? []),
        ],
        whole: true,
      };
    };

    const selected = select();
    if (!selected) return 2;
    const { layers, checks, whole } = selected;

    const cache = cacheDir(PROJECT_ROOT);

    const moduleRoots = onlyModule
      ? [config.modules.replace(/\/\*$/, ""), config.acceptance, config.unit, config.integration]
          .map((root) => resolve(PROJECT_ROOT, root, onlyModule) + sep)
      : [];

    const inModule = (file: string): boolean =>
      !onlyModule || moduleRoots.some((root) => resolve(PROJECT_ROOT, file).startsWith(root));

    const compose = (name: string, body: unknown): string => {
      const path = join(cache, name);
      writeFileSync(path, JSON.stringify(body, null, 2));

      return path;
    };

    let failed = false;

    const zones = new Set(
      layers.flatMap((l) => l.fallow?.zones.map((z) => z.name) ?? []),
    );

    if (zones.size) {
      console.log(
        `\n▶ fallow (imports, calls, coverage) in zones ${[...zones].join(", ")}`,
      );

      const { stdout } = runTool("fallow", [
        "architecture",
        "--format",
        "json",
        "--quiet",
        "--config",
        compose("fallow.json", fallowConfig(architecture)),
      ]);

      const r = FallowReportSchema.parse(jsonOf(stdout));

      const found = [
        ...r.boundary_violations
          .filter((v) => zones.has(v.from_zone) && inModule(v.from_path))
          .map((v) => `${v.from_path}: ${v.from_zone} → ${v.to_zone}`),
        ...r.boundary_call_violations
          .filter((v) => zones.has(v.zone) && inModule(v.path))
          .map((v) => `${v.path}: forbidden call in ${v.zone}`),
        ...r.boundary_coverage_violations
          .filter((v) => inModule(v.path))
          .map((v) => `${v.path}: [${COVERAGE_RULE}]`),
      ];

      for (const f of found) {
        console.log(`  ${f}`);
        record?.({ file: f.split(": ")[0]!, standard: f.match(/\[([^\]]+)\]/)?.[1] ?? "architecture", tool: "fallow" });
      }

      if (found.length) failed = true;
      else console.log("  no violations");
    }

    const overrides = layers.flatMap(
      (l) => l.oxlint?.(architecture.platform) ?? [],
    );

    const lintFiles = [
      ...new Set(
        overrides
          .flatMap((o) => o.files ?? [])
          .flatMap((p) =>
            globSync(p, { exclude: (f) => f.includes("node_modules") }),
          ),
      ),
    ].filter((f) => /\.tsx?$/.test(f) && inModule(f));

    if (lintFiles.length) {
      console.log(
        `\n▶ oxlint (packages and globals) over ${lintFiles.length} files`,
      );

      const r = runTool(
        "oxlint",
        [
          "-c",
          compose("oxlint.json", oxlintConfig(overrides, PROJECT_ROOT)),
          ...lintFiles,
        ],
        { show: true },
      );

      if (r.status !== 0) {
        failed = true;
        record?.({ file: "", standard: "lint", tool: "oxlint" });
      }
    } else console.log("\n▶ oxlint: no files");

    if (layers.length) {
      console.log("\n▶ archunit (names and shape)");

      const only = {
        ...architecture,
        workstreams: [{ id: "", layers, checks: [], dependsOn: [] }],
      };

      let broken = 0;

      for (const { rules } of archunitRules(only))
        for (const rule of rules) {
          const violations = (await rule.check()).filter((violation) => {
            if (!onlyModule) return true;
            const { cycle } = violation as { cycle?: Array<{ sourceLabel: string }> };

            return cycle
              ? cycle.some(({ sourceLabel }) => inModule(sourceLabel))
              : inModule(fileOf(violation));
          });

          if (!violations.length) continue;
          broken += violations.length;
          console.log(`  ${rule.id} · ${rule.title}`);

          for (const violation of violations) {
            const file = fileOf(violation);
            const { message } = violation as { message?: string };
            console.log(`    ${file}${message ? `: ${message}` : ""}`);
            record?.({ file, standard: rule.id, tool: "archunit" });
          }
        }

      if (broken) failed = true;
      else console.log("  no violations");
    }

    for (const c of onlyModule ? [] : checks) {
      console.log(`\n▶ ${c.id} (whole product)`);

      const r = runTool(
        "fallow",
        [
          ...c.args,
          "--config",
          compose(`${c.id}.json`, scopeCheck(c.config(config))),
        ],
        { show: true },
      );

      if (r.status !== 0) {
        failed = true;
        record?.({ file: "", standard: c.id, tool: "fallow" });
      }
    }

    if (whole && !onlyModule) {
      console.log("\n▶ generated tests are fresh");

      if ((await generate(["--check"])) !== 0) {
        failed = true;
        record?.({ file: "", standard: "generated-tests-are-fresh", tool: "feat2test" });
      }
    }

    return failed ? 1 : 0;
  };

  return { check };
};

export class LintAdapter implements LintAdapterInterface {
  async inspectLine(_line: string, scope: readonly string[]) {
    const defects: InspectionFinding[] = [];
    const exitStatus = await this.check([...scope], (finding) => defects.push(finding));

    return InspectionRecordSchema.parse({ defects, exitStatus });
  }

  static rules = createRules;
  readonly check: QualityCheck;

  constructor(tools: InspectionTools) {
    this.check = createCheck(tools).check;
  }
}
