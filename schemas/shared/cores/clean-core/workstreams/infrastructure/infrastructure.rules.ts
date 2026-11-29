import { sourceStem } from "../../source-path.ts";

const DOMAIN_OBJECT = /\bnew \w+(?:Entity|Aggregate|ValueObject)\(/;
const DOMAIN_OBJECT_IMPORT = /^import\s+(?!type\b)[^;]*?from\s+["'][^"']*\/domain\/(?:entities|aggregates|value-objects)\//m;
import { globSync, readFileSync } from "node:fs";
import {
  type ClassDeclParams,
  classesOf,
  codeOnly,
  constructorParams,
  importsOf,
  namesTheRoleRule,
  not,
  throwsDomainExceptionsRule,
  vocabularyRules,
} from "factory/sdk";
import { coreRules, restrictedGlobals, restrictedImports } from "factory/sdk";
import type { Layer } from "factory/sdk";
import type { Options } from "factory/sdk";
import { schemaPackageVeto } from "factory/sdk";

/** Classes of the module's `infrastructure/repository-implementations` of `path`, by name (the first declaration wins). */
const repositoryClasses = (path: string): Map<string, ClassDeclParams> => {
  const moduleDir = path.replace(/\/infrastructure\/repository-implementations\/.*$/, "");
  const classes = new Map<string, ClassDeclParams>();
  for (const file of globSync(
    `${moduleDir}/infrastructure/repository-implementations/**/*.ts`,
  ).sort())
    for (const c of classesOf(readFileSync(file, "utf8")))
      if (!classes.has(c.name)) classes.set(c.name, c);
  return classes;
};

/** A class reaches a repository interface: it implements `XRepositoryInterface`, or extends a class of the set that does. */
const reachesInterface = (
  c: ClassDeclParams,
  classes: Map<string, ClassDeclParams>,
  seen = new Set<string>(),
): boolean => {
  if (c.implements.some((n) => /^\w+RepositoryInterface$/.test(n))) return true;
  const base = c.extends === undefined ? undefined : classes.get(c.extends);
  if (!base || seen.has(c.name)) return false;
  seen.add(c.name);
  return reachesInterface(base, classes, seen);
};

/** What the module's `infrastructure/adapter-interfaces` of `path` export: each type, interface or const, by name. */
const adapterInterfaceExports = (path: string): Map<string, string> => {
  const moduleDir = path.replace(/\/infrastructure\/adapter-interfaces\/.*$/, "");
  const exported = new Map<string, string>();
  for (const file of globSync(`${moduleDir}/infrastructure/adapter-interfaces/**/*.ts`).sort()) {
    const code = codeOnly(readFileSync(file, "utf8"));
    for (const [, name] of code.matchAll(/\bexport\s+(?:declare\s+)?(?:type|interface|const)\s+(\w+)/g))
      if (!exported.has(name!)) exported.set(name!, code);
  }
  return exported;
};

/** The names an adapter interface's methods return that it exports and that do not end in Response, or whose schema does not end in ResponseSchema. */
const unnamedResponses = (path: string, content: string): string[] => {
  const exported = adapterInterfaceExports(path);
  const returned = new Set<string>();
  for (const [, body] of codeOnly(content).matchAll(/\binterface\s+\w+[^{]*\{([\s\S]*?)\n\}/g))
    for (const [, type] of body!.matchAll(/\)\s*:\s*([^;{}\n]+);/g))
      for (const [name] of type!.matchAll(/\b[A-Z]\w*/g)) if (exported.has(name)) returned.add(name);
  return [...returned].flatMap((name) => {
    if (!name.endsWith("Response")) return [name];
    const schema = new RegExp(`\\btype\\s+${name}\\s*=\\s*z\\.(?:infer|input|output)\\s*<\\s*typeof\\s+(\\w+)`).exec(exported.get(name)!)?.[1];
    return schema && !schema.endsWith("ResponseSchema") ? [schema] : [];
  });
};

/** The subfolder of infrastructure the adapters layer owns; this layer's rules stop there. */
const ADAPTERS = "infrastructure/adapters";

/** A record schema's parse: `XSchema.parse(…)`, `XSchema.array().parse(…)`, `safeParse`. */
const PARSE_CALL = /\b\w+Schema(?:\.array\(\))?\.(?:safeParse|parse)(?:Async)?\s*\(/;

/** Infrastructure: adapter interface | repository implementation, plus the emergent folders the configuration declares. Implements the application interfaces against the real world through the adapter interfaces; the adapters behind them are a layer of their own. Spec: `openspec/specs/architecture/infrastructure`. */
export const infrastructure = (o: Options): Layer => {
  /** Folder → file suffix (infrastructure-vocabulary); `adapters` is admitted, and the adapters layer names its files. */
  const vocabulary: Record<string, string> = {
    adapters: "",
    "adapter-interfaces": "adapter-interface.ts",
    "repository-implementations": "repository-implementation.ts",
    ...o.emergent,
  };
  const notAdapters = Object.keys(vocabulary).filter((f) => f !== "adapters");
  return {
    name: "infrastructure",
    fallow: {
      zones: [
        {
          name: "infrastructure",
          patterns: notAdapters.map((f) => `${o.modules}/infrastructure/${f}/**`),
        },
      ],
      boundaries: [
        {
          id: "infrastructure-imports-only-core",
          from: "infrastructure",
          allow: ["application", "domain"],
        },
      ],
      // The environment lives in adapters, a zone of its own; oxlint does only-adapters-touch-environment here.
      forbiddenCalls: [],
    },
    oxlint: (platform) => [
      {
        files: [`${o.modules}/infrastructure/adapter-interfaces/**`],
        rules: restrictedImports(
          "no-framework-import",
          o.frameworks.infrastructure.packages,
          o.frameworks.infrastructure.patterns,
          "infrastructure imports no framework",
        ),
      },
      // schema-package-only-at-boundaries: only adapter interfaces (and adapters, another layer) declare shapes in infrastructure.
      {
        files: notAdapters
          .filter((f) => f !== "adapter-interfaces")
          .map((f) => `${o.modules}/infrastructure/${f}/**`),
        rules: coreRules(
          o.frameworks.infrastructure,
          { ...platform, all: [] },
          "infrastructure imports no framework",
          [schemaPackageVeto(o)],
        ),
      },
      // only-adapters-touch-environment: the environment (network, storage, browser) lives only in adapters; repositories and adapter interfaces compose adapters.
      {
        files: [
          `${o.modules}/infrastructure/repository-implementations/**`,
          `${o.modules}/infrastructure/adapter-interfaces/**`,
        ],
        rules: restrictedGlobals(
          "only-adapters-touch-environment",
          platform.all,
          "in infrastructure/adapters",
        ),
      },
    ],
    archunit: (ctx) => [
      ...vocabularyRules("infrastructure-vocabulary", "infrastructure", o.modules, vocabulary)(ctx),
      {
        id: "repository-implements-interface",
        title:
          "repository implementation: every class reaches XRepositoryInterface (implements it, or extends a class of repository-implementations that does); a concrete class is XRepositoryImplementation",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/repository-implementations/**`)
            .should()
            .adhereTo((f) => {
              const classes = repositoryClasses(f.path);
              return classesOf(f.content).every(
                (c) =>
                  reachesInterface(c, classes) &&
                  (c.abstract || /^\w+RepositoryImplementation$/.test(c.name)),
              );
            }, "[repository-implements-interface] `class XRepositoryImplementation implements XRepositoryInterface`, or `extends` a class of repository-implementations that does; the technology goes in the adapter, not in the name")
            .check(ctx.opts),
      },
      {
        id: "repository-depends-on-adapter-interface",
        title:
          "repository implementation constructor parameters are typed by <Name>AdapterInterface and the file imports nothing from adapters",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/repository-implementations/**`)
            .should()
            .adhereTo(
              (f) =>
                importsOf(f).every((i) => !/\/adapters\/[\w-]+\.adapter$/.test(sourceStem(i.resolved))) &&
                constructorParams(f.content).every((params) =>
                  params.every((p) => /^\w+AdapterInterface$/.test(p.type ?? "")),
                ),
              "[repository-depends-on-adapter-interface] type every constructor parameter as <Name>AdapterInterface and import no adapter: the composition root injects them",
            )
            .check(ctx.opts),
      },
      {
        id: "repository-never-news-adapter",
        title: "repository implementations construct no adapter",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/repository-implementations/**`)
            .should()
            .adhereTo(
              not(/\bnew \w+Adapter\(/),
              "[repository-never-news-adapter] no `new XAdapter(` in a repository: the adapter is injected through its adapter interface",
            )
            .check(ctx.opts),
      },
      {
        id: "adapter-response-ends-in-response",
        title: "what an adapter interface's methods return, when it declares it, ends in Response (its schema in ResponseSchema)",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/adapter-interfaces/**`)
            .should()
            .adhereTo(
              (f) => unnamedResponses(f.path, f.content).length === 0,
              "[adapter-response-ends-in-response] name the type an adapter interface declares for what its methods return `XResponse`, and its schema `XResponseSchema` (`InvoiceRecordResponse`, `InvoiceRecordResponseSchema`), as a schema-inferred type of the domain ends in Params",
            )
            .check(ctx.opts),
      },
      {
        id: "repository-returns-records",
        title: "repository implementations return records and build no entity, aggregate or value object",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/repository-implementations/**`)
            .should()
            .adhereTo(
              (f) => !DOMAIN_OBJECT.test(codeOnly(f.content)) && !DOMAIN_OBJECT_IMPORT.test(f.content),
              "[repository-returns-records] return the record the adapter interface validated (`InvoiceParams`) and let the use case hydrate it through the domain (`InvoiceEntity.from(record)`); a repository builds no entity, aggregate or value object",
            )
            .check(ctx.opts),
      },
      {
        id: "repository-parses-nothing",
        title: "an adapter parses its own output before returning records",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/repository-implementations/**`)
            .should()
            .adhereTo(
              (f) => !PARSE_CALL.test(codeOnly(f.content)),
              "[repository-parses-nothing] parse the record in the adapter, with the schema of its adapter interface (`return InvoiceRecordResponseSchema.parse(raw)`)",
            )
            .check(ctx.opts),
      },
      namesTheRoleRule("infrastructure", o.modules, ADAPTERS)(ctx),
      throwsDomainExceptionsRule("infrastructure", o.modules, ADAPTERS)(ctx),
    ],
  };
};
