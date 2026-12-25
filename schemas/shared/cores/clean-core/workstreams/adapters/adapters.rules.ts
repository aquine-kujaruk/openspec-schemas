import { existsSync, readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import {
  classesOf,
  codeOnly,
  constructorParams,
  namesTheRoleRule,
  pascal,
  throwsDomainExceptionsRule,
} from "factory/sdk";
import { moduleRoots, restrictedImports } from "factory/sdk";
import type { Layer } from "factory/sdk";
import type { Options } from "factory/sdk";

const EXTERNAL_IMPORT = /^import\s+(?!type\b)[^;]*?from\s+["'](?!\.)[^"']+["']/m;
const PLATFORM_GLOBAL = /\b(?:fetch|process|globalThis|window|document|localStorage|sessionStorage|indexedDB|navigator|location|console|setTimeout|setInterval|crypto|WebSocket|XMLHttpRequest)\b/;
const FUNCTION_TYPE = /^\(|=>|\["\w+"\]$/;

const forwardsAFunction = (content: string): boolean =>
  !EXTERNAL_IMPORT.test(content) &&
  !PLATFORM_GLOBAL.test(codeOnly(content)) &&
  constructorParams(content).flat().some((p) => FUNCTION_TYPE.test(p.type ?? ""));

/** The folder this layer owns, inside each module's infrastructure. */
const FOLDER = "infrastructure/adapters";

const adapterRules = {
  castsNothing: { id: "adapter-casts-nothing" },
  readsTopDown: { id: "adapter-file-reads-top-down" },
} as const;

const castsNothing = (path: string, content: string): boolean => {
  const source = ts.createSourceFile(path, content, ts.ScriptTarget.Latest);
  const findCast = (node: ts.Node): ts.Node | undefined => {
    if ((ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) &&
      !ts.isConstTypeReference(node.type)) return node;

    return ts.forEachChild(node, findCast);
  };
  return findCast(source) === undefined;
};

const declaredAdapterInterface = (name: string, source: string): string | undefined => {
  const expected = `${pascal(name)}AdapterInterface`.toLowerCase();

  return [...codeOnly(source).matchAll(/\bexport interface (\w+AdapterInterface)\b/g)]
    .find((match) => match[1].toLowerCase() === expected)?.[1];
};

/** The adapter interfaces a module declares, from the path of any of its infrastructure files. */
const adapterInterfacesOf = (path: string): Set<string> => {
  const dir = `${path.replace(/\/infrastructure\/.*$/, "")}/infrastructure/adapter-interfaces`;
  return new Set(
    existsSync(dir)
      ? readdirSync(dir)
          .filter((f) => f.endsWith(".adapter-interface.ts"))
          .flatMap((file) => {
            const name = file.replace(/\.adapter-interface\.ts$/, "");
            const declared = declaredAdapterInterface(name, readFileSync(`${dir}/${file}`, "utf8"));

            return declared ? [declared] : [];
          })
      : [],
  );
};

/** Adapters: the resource adapters behind the adapter interfaces, the only place where the environment lives. Built apart from repositories, with the adapter interface as their seam. Spec: `openspec/specs/architecture/adapters`. */
export const adapters = (o: Options): Layer => {
  const root = o.modules.replace(/\/\*$/, "");
  const at = `${o.modules}/${FOLDER}/**`;
  return {
    name: "adapters",
    fallow: {
      zones: [{ name: "adapters", patterns: [at] }],
      boundaries: [
        {
          id: "infrastructure-imports-only-core",
          from: "adapters",
          // The module that chooses the adapter picks a double in mode `e2e`; the rest of the tests stays out of reach.
          allow: ["infrastructure", "application", "domain", "in-memory-adapters"],
        },
      ],
      // The environment lives here.
      forbiddenCalls: [],
    },
    oxlint: () => [
      {
        files: [at],
        rules: restrictedImports(
          "no-framework-import",
          o.frameworks.infrastructure.packages,
          o.frameworks.infrastructure.patterns,
          "infrastructure imports no framework",
        ),
      },
    ],
    archunit: (ctx) => [
      {
        id: "infrastructure-vocabulary",
        title: `${FOLDER}: files *.adapter.ts`,
        check: () =>
          ctx
            .files()
            .inFolder(at)
            .should()
            .haveName(/\.adapter\.ts$/)
            .check(ctx.opts),
      },
      {
        id: "adapter-is-a-class",
        title: "every adapter file exports an adapter class",
        check: () =>
          ctx.files().inFolder(at).should().adhereTo(
            (file) => classesOf(file.content).some((c) => c.exported && c.name.endsWith("Adapter")),
            "[adapter-is-a-class] export the resource adapter as a class",
          ).check(ctx.opts),
      },
      {
        id: "adapter-interface-paired",
        title:
          "every adapter-interfaces/<name>.adapter-interface.ts exports interface <Name>AdapterInterface and an adapter *<name>.adapter.ts of the module implements it",
        check: () =>
          ctx
            .files()
            .inFolder(`${o.modules}/infrastructure/adapter-interfaces/**`)
            .should()
            .adhereTo((f) => {
              const name = f.name.replace(/\.adapter-interface$/, "");
              const contract = declaredAdapterInterface(name, f.content);
              if (!contract) return false;
              const dir = `${f.path.replace(/\/infrastructure\/adapter-interfaces\/.*$/, "")}/${FOLDER}`;
              return (
                existsSync(dir) &&
                readdirSync(dir)
                  .filter((a) => a.endsWith(`${name}.adapter.ts`))
                  .some((a) =>
                    classesOf(readFileSync(`${dir}/${a}`, "utf8")).some((c) =>
                      c.implements.includes(contract),
                    ),
                  )
              );
            }, "[adapter-interface-paired] `export interface <Name>AdapterInterface` in adapter-interfaces/<name>.adapter-interface.ts, implemented by an adapter of the module named *<name>.adapter.ts")
            .check(ctx.opts),
      },
      {
        id: "adapter-wraps-external-system",
        title: "every adapter wraps a package, a platform module or global; none only forwards a function it received",
        check: () =>
          ctx
            .files()
            .inFolder(at)
            .should()
            .adhereTo(
              (f) => !forwardsAFunction(f.content),
              "[adapter-wraps-external-system] an adapter wraps something outside the code (a package, `node:fs`, `fetch`); a saga coordinates operations of different modules",
            )
            .check(ctx.opts),
      },
      {
        id: "in-memory-adapter-lives-in-tests",
        title: `${FOLDER} holds no in-memory stand-in: it is a test double, and lives in the integration tests of its module`,
        check: () =>
          ctx
            .files()
            .inFolder(at)
            .should()
            .adhereTo(
              (f) => !/(?:^|\/)in-memory-[^/]*$/.test(f.path) && classesOf(f.content).every((c) => !c.name.startsWith("InMemory")),
              `[in-memory-adapter-lives-in-tests] an in-memory adapter is a test double: move it to ${moduleRoots.of(o).testRoot("integration", "<module>")}/adapters/in-memory-<name>.adapter.ts, where the module that chooses the adapter may import it for mode \`e2e\``,
            )
            .check(ctx.opts),
      },
      {
        id: "adapter-implements-interface",
        title:
          "every class a module's adapter file exports implements an adapter interface of the module (shared adapters are the bases and are exempt)",
        check: () =>
          ctx
            .files()
            .inFolder(at)
            .should()
            .adhereTo((f) => {
              if (f.path.startsWith(`${root}/shared/`)) return true;
              const interfaces = adapterInterfacesOf(f.path);
              return classesOf(f.content)
                .filter((c) => c.exported)
                .every((c) => c.implements.some((n) => interfaces.has(n)));
            }, "[adapter-implements-interface] `class HttpXAdapter implements XAdapterInterface` for an adapter interface declared in this module's infrastructure/adapter-interfaces")
            .check(ctx.opts),
      },
      {
        id: "adapter-imports-no-domain-schema",
        title: "adapters import no domain schema: the adapter interface accommodates the resource's shape",
        check: () =>
          ctx
            .files()
            .inFolder(at)
            .shouldNot()
            .dependOnFiles()
            .inFolder(`${o.modules}/domain/schemas/**`)
            .check(ctx.opts),
      },
      {
        ...adapterRules.castsNothing,
        title: "adapters parse external data without type assertions",
        check: () =>
          ctx.files().inFolder(at).should().adhereTo(
            (file) => castsNothing(file.path, file.content),
            "[adapter-casts-nothing] parse external data with the adapter interface's response schema",
          ).check(ctx.opts),
      },
      {
        ...adapterRules.readsTopDown,
        title: "adapter declarations precede the adapter class",
        check: () =>
          ctx.files().inFolder(at).should().adhereTo(
            (file) => {
              const source = ts.createSourceFile(file.path, file.content, ts.ScriptTarget.Latest);
              const adapter = source.statements.findIndex(ts.isClassDeclaration);
              return adapter < 0 || adapter === source.statements.length - 1;
            },
            "[adapter-file-reads-top-down] put imports and declarations before the adapter class",
          ).check(ctx.opts),
      },
      namesTheRoleRule(FOLDER, o.modules)(ctx),
      throwsDomainExceptionsRule(FOLDER, o.modules)(ctx),
    ],
  };
};
