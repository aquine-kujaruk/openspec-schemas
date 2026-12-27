import { spawnSync } from "node:child_process";
import { globSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, matchesGlob, resolve } from "node:path";
import { codeOnly, glued, moduleRoots, not, OUTSIDE_THE_KINDS } from "factory/sdk";
import type { Layer } from "factory/sdk";
import type { Options } from "factory/sdk";

/** Providers and protocols no business owns as a word: a name of the core that holds one names a technology. */
const TECHNOLOGY_NAMES = new Set([
  "github", "gitlab", "bitbucket", "oauth", "saml", "jwt", "http", "https", "graphql", "grpc", "webhook",
  "sql", "sqlite", "mysql", "postgres", "mongo", "dynamo", "dynamodb", "redis", "kafka", "s3", "lambda",
  "aws", "azure", "firebase", "supabase", "stripe", "paypal", "slack", "openai", "anthropic", "llm",
]);

const namesTechnology = (name: string): boolean =>
  name.toLowerCase().split(/[^a-z0-9]+/).some((word) => TECHNOLOGY_NAMES.has(word));

const LAYER_NAMES = ["framework", "domain", "application", "infrastructure"];

/** Where the core declares no `any`: adapters and the entry are the boundary and keep their freedom. */
const NO_ANY_FOLDERS = [
  "domain",
  "application",
  "infrastructure/repository-implementations",
  "infrastructure/adapter-interfaces",
];

/** A comment that switches a rule of the linter or of the boundary tool off, or suppresses or expects a type error. */
const DIRECTIVE =
  /(?:\/\/|\/\*)[^\n]*(?:\b(?:eslint|oxlint)-disable\b|\bfallow-ignore\b|@ts-(?:ignore|nocheck|expect-error)\b)/;
const CAST_THROUGH_UNKNOWN = /\bas\s+unknown\s+as\b/;

/** Folders no product reads: what is installed, what is planned and what a build leaves. A folder whose name starts with a dot belongs to a tool. */
const UNREAD = new Set(["node_modules", "apm_modules", "openspec", "dist", "build", "coverage"]);
const CODE = /\.[cm]?[jt]sx?$/;

/** An import of a library tests are written with, whatever the file is named. */
const TEST_LIBRARY =
  /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)["'](?:vitest|node:test|e2e|jest|@jest\/globals|mocha|chai|ava|uvu|tap|bun:test|@playwright\/test|cypress|jasmine|supertest|@testing-library\/[^"']+)["']/m;

/** A test declared with the globals of a runner: the line starts with the call and its title. */
const DECLARES_TEST = /^[ \t]*(?:describe|it|test)(?:\.(?:only|skip|each|concurrent|todo))?\(\s*["'`]/m;

/** The runners a product does not use, as the packages that bring them. */
const OTHER_RUNNERS = [
  "jest", "ts-jest", "babel-jest", "@jest/globals", "mocha", "jasmine", "karma", "ava", "tap", "uvu",
  "@playwright/test", "cypress", "webdriverio", "@wdio/cli", "nightwatch", "testcafe", "qunit",
];

/** A script that runs the test runner built into a runtime. */
const BUILT_IN_RUNNER = /\bnode\b[^&|;]*\s--test\b|\bbun\s+test\b|\bdeno\s+test\b/;

/** What `read` gives, or nothing for a path that cannot be read or that another run took away meanwhile. */
const orNothing = <Value>(read: () => Value): Value | undefined => {
  try {
    return read();
  } catch {
    return undefined;
  }
};

/**
 * The files under `folder`, hidden ones included. It lists each folder because a glob for hidden names at any depth finds none on
 * some versions of Node, 24.13 among them. It looks at each file, though the listing could tell its type, because a kept check knows
 * what a run used by the files it touched: the rules of a module run again when a file of another one changes.
 */
const filesUnder = (folder: string): string[] =>
  (orNothing(() => readdirSync(folder)) ?? [])
    .filter((name) => !UNREAD.has(name))
    .flatMap((name) => {
      const path = join(folder, name);
      const entry = orNothing(() => lstatSync(path));
      if (entry?.isDirectory()) return name.startsWith(".") ? [] : filesUnder(path);

      return entry?.isFile() ? [path] : [];
    });

/** The files of the project a product reads, read from the folder and never from the import graph: a rule over them holds with no `tsconfig.json`. */
const filesRead = (o: Options): string[] => {
  const left = [...(o.ignore ?? []), ...(o.elsewhere ?? [])];

  return filesUnder(".").filter((path) => !left.some((pattern) => matchesGlob(path, pattern) || path.startsWith(`${pattern}/`)));
};

const textOf = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

/** What a `package.json` holds that brings another test runner: a dependency on one, or a script that runs a built-in one. */
const otherRunnerIn = (path: string): string | undefined => {
  try {
    const manifest = JSON.parse(readFileSync(path, "utf8")) as Record<string, Record<string, string> | undefined>;
    const packages = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"].flatMap((group) => Object.keys(manifest[group] ?? {}));
    const dependency = OTHER_RUNNERS.find((runner) => packages.includes(runner));
    const script = Object.entries(manifest.scripts ?? {}).find(([, command]) => BUILT_IN_RUNNER.test(command))?.[0];

    return dependency ? `dependency on ${dependency}` : script ? `script ${script}` : undefined;
  } catch {
    return undefined;
  }
};

/** identifiers-are-words: oxlint's `id-length`, with the three names short by convention. */
const ID_LENGTH = { min: 3, exceptions: ["i", "j", "id"] };
const OXLINT = join(dirname(createRequire(import.meta.url).resolve("oxlint/package.json")), "bin", "oxlint");

/** The files under `folder` where oxlint's `id-length` finds a name shorter than three characters, as absolute paths. */
const shortNamed = (folders: string[]): Set<string> => {
  const folder = mkdtempSync(join(tmpdir(), "identifiers-are-words-"));

  const run = (() => {
    try {
      const config = join(folder, "oxlintrc.json");
      writeFileSync(config, JSON.stringify({ categories: { correctness: "off" }, rules: { "id-length": ["error", ID_LENGTH] } }));

      return spawnSync(process.execPath, [OXLINT, "-c", config, "-f", "json", ...folders], { encoding: "utf8" });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  })();

  const report = JSON.parse(run.stdout.slice(run.stdout.indexOf("{"), run.stdout.lastIndexOf("}") + 1)) as {
    diagnostics: { code?: string; filename: string }[];
  };

  return new Set(report.diagnostics.filter(({ code }) => code?.includes("id-length")).map(({ filename }) => resolve(filename)));
};

/** Cross-module rules: isolation between modules, cycles, no tests inside the product, and what holds for the whole core. Spec: `openspec/specs/architecture/modules`. */
export const modules = (o: Options): Layer => ({
  name: "modules",
  fallow: {
    zones: [{ name: "entry", patterns: o.entry }],
    boundaries: [{ from: "entry", allow: "*" }],
    forbiddenCalls: [],
  },
  archunit: (ctx) => {
    const root = o.modules.replace(/\/\*$/, "");
    const roots = moduleRoots.of(o);
    const tests = [roots.testPattern("acceptance"), roots.testPattern("integration"), roots.testPattern("unit")];

    // The modules are read when a rule is checked, not when the rules are built: the rule ids exist
    // whatever the root holds (empty, one module, many), and each check sees the folder it runs in.
    const present = () =>
      globSync(o.modules)
        .filter((d) => statSync(d).isDirectory())
        .map((d) => basename(d));
    const features = () => present().filter((m) => m !== "shared");
    const noImport = (from: string, to: string) =>
      ctx
        .files()
        .inFolder(`${root}/${from}/**`)
        .shouldNot()
        .dependOnFiles()
        .inFolder(`${root}/${to}/**`)
        .check(ctx.opts);
    const all = async (checks: Promise<unknown[]>[]) => (await Promise.all(checks)).flat();
    let listed: string[] | undefined;
    // One reading of the folder serves the three rules that judge the project's files.
    const read = () => (listed ??= filesRead(o));
    const selected = (path: string) => !ctx.modules || ctx.modules.some((name) => path.startsWith(`${root}/${name}/`));
    const layout = (kind: "unit" | "acceptance" | "integration" | "e2e") => roots.testRoot(kind, "<module>");

    const kinds =
      `unit (${layout("unit")}/**/<x>.test.ts), acceptance (${layout("acceptance")}/<use-case>/<use-case>.feature.steps.ts, its generated .feature.test.ts and repositories/in-memory-<x>.repository.ts), `
      + `integration (${layout("integration")}/**/<x>.test.ts and adapters/in-memory-<x>.adapter.ts) and end-to-end (${layout("e2e")}/**/<x>.e2e.ts), each with its fixtures (<x>.fixture.ts)`;

    return [
      {
        id: "modules-are-isolated",
        title: `a module in ${root} imports no other module (only shared)`,
        check: () =>
          all(
            features().flatMap((from) =>
              features()
                .filter((to) => to !== from)
                .map((to) => noImport(from, to)),
            ),
          ),
      },
      {
        id: "module-name-is-not-a-layer",
        title: "a module is never named after a layer",
        check: async () => present()
          .filter((name) => LAYER_NAMES.includes(name) && (!ctx.modules || ctx.modules.includes(name)))
          .flatMap((name) => globSync(`${root}/${name}/**/*`, { withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => ({
              fileInfo: { path: join(entry.parentPath, entry.name) },
              message: "[module-name-is-not-a-layer] name the module for its bounded context; framework, domain, application and infrastructure are the layers every module holds",
            }))),
      },
      {
        id: "core-names-no-technology",
        title: "no module, and no file of its domain or application, is named after a provider or a protocol",
        check: async () => present()
          .filter((name) => !ctx.modules || ctx.modules.includes(name))
          .flatMap((name) => globSync(`${root}/${name}/**/*`, { withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => join(entry.parentPath, entry.name))
            .filter((path) => namesTechnology(name)
              || (/\/(domain|application)\//.test(path.slice(`${root}/${name}`.length)) && namesTechnology(basename(path))))
            .map((path) => ({
              fileInfo: { path },
              message: "[core-names-no-technology] name the module and the files of its domain and application for what the business does or holds (`choose-code-account`), never for a provider or a protocol (`connect-github`, `oauth-grant`): a technology is named only in infrastructure",
            }))),
      },
      {
        id: "shared-imports-no-module",
        title: `${root}/shared imports no module`,
        check: () =>
          all(present().includes("shared") ? features().map((to) => noImport("shared", to)) : []),
      },
      {
        id: "no-import-cycles",
        title: `no cycles in ${root}`,
        check: () => ctx.files().inFolder(`${root}/**`).should().haveNoCycles().check(ctx.opts),
      },
      {
        id: "no-tests-in-src",
        title: "tests live in the configured roots by module and kind",
        check: () =>
          ctx
            .files()
            .inFolder(`${root}/**`)
            .should()
            .adhereTo(
              (file) => !/\.(test|spec)\.tsx?$/.test(file.path) || (o.modulePackages && tests.some((pattern) => matchesGlob(file.path, pattern))),
              `[no-tests-in-src] the layers of a module hold no test: a test lives in the test root of its kind. ${OUTSIDE_THE_KINDS}`,
            )
            .check(ctx.opts),
      },
      {
        id: "tests-live-in-their-module",
        title: "with module packages, nothing lives in the folder the product's test roots shared",
        check: async () => (o.testsOutsideModules ?? []).flatMap((folder) =>
          globSync(`${folder}/**/*`, { withFileTypes: true, exclude: (entry) => entry.name === "node_modules" })
            .filter((entry) => entry.isFile())
            .map((entry) => ({
              fileInfo: { path: join(entry.parentPath, entry.name) },
              message: `[tests-live-in-their-module] with module packages ${folder} holds nothing: a test of a declared kind, and the fixtures that support it, belong in ${root}/<module>/test/<kind>/, or in ${root}/shared/test/<kind>/ when they belong to no feature module, and a file of no kind does not go there. ${OUTSIDE_THE_KINDS}`,
            }))),
      },
      {
        id: "tests-are-of-a-declared-kind",
        title: "with module packages, a test and what supports it has the place and the form of a declared kind",
        check: async () => (o.modulePackages ? read() : [])
          .filter((path) => CODE.test(path) && selected(path) && !roots.kindOf(path))
          .filter((path) => !moduleRoots.configuresOwnRunner(path) && !moduleRoots.configuresOtherRunner(path))
          .filter((path) => {
            if (moduleRoots.namesTest(path)) return true;
            const text = textOf(path);

            return TEST_LIBRARY.test(text) || DECLARES_TEST.test(text);
          })
          .map((path) => ({
            fileInfo: { path },
            message: `[tests-are-of-a-declared-kind] this file is a test, or supports one, and has the place and the form of no kind this product has: ${kinds}. ${OUTSIDE_THE_KINDS}`,
          })),
      },
      {
        id: "fixture-declares-no-test",
        title: "a fixture, an in-memory repository of the acceptance tests or an in-memory adapter of the integration tests declares no test",
        check: async () => read()
          .filter((path) => selected(path) && roots.kindOf(path) && /(?:\.fixture|\.repository|\.adapter)\.ts$/.test(path))
          .filter((path) => DECLARES_TEST.test(textOf(path)))
          .map((path) => ({
            fileInfo: { path },
            message: `[fixture-declares-no-test] a fixture supports the tests of its kind and declares none with describe, it or test: a test named as a fixture is a test in the form of no kind. ${OUTSIDE_THE_KINDS}`,
          })),
      },
      {
        id: "one-test-runner",
        title: "a product runs its tests with the runner of its schema and the end-to-end tool, and with no other",
        check: async () => (ctx.modules ? [] : read()).flatMap((path) => {
          const brings = moduleRoots.configuresOtherRunner(path)
            ? "configuration"
            : basename(path) === "package.json" ? otherRunnerIn(path) : undefined;

          return brings ? [{
            fileInfo: { path },
            message: `[one-test-runner] this ${brings} brings a test runner the product does not use: its tests run with the runner its schema names and its end-to-end tests with the end-to-end tool, and a test another runner would run is a test outside the kinds. ${OUTSIDE_THE_KINDS}`,
          }] : [];
        }),
      },
      {
        id: "code-breathes",
        title: `statements in ${root} leave a blank line around blocks and before returns or throws`,
        check: () =>
          ctx
            .files()
            .inFolder(`${root}/**`)
            .should()
            .adhereTo(
              (file) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file.name) || glued(file.content, file.path).length === 0,
              "[code-breathes] leave a blank line between statements when either takes multiple lines or the latter is a return or throw, and between class members other than consecutive fields",
            )
            .check(ctx.opts),
      },
      {
        id: "identifiers-are-words",
        title: `every identifier in ${root} is a whole word: three characters or more, except i, j and id`,
        check: () => {
          let found: Set<string> | undefined;
          const folders = ctx.modules ? present().filter((name) => ctx.modules?.includes(name)).map((name) => join(root, name)) : [root];

          return ctx
            .files()
            .inFolder(`${root}/**`)
            .should()
            .adhereTo(
              (file) => !(found ??= shortNamed(folders)).has(resolve(file.path)),
              "[identifiers-are-words] name every identifier with a whole word of three characters or more; only i, j and id are shorter",
            )
            .check(ctx.opts);
        },
      },
      {
        id: "no-any-in-core",
        title: `no \`any\` in ${NO_ANY_FOLDERS.join(", ")}`,
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/{${NO_ANY_FOLDERS.join(",")}}/**`)
            .should()
            .adhereTo(
              (f) => !/\bany\b/.test(codeOnly(f.content)),
              "[no-any-in-core] raw data enters typed as an unknown record in an adapter and leaves the adapter interface validated; the core declares no any",
            )
            .check(ctx.opts),
      },
      {
        id: "no-harness-escapes",
        title: "product code switches off no lint rule and no type error, and casts through no unknown",
        check: () =>
          all(
            [`${root}/**`, ...tests].map((folder) =>
              ctx
                .files()
                .inFolder(folder)
                .should()
                .adhereTo(
                  (f) => !DIRECTIVE.test(f.content) && !CAST_THROUGH_UNKNOWN.test(codeOnly(f.content)),
                  "[no-harness-escapes] fix what the linter or the type checker reports: no directive that disables a lint rule, no comment that suppresses or expects a type error, no cast through unknown",
                )
                .check(ctx.opts),
            ),
          ),
      },
      {
        id: "no-raw-error-in-core",
        title: "domain and application throw no raw Error",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/{domain,application}/**`)
            .should()
            .adhereTo(
              not(/\bthrow new Error\(/),
              "[no-raw-error-in-core] throw a domain exception that extends DomainException and carries its cause, never `new Error(`",
            )
            .check(ctx.opts),
      },
    ];
  },
});
