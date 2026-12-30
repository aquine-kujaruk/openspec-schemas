import { globSync, readFileSync } from "node:fs";
import { codeOnly, not, pascal, vocabularyRules } from "factory/sdk";
import { restrictedGlobals, restrictedImports } from "factory/sdk";
import type { Layer } from "factory/sdk";
import type { Options } from "factory/sdk";

/** Folder → file suffix (framework-vocabulary). ui holds only JSX: pages and components. */
const VOCABULARY = {
  ui: "tsx",
  controllers: "controller.ts",
  queries: "query.ts",
  mutations: "mutation.ts",
  "view-models": "view-model.ts",
  reducers: "reducer.ts",
  stores: "store.ts",
  bridges: "bridge.tsx",
};
const CORE = ["application", "infrastructure", "adapters", "domain"];
const REACT_PACKAGES = [
  "react",
  "react-dom",
  "react-router-dom",
  "@tanstack/react-query",
  "zustand",
];
const REACT_PATTERNS = ["react/*", "react-dom/*", "zustand/react*", "@tanstack/*"];

/** An import of a package: not a relative path, nor an alias of the project's own (`@/`, `~/`, `#`). */
const PACKAGE_IMPORT = /^\s*(?:import\s*|(?:import|export)\b[^;"'=]*\bfrom\s*)["'](?![./~#]|@\/)/m;

/** What answers differently each time it is asked. */
const CLOCK_OR_CHANCE = /\b(?:Date|crypto|performance)\b|\bMath\.random\b/;

/** A member of an object or of a type that is a function: `name: (…) => …`, `name: value => …` or `name(…) {`. */
const FUNCTION_MEMBER =
  /[{,;]\s*(?:async\s+)?(\w+)\??\s*(?::\s*(?:async\s*)?(?:\([^()]*\)[^=;,{}]*|\w+\s*)=>|\([^()]*\)\s*(?::[^{;]*)?\{)/g;
const STATEMENTS = new Set(["if", "for", "while", "switch", "catch", "function"]);

/** The state is written in one place at most: `set(…)` of the creator, or `setState(…)`. */
const WRITES_STATE = /(?<![.\w])set\(|\.setState\(/g;

const isMutation = (path: string) => /\/framework\/mutations\//.test(path);
const isReducer = (path: string) => /\/framework\/reducers\/[^/]+\.reducer\.ts$/.test(path);

/** Whether the store of a reducer changes only with `transition` and offers only `dispatch`. */
const onlyDispatches = (content: string, name: string): boolean => {
  const code = codeOnly(content);
  const offered = [...code.matchAll(FUNCTION_MEMBER)]
    .map((member) => member[1]!)
    .filter((member) => !STATEMENTS.has(member));

  return (
    /\btransition\(/.test(code) &&
    (code.match(WRITES_STATE) ?? []).length <= 1 &&
    offered.every((member) => member === "dispatch") &&
    new RegExp(`^export (?:const|function) run${pascal(name)}With\\b`, "m").test(code)
  );
};

/** React framework without its JSX: controllers, queries, mutations, view-models, reducers and stores. Spec: `openspec/specs/architecture/framework`. */
export const framework = (o: Options): Layer => {
  const at = (f: string) => `${o.modules}/framework/${f}/**`;
  return {
    name: "framework",
    fallow: {
      zones: Object.keys(VOCABULARY)
        .filter((f) => f !== "ui" && f !== "bridges")
        .map((f) => ({ name: `framework-${f}`, patterns: [at(f)] })),
      boundaries: [
        { id: "view-model-imports-only-domain", from: "framework-view-models", allow: ["domain"] },
        {
          id: "store-imports-domain-and-view-models",
          from: "framework-stores",
          allow: ["domain", "framework-view-models", "framework-reducers"],
        },
        {
          id: "store-imports-domain-and-view-models",
          from: "framework-reducers",
          allow: ["domain", "framework-view-models"],
        },
        { from: "framework-queries", allow: CORE },
        { from: "framework-mutations", allow: [...CORE, "framework-queries", "framework-reducers"] },
        {
          id: "controller-reaches-core-through-queries",
          from: "framework-controllers",
          allow: [
            "domain",
            "framework-queries",
            "framework-reducers",
            "framework-stores",
            "framework-view-models",
          ],
        },
      ],
      forbiddenCalls: ["controllers", "queries", "mutations", "view-models", "reducers", "stores"].map((f) => ({
        id: "no-environment",
        from: `framework-${f}`,
        what: "all" as const,
      })),
    },
    oxlint: (platform) => [
      // no-framework-import/view-model-imports-only-domain: ViewModels know neither React nor the environment.
      {
        files: [at("view-models")],
        rules: {
          ...restrictedImports(
            "no-framework-import",
            REACT_PACKAGES,
            REACT_PATTERNS,
            "ViewModels do not import React",
          ),
          ...restrictedGlobals("no-environment", platform.all),
        },
      },
      {
        files: [at("controllers"), at("queries"), at("mutations"), at("reducers"), at("stores")],
        rules: restrictedGlobals("no-environment", platform.all),
      },
      // store-imports-domain-and-view-models: the store does not read from React Query (two caches never mix).
      {
        files: [at("stores")],
        rules: restrictedImports(
          "store-imports-domain-and-view-models",
          ["@tanstack/react-query"],
          ["@tanstack/*"],
          "the store does not import React Query",
        ),
      },
      {
        files: [at("controllers")],
        rules: restrictedImports(
          "controller-reaches-core-through-queries",
          ["@tanstack/react-query"],
          ["@tanstack/react-query/*"],
          "a controller does not talk to React Query: it reads through queries/ and dispatches to a store (invalidation goes in the mutation)",
        ),
      },
    ],
    archunit: (ctx) => [
      ...vocabularyRules("framework-vocabulary", "framework", o.modules, VOCABULARY)(ctx),
      {
        id: "query-bridges-use-case",
        title:
          "queries and mutations compose `new XUseCase(new XRepositoryImplementation(xAdapter))` with the adapter instance infrastructure exports (no new XAdapter, no container)",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/{queries,mutations}/**`)
            .should()
            .adhereTo((f) => {
              if (/\bnew \w+Adapter\(/.test(f.content)) return false;
              // The file is the composition root: every argument of the use case is a repository implementation over an injected adapter.
              const composed =
                /\bnew \w+UseCase\((\s*new \w+RepositoryImplementation\([^()]*\)\s*,?)*\s*\)/.test(
                  f.content,
                );
              const callsHook = /\buse[A-Z]\w*\s*[<(]/.test(codeOnly(f.content));
              const readsQuery = /\buse(Query|InfiniteQuery|SuspenseQuery)\s*[<(]/.test(f.content);

              return composed && (isMutation(f.path) ? !callsHook : readsQuery);
            }, "[query-bridges-use-case] `new XUseCase(new XRepositoryImplementation(xAdapter))` with the adapter-interface-typed instance an adapter file exports; a query calls useQuery, and a mutation calls no hook: it runs the effect a reducer asked for")
            .check(ctx.opts),
      },
      {
        id: "one-hook-per-file",
        title:
          "one query or mutation per file, named after what it exports (useListOrdersQuery → list-orders.query.ts, payOrderMutation → pay-order.mutation.ts)",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/{queries,mutations}/**`)
            .should()
            .adhereTo((f) => {
              const mutates = isMutation(f.path);
              const exported = [
                ...f.content.matchAll(/^export (?:const|(?:async )?function) (\w+)/gm),
              ].map((m) => m[1]!);
              const named = exported.filter((name) =>
                /^use[A-Z]/.test(name) || (mutates && /Mutation$/.test(name)));
              if (named.length !== 1) return false;
              if (mutates && /^use[A-Z]/.test(named[0]!)) return false;
              const kebab = named[0]!
                .replace(/^use/, "")
                .replace(mutates ? /Mutation$/ : /Query$/, "")
                .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
                .toLowerCase();
              return f.name === `${kebab}.${mutates ? "mutation" : "query"}`;
            }, "[one-hook-per-file] a query file exports exactly one hook use<Name>Query, a mutation file exactly one function <name>Mutation that is no hook, and the file is named <name>.query.ts | <name>.mutation.ts")
            .check(ctx.opts),
      },
      {
        id: "use-case-bridged-once",
        title:
          "seam application → framework: every use case is instantiated by exactly one query or mutation",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/application/use-cases/**`)
            .should()
            .adhereTo((f) => {
              const name = /export class (\w+UseCase)\b/.exec(f.content)?.[1];
              if (!name) return true;
              const moduleDir = f.path.replace(/\/application\/use-cases\/.*$/, "");
              const bridges = globSync(`${moduleDir}/framework/{queries,mutations}/*.ts`).filter(
                (b) => new RegExp(`new ${name}\\(`).test(readFileSync(b, "utf8")),
              );
              return bridges.length === 1;
            }, "[use-case-bridged-once] the bridge is missing (or duplicated): exactly one file in framework/queries|mutations does `new XUseCase(`")
            .check(ctx.opts),
      },
      {
        id: "controller-exports-no-types",
        title: "controllers declare no separate types: the return type is inferred",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/controllers/**`)
            .should()
            .adhereTo(
              not(/export (type|interface) \w+/),
              "[controller-exports-no-types] no `export type/interface` in a controller; the JSX uses ReturnType<typeof useX>",
            )
            .check(ctx.opts),
      },
      {
        id: "no-hooks",
        title: "hooks live only in the framework: domain, application and infrastructure define no use*",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/{domain,application,infrastructure}/**`)
            .should()
            .adhereTo(
              not(/\b(export )?(const|function) use[A-Z]\w*/),
              "[no-hooks] domain, application and infrastructure define no hooks; a hook belongs to the framework",
            )
            .check(ctx.opts),
      },
      {
        id: "reducer-is-pure",
        title: "a reducer is one pure transition: no package, no state of its own, no clock and no chance",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/reducers/**`)
            .should()
            .adhereTo((f) => {
              const code = codeOnly(f.content);

              return (
                /^export (?:const|function) transition\b/m.test(code) &&
                !PACKAGE_IMPORT.test(f.content) &&
                !/^(?:export )?(?:let|var)\b/m.test(code) &&
                !CLOCK_OR_CHANCE.test(code)
              );
            }, "[reducer-is-pure] export `transition(state, event)`, import no package, keep no `let` or `var` outside a function and name neither Date, Math.random, crypto nor performance: what happened comes in the event")
            .check(ctx.opts),
      },
      {
        id: "store-only-dispatches",
        title: "every reducer has one store of its name, which changes only with `transition` and offers only `dispatch`",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/{reducers,stores}/**`)
            .should()
            .adhereTo((f) => {
              const folder = f.path.replace(/\/framework\/(?:reducers|stores)\/.*$/, "/framework");
              const name = f.name.replace(/\.(?:reducer|store)$/, "");

              if (isReducer(f.path)) return globSync(`${folder}/stores/**/${name}.store.ts`).length === 1;
              const holdsReducer = globSync(`${folder}/reducers/**/${name}.reducer.ts`).length > 0;

              return !holdsReducer || onlyDispatches(f.content, name);
            }, "[store-only-dispatches] reducers/<name>.reducer.ts has its stores/<name>.store.ts, which sets only what `transition` returns, in one place, offers no function but `dispatch` and exports run<Name>With")
            .check(ctx.opts),
      },
      {
        id: "mutation-runs-an-effect",
        title: "every mutation runs an effect a reducer of its module asked for",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/mutations/**`)
            .should()
            .adhereTo(
              (f) =>
                /\bimport\s+(?:type\s*\{|\{[^}]*\btype\s)[^}]*\}\s*from\s*["']\.\.\/reducers\//.test(f.content),
              "[mutation-runs-an-effect] import the type of the effect from ../reducers/<name>.reducer: the reducer decides what is on its way and what failed",
            )
            .check(ctx.opts),
      },
      {
        id: "mutation-state-lives-in-reducers",
        title: "nothing reads the state of a mutation from React Query",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/**`)
            .should()
            .adhereTo((f) => {
              const code = codeOnly(f.content);
              if (/\buse(?:Mutation|MutationState|IsMutating)\s*[<(]/.test(code)) return false;

              return isMutation(f.path) || !/\bgetMutationCache\b|\.isMutating\(/.test(code);
            }, "[mutation-state-lives-in-reducers] no useMutation, useMutationState or useIsMutating, and the mutation cache only in framework/mutations: what is pending and what failed is read from the store of a reducer")
            .check(ctx.opts),
      },
      {
        id: "query-keys-from-factory",
        title: "React Query keys come from a factory the query exports, never from a literal",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/framework/**`)
            .should()
            .adhereTo(
              not(
                /(queryKey|setQueryData|invalidateQueries|removeQueries|getQueryData)\s*[:(]\s*(\{\s*queryKey:\s*)?\[/,
              ),
              "[query-keys-from-factory] use the xQueryKey(...) factory the query exports, not an array literal",
            )
            .check(ctx.opts),
      },
    ],
  };
};
