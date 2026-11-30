import { FallowReportSchema, OxlintReportSchema } from "../adapter-interfaces/lint.adapter-interface.ts";
import { COVERAGE_RULE, fallowConfig, layersOf, oxlintConfig, oxlintOverrides } from "./lint.adapter.ts";

import { FindingToolsResponseSchema } from "../adapter-interfaces/architecture-samples.adapter-interface.ts";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { jsonOf, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { Architecture } from "../adapter-interfaces/lint.adapter-interface.ts";

import type {
  ArchitectureSamplesAdapterInterface, Case, ExampleFile, ExampleFilePorts, ExamplesPorts,
  ExpectationsPorts, Files, Findings, Recorded, Tool,
} from "../adapter-interfaces/architecture-samples.adapter-interface.ts";

const runtime = new ProcessAdapter();

const fileSystem = new FileSystemAdapter();

type ExpectationFormat = Pick<ArchitectureSamplesAdapterInterface, "NO_FINDINGS" | "findingLines" | "parseFindingLines">;
type ExampleDocuments = Pick<ArchitectureSamplesAdapterInterface, "parseExampleText" | "parseExampleFile" | "recordFindings">;
type SampleProof = Pick<ArchitectureSamplesAdapterInterface, "expectations">;
type SampleInspection = Pick<ArchitectureSamplesAdapterInterface, "fileOf" | "examples">;

const createExpectFile =
  (): ExpectationFormat => {
    const NO_FINDINGS = "(no findings)";

    const FINDING = /^- (\S+) \(([a-z]+(?:, [a-z]+)*)\)$/;

    const findingLines = (findings: Findings): string[] =>
      findings.size
        ? [...findings]
            .map(([path, tools]) => `- ${path} (${[...tools].join(", ")})`)
            .sort()
        : [NO_FINDINGS];

    const parseFindingLines = (
      lines: string[],
      name: string,
      first: number,
    ): Findings => {
      const findings: Findings = new Map();
      let empty = false;

      for (const [i, line] of lines.entries()) {
        const fail = (why: string): never => {
          throw new QualityException(`${name}:${first + i}: ${why}: ${JSON.stringify(line)}`, { cause: line });
        };

        const finding = FINDING.exec(line);

        if (line === NO_FINDINGS) {
          if (findings.size || empty) fail("misplaced (no findings)");
          empty = true;
        } else if (finding) {
          if (empty) fail("finding after (no findings)");
          const tools = FindingToolsResponseSchema.safeParse(finding[2].split(", "));
          if (!tools.success) return fail("unknown tool");
          if (findings.has(finding[1])) fail("path repeated");
          findings.set(finding[1], new Set(tools.data));
        } else fail("not a finding or (no findings)");
      }

      if (!empty && !findings.size)
        throw new QualityException(`${name}:${first - 1}: the expect block records nothing; write ${NO_FINDINGS}`, { cause: lines });

      return findings;
    };

    return { NO_FINDINGS, findingLines, parseFindingLines };
  };

const createExampleFile = ({
  readFileSync,
  findingLines,
  parseFindingLines,
}: ExampleFilePorts): ExampleDocuments => {
  const PLACES = new Set(["reference", "scaffolds"]);

  type Span = {
    rule: string;
    name: string;
    block?: { open: number; close: number };
    end: number;
  };

  const FENCE = /^(`{3,})\S*\s+(\S+)\s*$/;

  const EXPECT = /^(`{3,})expect\s*$/;

  const scan = (lines: string[], name: string) => {
    const file: ExampleFile = {
      reference: new Map(),
      scaffolds: new Map(),
      rules: new Map(),
      rubric: new Map(),
    };

    const spans: Span[] = [];
    let section = "";
    let target: Files | undefined;
    let current: { case: Case; span: Span } | undefined;

    let open:
      | { ticks: string; path?: string; start: number; lines: string[] }
      | undefined;

    for (const [i, line] of lines.entries()) {
      const fail = (why: string): never => {
        throw new QualityException(`${name}:${i + 1}: ${why}`, { cause: line });
      };

      if (open) {
        if (line.startsWith(open.ticks) && /^`+\s*$/.test(line)) {
          if (open.path) target!.set(open.path, open.lines.join("\n") + "\n");
          else {
            if (file.rubric.has(section)) {
              const verdict = open.lines[0]?.trim();

              if (open.lines.length !== 1 || (verdict !== "yes" && verdict !== "no"))
                throw new QualityException(`${name}:${open.start + 2}: a rubric expectation must declare yes or no`, { cause: open.lines });

              current!.case.expectedVerdict = verdict;
            } else current!.case.expected = parseFindingLines(
              open.lines,
              name,
              open.start + 2,
            );

            current!.span.block = { open: open.start, close: i };
          }

          if (current) current.span.end = i;
          open = undefined;
        } else open.lines.push(line);

        continue;
      }

      const semantic = /^## (S\d{2}) · ([a-z0-9-]+)\s*$/.exec(line);
      const heading = semantic ? ["", "##", semantic[1]] : /^(#{2,3}) (\S+)\s*$/.exec(line);
      const expect = EXPECT.exec(line);

      if (heading?.[1] === "##") {
        section = heading[2];

        target =
          section === "reference"
            ? file.reference
            : section === "scaffolds"
              ? file.scaffolds
              : undefined;

        current = undefined;

        if (semantic) {
          if (file.rubric.has(section)) fail(`repeated rubric row ${section}`);
          file.rubric.set(section, new Map());
        } else if (!PLACES.has(section)) file.rules.set(section, new Map());
      } else if (heading?.[1] === "###") {
        const sample: Case = { files: new Map(), expected: undefined };
        const rule = file.rubric.get(section) ?? file.rules.get(section);
        target = sample.files;

        current = rule && {
          case: sample,
          span: { rule: section, name: heading[2], end: i },
        };

        if (current) {
          if (rule!.has(heading[2])) fail(`repeated case ${section}/${heading[2]}`);
          rule!.set(heading[2], sample);
          spans.push(current.span);
        }
      } else if (expect) {
        if (!current)
          fail(
            `an expect block belongs to a case; ${section ? `## ${section}` : "this place"} has none`,
          );

        if (current!.span.block)
          fail(`case ${current!.span.name} already has an expect block`);

        current!.span.block = { open: i, close: -1 };
        open = { ticks: expect![1], start: i, lines: [] };
      } else if (line.startsWith("```")) {
        const fence = FENCE.exec(line);

        if (!fence || !target)
          fail(
            "a block needs `<lang> <path>` inside a case, the reference or the scaffolds",
          );

        if (current?.span.block)
          fail(
            `the expect block must be the last block of case ${current.span.name}`,
          );

        open = { ticks: fence![1], path: fence![2], start: i, lines: [] };
      } else if (current && line.trim()) current.span.end = i;
    }

    if (open)
      throw new QualityException(`${name}:${open.start + 1}: block ${open.path ?? "expect"} is not closed`, { cause: lines[open.start] });

    for (const { rule, name: sample, block, end } of spans) {
      if (!block && file.rubric.has(rule))
        throw new QualityException(`${name}:${end + 1}: rubric case ${rule}/${sample} must declare yes or no in an expect block`, { cause: sample });
    }

    return { file, spans };
  };

  const parseExampleText = (text: string, name: string): ExampleFile =>
    scan(text.split("\n"), name).file;

  const parseExampleFile = (path: string): ExampleFile =>
    parseExampleText(readFileSync(path, "utf8"), path);

  const recordFindings = (
    text: string,
    name: string,
    recorded: Recorded,
  ): string => {
    const lines = text.split("\n");
    const { file, spans } = scan(lines, name);

    for (const span of spans.reverse()) {
      if (file.rubric.has(span.rule)) continue;
      const findings = recorded.get(span.rule)?.get(span.name);
      if (!findings) continue;
      const body = findingLines(findings);

      if (span.block)
        lines.splice(
          span.block.open + 1,
          span.block.close - span.block.open - 1,
          ...body,
        );
      else lines.splice(span.end + 1, 0, "", "```expect", ...body, "```");
    }

    return lines.join("\n");
  };

  return { parseExampleText, parseExampleFile, recordFindings };
};

const createExpectations = ({
  parseExampleFile,
  findingLines,
}: ExpectationsPorts): SampleProof => {
  const expectations = (path: string) => {
    let file: ExampleFile | undefined;
    const load = () => (file ??= parseExampleFile(path));

    return {
      check: (name: string, rule: string, reported: Findings): void => {
        const recorded = load().rules.get(rule)?.get(name)?.expected;

        if (!recorded)
          throw new QualityException(`${path} has no expectation for ${name} under ${rule}: run factory expect`, { cause: { path, name, rule } });

        if (
          JSON.stringify(findingLines(reported)) !==
          JSON.stringify(findingLines(recorded))
        )
          throw new QualityException(`${name} under ${rule} differs from ${path}`, { cause: { reported: findingLines(reported), recorded: findingLines(recorded) } });

        if (!recorded.size && !name.startsWith("todo."))
          throw new QualityException(`${name} breaks ${rule} in no file; a counterexample must break its rule (or be prefixed todo.)`, { cause: { name, rule } });
      },
    };
  };

  return { expectations };
};

const createExamples = ({
  clearGraphCache,
  withUpstream,
  archunitRules,
  idsInMessages,
  parseExampleFile,
}: ExamplesPorts): SampleInspection => {
  const { globSync, mkdirSync, mkdtempSync, writeFileSync } = fileSystem;
  const { workingDirectory, changeDirectory, runTool } = runtime;

  type Hits = Map<string, Set<string>>;

  const hit = (hits: Hits, id: string | undefined, file: string) =>
    id && (hits.get(id) ?? hits.set(id, new Set()).get(id)!).add(file);

  type Findings = Map<string, Set<Tool>>;

  const fileOf = (violation: any): string => {
    const file =
      violation.fileInfo?.path ??
      violation.dependency?.sourceLabel ??
      violation.cycle?.[0]?.sourceLabel ??
      violation.projectedNode?.label;

    if (typeof file !== "string")
      throw new QualityException(`archunit violation without a file: ${JSON.stringify(violation)}`, { cause: violation });

    return file;
  };

  const TOOLS = ["fallow", "oxlint", "archunit"] as const;

  type Tool = (typeof TOOLS)[number];

  const TEMPLATE = {
    "package.json": {
      name: "architecture-example",
      private: true,
      type: "module",
    },
    "tsconfig.json": {
      compilerOptions: {
        target: "es2023",
        module: "esnext",
        moduleResolution: "bundler",
        strict: false,
        jsx: "preserve",
        noEmit: true,
        skipLibCheck: true,
      },
      include: ["src", "test"],
    },
  };

  const examples = (
    architecture: Architecture,
    dir: string,
    layer: string,
    modules: Record<string, Files> = {},
  ) => {
    const root = mkdtempSync(join(tmpdir(), "architecture-examples-"));
    const name = `${layer}.examples.md`;

    const parse = (dir: string) =>
      new Map(
        globSync("*.examples.md", { cwd: dir }).map((file) => [
          file,
          parseExampleFile(join(dir, file)),
        ]),
      );

    const parsed = parse(dir);
    const known = architecture.workstreams.some((workstream) => workstream.id === basename(dir));

    const dirs = known
      ? withUpstream(architecture.workstreams, basename(dir)).map(
          (workstream) => architecture.folders?.[workstream.id] ?? join(dirname(dir), workstream.id),
        )
      : [dir];

    const reference: Files = new Map();
    const from = new Map<string, string>();

    for (const eachDir of dirs)
      for (const [file, { reference: own }] of eachDir === dir ? parsed : parse(eachDir))
        for (const [path, content] of own) {
          const where = join(basename(eachDir), file);

          if (reference.has(path) && reference.get(path) !== content)
            throw new QualityException(`${where}: reference file ${path} differs from its copy in ${from.get(path)}`, { cause: { path, first: from.get(path), second: where } });

          if (!reference.has(path)) from.set(path, where);
          reference.set(path, content);
        }

    const filesOf = (example: string, rule?: string): Files => {
      if (example === "reference") return reference;
      if (modules[example]) return modules[example];

      const files =
        rule && parsed.get(name)?.rules.get(rule)?.get(example)?.files;

      if (!files)
        throw new QualityException(`${name} has no case \`${example}\` under \`## ${rule}\``, { cause: { example, rule } });

      return files;
    };

    const fallows = layersOf(architecture).flatMap((layer) => (layer.fallow ? [layer.fallow] : []));

    const byZone = (kind: "boundaries" | "forbiddenCalls") =>
      new Map(
        fallows.flatMap((file) => file[kind].map((report) => [report.from, report.id] as const)),
      );

    const boundaryIds = byZone("boundaries");
    const callIds = byZone("forbiddenCalls");

    const owners = {
      fallow: new Set([
        ...boundaryIds.values(),
        ...callIds.values(),
        COVERAGE_RULE,
      ]),
      oxlint: new Set(idsInMessages(JSON.stringify(oxlintOverrides(architecture)))),
      archunit: new Set(
        archunitRules(architecture).flatMap((layerRules) => layerRules.rules.map((report) => report.id)),
      ),
    };

    const config = fallowConfig(architecture);

    const json = (cwd: string, cmd: string, args: string[]) =>
      jsonOf(runTool(cmd, args, { cwd }).stdout);

    const tools: Record<Tool, (cwd: string) => Hits | Promise<Hits>> = {
      fallow: (cwd: string): Hits => {
        const hits: Hits = new Map();

        const report = FallowReportSchema.parse(json(cwd, "fallow", [
          "architecture",
          "--format",
          "json",
          "--quiet",
        ]));

        for (const violation of report.boundary_violations)
          hit(hits, boundaryIds.get(violation.from_zone), violation.from_path);

        for (const violation of report.boundary_call_violations)
          hit(hits, callIds.get(violation.zone), violation.path);

        for (const violation of report.boundary_coverage_violations)
          hit(hits, COVERAGE_RULE, violation.path);

        return hits;
      },
      oxlint: (cwd: string): Hits => {
        const hits: Hits = new Map();

        const report = OxlintReportSchema.parse(json(cwd, "oxlint", [
          "-c",
          ".oxlintrc.json",
          "-f",
          "json",
          "src",
          "test",
        ]));

        for (const dir of report.diagnostics)
          hit(
            hits,
            idsInMessages(`${dir.message} ${dir.help ?? ""}`)[0],
            dir.filename,
          );

        return hits;
      },
      archunit: async (cwd: string): Promise<Hits> => {
        const hits: Hits = new Map();
        const back = workingDirectory();
        changeDirectory(cwd);
        clearGraphCache(); // archunit caches the graph by tsconfig path, and every example has "tsconfig.json".

        try {
          for (const { rules } of archunitRules(architecture))
            for (const rule of rules)
              for (const violation of await rule.check()) hit(hits, rule.id, fileOf(violation));
        } finally {
          changeDirectory(back);
        }

        return hits;
      },
    };

    const prepared = new Map<string, { cwd: string; ran: Map<Tool, Hits> }>();

    const prepare = (example: string, rule?: string) => {
      const key =
        example === "reference" || modules[example]
          ? example
          : `${rule}/${example}`;

      if (!prepared.has(key)) {
        const cwd = join(root, key.replaceAll("/", "__"));

        for (const [path, content] of filesOf(example, rule)) {
          mkdirSync(dirname(join(cwd, path)), { recursive: true });
          writeFileSync(join(cwd, path), content);
        }

        const { ignorePatterns: _ignored, ...boundaries } = config;

        const files = {
          ...TEMPLATE,
          ".fallowrc.json": boundaries,
          ".oxlintrc.json": oxlintConfig(oxlintOverrides(architecture)),
        };

        for (const [name, body] of Object.entries(files))
          writeFileSync(join(cwd, name), JSON.stringify(body, null, 2));

        prepared.set(key, { cwd, ran: new Map() });
      }

      return prepared.get(key)!;
    };

    const run = async (
      tool: Tool,
      example: string,
      rule?: string,
    ): Promise<Hits> => {
      const prepared = prepare(example, rule);
      if (!prepared.ran.has(tool)) prepared.ran.set(tool, await tools[tool](prepared.cwd));

      return prepared.ran.get(tool)!;
    };

    return {
      violations: async (example: string, rule: string): Promise<Findings> => {
        const found: Findings = new Map();

        for (const tool of TOOLS)
          if (owners[tool].has(rule))
            for (const file of (await run(tool, example, rule)).get(rule) ?? [])
              (found.get(file) ?? found.set(file, new Set()).get(file)!).add(tool);

        return new Map([...found].sort(([first], [second]) => first.localeCompare(second)));
      },
      all: async (
        example: string,
        rules: Set<string>,
      ): Promise<Record<string, string[]>> => {
        const out: Record<string, string[]> = {};

        for (const tool of TOOLS)
          for (const [id, files] of await run(tool, example))
            if (rules.has(id))
              out[id] = [...new Set([...(out[id] ?? []), ...files])].sort();

        return out;
      },
    };
  };

  return { fileOf, examples };
};

type SampleTools = Omit<ExamplesPorts, "parseExampleFile">;

export class ArchitectureSamplesAdapter implements ArchitectureSamplesAdapterInterface {
  readonly NO_FINDINGS: ExpectationFormat["NO_FINDINGS"];
  readonly findingLines: ExpectationFormat["findingLines"];
  readonly parseFindingLines: ExpectationFormat["parseFindingLines"];
  readonly parseExampleText: ExampleDocuments["parseExampleText"];
  readonly parseExampleFile: ExampleDocuments["parseExampleFile"];
  readonly recordFindings: ExampleDocuments["recordFindings"];
  readonly expectations: SampleProof["expectations"];
  readonly fileOf: SampleInspection["fileOf"];
  readonly examples: SampleInspection["examples"];

  constructor(tools: SampleTools) {
    const format = createExpectFile();
    const files = createExampleFile({ readFileSync: fileSystem.readFileSync, ...format });
    const proofs = createExpectations({ parseExampleFile: files.parseExampleFile, findingLines: format.findingLines });
    const inspection = createExamples({ ...tools, parseExampleFile: files.parseExampleFile });

    this.NO_FINDINGS = format.NO_FINDINGS;
    this.findingLines = format.findingLines;
    this.parseFindingLines = format.parseFindingLines;
    this.parseExampleText = files.parseExampleText;
    this.parseExampleFile = files.parseExampleFile;
    this.recordFindings = files.recordFindings;
    this.expectations = proofs.expectations;
    this.fileOf = inspection.fileOf;
    this.examples = inspection.examples;
  }
}
