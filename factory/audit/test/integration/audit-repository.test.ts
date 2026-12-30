import { DEFAULTS } from "../../../shared/domain/schemas/review.schema.ts";
import { OutageReason } from "../../../shared/domain/exceptions/decision-model.exceptions.ts";
import { AuditUseCase } from "../../application/use-cases/audit.use-case.ts";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AuditQuestionParams } from "../../domain/schemas/audit-material.schema.ts";
import { AuditLedgerEntity } from "../../domain/entities/audit-ledger.entity.ts";
import { AuditException } from "../../domain/exceptions/audit.exceptions.ts";
import type { AuditAdapterInterface } from "../../infrastructure/adapter-interfaces/audit.adapter-interface.ts";
import { AuditAdapter } from "../../infrastructure/adapters/audit.adapter.ts";
import { DecisionModelAdapter, inspect } from "../../../shared/infrastructure/adapters/decision-model.adapter.ts";
import { AuditRepositoryImplementation } from "../../infrastructure/repository-implementations/audit.repository-implementation.ts";

const questionNamed = (name: string): AuditQuestionParams => ({
  name,
  instructions: `Is ${name} present?`,
  excerpt: "",
});

/** An answer as System One gives it, in the shape seen on 2026-12-30, with one question of another type and one out of range. */
const RECORDED = {
  model: "jev-1.16",
  answers: {
    S09_f0: { type: "noul", noul: 0.93 },
    S09_f1: { type: "noul", noul: 0.07 },
    S09_f2: { type: "text", text: "yes" },
    S09_f3: { type: "noul", noul: 1.4 },
  },
  usage: { input_tokens: 374, output_tokens: 40, cost: 0 },
};

it("reads the core folders and roles declared by a product", () => {
  const adapter = new AuditAdapter(async () => new Map(), () => null, (root) => {
    expect(root).toBe("/product");

    return {
      modules: "src/*",
      workstreams: [{
        id: "build", dependsOn: [], checks: [],
        layers: [{
          name: "model",
          roles: { entity: { folder: "records", suffix: "record.ts", classSuffix: "Record" } },
          fallow: {
            boundaries: [], forbiddenCalls: [],
            zones: [{ name: "model", patterns: ["src/*/model/records/**", "src/*/commands/**"] }],
          },
        }],
      }],
    };
  });

  expect(repositoryWith(adapter).coreLayout("/product")).toEqual({
    domainFolder: "model",
    coreFolders: ["model", "commands"],
    roles: { entity: { folder: "records", suffix: "record.ts", classSuffix: "Record" } },
  });
});

describe("decision client", () => {
  it("parses the probabilities of a recorded response and reports the rest as issues", () => {
    const { answers, issues, unreadable } = inspect(
      ["S09_f0", "S09_f1", "S09_f2", "S09_f3", "S09_f4"].map(questionNamed),
      RECORDED,
    );

    expect([...answers]).toEqual([
      ["S09_f0", 0.93],
      ["S09_f1", 0.07],
    ]);

    expect(issues).toEqual([
      "S09_f2: no probability in [0,1]",
      "S09_f3: no probability in [0,1]",
      "S09_f4: missing answer",
    ]);

    expect(unreadable).toBe(false);
  });

  it("reports a missing answer as no answer, never as zero", () => {
    const { answers } = inspect([questionNamed("a")], { answers: {} });
    expect(answers.has("a")).toBe(false);
    expect(answers.get("a")).toBeUndefined();
  });

  it("flags a state the model could not read: every answer at ~0.5", () => {
    const { unreadable } = inspect([questionNamed("first"), questionNamed("second")], {
      answers: { first: { type: "noul", noul: 0.49 }, second: { type: "noul", noul: 0.52 } },
    });

    expect(unreadable).toBe(true);
  });

  it("posts the questions by name with the key in the header and retries once on 5xx", async () => {
    const requests: Array<{ url: string; init: RequestInit }> = [];
    let count = 0;

    const fetchFake: typeof fetch = async (url, init) => {
      requests.push({
        url: url instanceof Request ? url.url : url.toString(),
        init: init!,
      });

      count++;

      return count === 1
        ? new Response("boom", { status: 503 })
        : new Response(JSON.stringify(RECORDED), { status: 200 });
    };

    const issues: string[] = [];

    const client = new DecisionModelAdapter({
      key: "sk-test",
      model: "jev-1.16",
      endpoint: DEFAULTS.endpoint,
      fetch: fetchFake,
      onIssue: (i) => issues.push(i),
    });

    const answers = await client.ask("the state", [questionNamed("S09_f0"), questionNamed("S09_f2")]);
    expect(answers.get("S09_f0")).toBe(0.93);
    expect(issues).toEqual(["S09_f2: no probability in [0,1]"]);
    expect(client.requests).toBe(2);
    expect(requests[0].url).toBe(DEFAULTS.endpoint);

    expect(
      (requests[0].init.headers as Record<string, string>).Authorization,
    ).toBe("Bearer sk-test");

    expect(JSON.parse(requests[1].init.body as string)).toEqual({
      model: "jev-1.16",
      state: "the state",
      questions: {
        S09_f0: { type: "noul", instructions: "Is S09_f0 present?" },
        S09_f2: { type: "noul", instructions: "Is S09_f2 present?" },
      },
    });
  }, 10_000);

  it.each([
    [401, OutageReason.KeyRefused, 1],
    [403, OutageReason.KeyRefused, 1],
    [429, OutageReason.AllowanceUsedUp, 2],
    [500, OutageReason.NoAnswer, 2],
  ])("names the outage of a status %s: %s, after %s request(s)", async (status, reason, requests) => {
    const client = new DecisionModelAdapter({ key: "sk-secret", model: "jev-1.16", endpoint: DEFAULTS.endpoint, fetch: async () => new Response("no", { status }) });

    await expect(client.ask("s", [questionNamed("a")])).rejects.toMatchObject({ reason, cause: status });
    expect(client.requests).toBe(requests);
  }, 10_000);

  it("fails without retrying on another 4xx and never leaks the key", async () => {
    const fetchFake: typeof fetch = async () =>
      new Response("bad request", { status: 400 });

    const client = new DecisionModelAdapter({
      key: "sk-secret",
      model: "jev-1.16",
      endpoint: DEFAULTS.endpoint,
      fetch: fetchFake,
    });

    await expect(client.ask("s", [questionNamed("a")])).rejects.toThrow(
      "HTTP 400: bad request",
    );

    await expect(client.ask("s", [questionNamed("a")])).rejects.not.toThrow("sk-secret");
    expect(client.requests).toBe(2);
  });
});

const CLASS = `import { validateSchema } from "../../../shared/domain/schemas/validate.schema";

export class Order {
  constructor(private readonly props: { id: string; total: number }) {
    validateSchema(this, OrderSchema, props);
  }

  total(): number {
    const base = this.props.total;
    return base;
  }

  isEmpty(): boolean {
    return this.props.total === 0;
  }
}
`;

const repositoryWith = (resources: AuditAdapterInterface) => new AuditRepositoryImplementation(resources);
const fileAdapter = () => new AuditAdapter(async () => new Map(), () => "abc123");

describe("audit material", () => {
  it("preserves independent findings and locates an unanswered predicate without advancing the pass", async () => {
    const root = mkdtempSync(join(tmpdir(), "partial-audit-"));

    try {
      const dir = join(root, "factory/catalog/domain");
      mkdirSync(dir, { recursive: true });
      for (const name of ["a", "b"]) writeFileSync(join(dir, name + ".ts"), "export const label = 1;");
      writeFileSync(join(root, "package.json"), "{}");
      const rubric = join(root, "rubric.md");
      writeFileSync(rubric, "### Reviewer rubric\n| S19 | Core policy | Is the policy broken? | domain |\n");

      const adapter = new AuditAdapter(async (_state, questions) =>
        new Map(questions.filter(question => question.name !== "S19_f0").map(question => [question.name, 1])), () => null);

      const report = await new AuditUseCase(repositoryWith(adapter)).execute({
        root, modules: "factory/*", config: DEFAULTS, rubrics: [rubric], key: "fixture",
      });

      expect(report).toMatchObject({ code: 4, incomplete: ["the model failed: missing answer for S19_f0 at factory/catalog/domain/a.ts"],
        findings: [expect.objectContaining({ file: "factory/catalog/domain/b.ts" })] });

      expect(adapter.readPass(root).files).toEqual({});
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("selects TS and TSX from the configured product root and excludes its test files", () => {
    const root = mkdtempSync(join(tmpdir(), "audit-roots-"));

    try {
      for (const tree of ["factory", "src"]) {
        const dir = join(root, tree, "catalog", "framework");
        mkdirSync(dir, { recursive: true });

        for (const file of ["query.ts", "view.tsx", "view.test.tsx", "query.spec.ts"])
          writeFileSync(join(dir, file), "export {};");
      }

      const files = fileAdapter().listCoreFiles(root, "factory/*", ["framework"]);
      expect(files.map(file => file.path)).toEqual(["factory/catalog/framework/query.ts", "factory/catalog/framework/view.tsx"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("splits a class and method through its configured parser", () => {
    const repository = repositoryWith(fileAdapter());
    const [unit] = repository.outlineSource({ path: "order.entity.ts", content: CLASS });
    expect([unit.label, unit.firstLine, unit.lastLine]).toEqual(["class Order", 3, 16]);

    expect(unit.parts.map(({label, firstLine, lastLine: last}) => [label, firstLine, last])).toEqual([
      ["header of class Order", 3, 3],
      ["constructor Order", 4, 6],
      ["method Order.total", 8, 11],
      ["method Order.isEmpty", 13, 15],
    ]);

    expect(unit.parts[2].parts.map(({label, firstLine, lastLine: last}) => [label, firstLine, last])).toEqual([
      ["const base", 9, 9],
      ["statement", 10, 10],
    ]);
  });

  it("keeps the disk record format and reads both kinds of project dependencies", () => {
    const root = mkdtempSync(join(tmpdir(), "factory-audit-"));

    try {
      const repository = repositoryWith(fileAdapter());
      expect(repository.listPackageNames(root)).toEqual([]);
      const first = { path: "src/a/domain/entities/a.entity.ts", content: "export class A {}" };
      const second = { path: "src/b/domain/entities/b.entity.ts", content: "export class B {}" };
      const empty = repository.readPass(root);
      const records = new AuditLedgerEntity({ root, pass: empty });
      const hashContent = (value: string) => repository.hashContent(value);

      expect(empty).toEqual({ files: {} });
      const pass = records.recordPass([second, first], repository.findCommit(root), "rubric", hashContent);
      repository.savePass(root, pass);
      const raw = readFileSync(join(root, ".factory-review.json"), "utf8");

      expect(repository.readPass(root)).toEqual({
        rubric: "rubric",
        files: {
          [first.path]: { hash: repository.hashContent(first.content), commit: "abc123" },
          [second.path]: { hash: repository.hashContent(second.content), commit: "abc123" },
        },
      });

      expect(raw.indexOf(first.path)).toBeLessThan(raw.indexOf(second.path));
      expect(raw).toMatch(/\n$/);

      writeFileSync(join(root, "package.json"), JSON.stringify({
        dependencies: { "pg": "1" },
        devDependencies: { zod: "2" },
      }));

      expect(repository.listPackageNames(root)).toEqual(["pg", "zod"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("keeps the resource failure as the cause of the domain exception", async () => {
    const cause = new Error("model unavailable");

    const resources: AuditAdapterInterface = {
      coreLayout: () => ({ domainFolder: "", coreFolders: [], roles: {} }),
      listRubrics: () => [],
      listPackageNames: () => [],
      listCoreFiles: () => [],
      readPass: () => ({ files: {} }),
      savePass: () => {},
      findCommit: () => null,
      hashContent: (value) => value,
      askQuestions: async () => { throw cause; },
      outlineSource: () => [],
    };

    const repository = repositoryWith(resources);
    await expect(repository.askQuestions("file", [questionNamed("q")])).rejects.toBeInstanceOf(AuditException);
    await expect(repository.askQuestions("file", [questionNamed("q")])).rejects.toMatchObject({ cause });
  });
});

it.each([
  [".factory-review.json", { files: { "orders.ts": { hash: 42, commit: null } } }],
  ["package.json", { dependencies: { zod: false } }],
])("surfaces malformed %s as an audit exception", (file, data) => {
  const root = mkdtempSync(join(tmpdir(), "audit-malformed-"));
  const repository = repositoryWith(fileAdapter());

  try {
    writeFileSync(join(root, file), JSON.stringify(data));
    const read = () => file === "package.json" ? repository.listPackageNames(root) : repository.readPass(root);
    expect(read).toThrow(AuditException);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("keeps the outage of a malformed decision response as the cause of the audit exception", async () => {
  const client = new DecisionModelAdapter({
    key: "fixture",
    model: "jev-1.16",
    endpoint: DEFAULTS.endpoint,
    fetch: async () => Response.json({ answers: [] }),
  });

  const repository = repositoryWith(new AuditAdapter(client.ask.bind(client), () => null));

  await expect(repository.askQuestions("state", [questionNamed("order")])).rejects.toMatchObject({
    name: AuditException.name, cause: { reason: OutageReason.NoAnswer },
  });
});
