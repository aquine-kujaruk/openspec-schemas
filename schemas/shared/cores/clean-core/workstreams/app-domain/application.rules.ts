import {
  codeOnly,
  constructorParams,
  has,
  pascal,
  vocabularyRules,
} from "factory/sdk";
import { coreRules } from "factory/sdk";
import type { Layer } from "factory/sdk";
import type { Options } from "factory/sdk";
import { schemaPackageVeto } from "factory/sdk";

const OPTIONAL_PART = /\bconst (\w+) = (?!await\b)(?!this\.)\w+\.find\w*\(/g;

const throwsForMissingPart = (content: string): boolean => {
  const code = codeOnly(content);

  return [...code.matchAll(OPTIONAL_PART)].some(([, name]) =>
    new RegExp(`if\\s*\\(\\s*!\\s*${name}\\s*\\)\\s*\\{?\\s*throw\\b`).test(code));
};

/** A comparison with, or a `case` over, a member of a closed set: `x.kind === PathKind.Harness`. */
const CLOSED_SET_BRANCH = [
  /[!=]==?\s*[A-Z]\w*\.[A-Z]\w*\b/,
  /\b[A-Z]\w*\.[A-Z]\w*\s*[!=]==?/,
  /\bcase\s+[A-Z]\w*\.[A-Z]\w*\s*:/,
];

const branchesOnClosedSet = (content: string): boolean => {
  const code = codeOnly(content);

  return CLOSED_SET_BRANCH.some((pattern) => pattern.test(code));
};

/** The names `execute` takes: its parameters and what it destructures from them. */
const executeInputs = (code: string): string[] => {
  const signature = /\bexecute\s*\(([^)]*)\)/.exec(code)?.[1] ?? "";
  const untyped = signature.replace(/:\s*\{[^}]*\}/g, "");
  const destructured = [...untyped.matchAll(/\{([^}]*)\}/g)].flatMap(([, names]) => names!.split(","));
  const plain = untyped.replace(/\{[^}]*\}[^,]*/g, "").split(",");

  return [...destructured.map((name) => name.split(":").at(-1)!), ...plain]
    .map((name) => /[A-Za-z_$][\w$]*/.exec(name.replace(/^\s*\.\.\./, ""))?.[0] ?? "")
    .filter(Boolean);
};

/** A test of one of its own inputs: `if (archive)`, `account === null`, `grant ? … : …`, `"reason" in chosen`. */
const asksItsInput = (content: string): boolean => {
  const code = codeOnly(content);

  return executeInputs(code).some((name) =>
    [
      `\\bif\\s*\\(\\s*!?\\s*${name}\\s*[)&|]`,
      `(?<![.\\w$])${name}\\s*[!=]==?\\s*(undefined|null)\\b`,
      `\\b(undefined|null)\\s*[!=]==?\\s*${name}\\b`,
      `(?<![.\\w$])${name}\\s*\\?(?![.?:])`,
      `\\bin\\s+${name}\\b(?!\\s*\\))`,
    ].some((pattern) => new RegExp(pattern).test(code)));
};

/** Folder → file suffix (application-vocabulary). */
const VOCABULARY = {
  "use-cases": "use-case.ts",
  "repository-interfaces": "repository-interface.ts",
};

/** The bodies of every `export interface XRepositoryInterface { … }` of a file. */
const interfaceBodies = (content: string): string[] =>
  [...content.matchAll(/export interface \w+RepositoryInterface\b[^{]*\{([^}]*)\}/g)].map(
    (m) => m[1]!,
  );

/** A method of an interface body: `name(params): ReturnType;`. */
const METHOD = /^\s*(\w+)\s*(?:<[^>]*>)?\s*\([^)]*\)\s*:\s*([^;]+);/gm;

/** Application: use case | repository interface. The entry to the core; decides *what happens*. Only imports domain. Spec: `openspec/specs/architecture/application`. */
export const application = (o: Options): Layer => ({
  name: "application",
  fallow: {
    zones: [
      {
        name: "application",
        patterns: Object.keys(VOCABULARY).map((f) => `${o.modules}/application/${f}/**`),
      },
    ],
    boundaries: [{ id: "application-imports-only-domain", from: "application", allow: ["domain"] }],
    forbiddenCalls: [{ id: "no-environment", from: "application", what: "all" }],
  },
  oxlint: (platform) => [
    {
      files: [`${o.modules}/application/**`],
      rules: coreRules(o.frameworks.core, platform, "application imports no framework", [
        schemaPackageVeto(o),
      ]),
    },
  ],
  archunit: (ctx) => [
    ...vocabularyRules("application-vocabulary", "application", o.modules, VOCABULARY)(ctx),
    {
      id: "use-case-is-class-with-execute",
      title: "use case: class *UseCase with execute()",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/use-cases/**`)
          .should()
          .adhereTo(
            (f) => /export class \w+UseCase\b/.test(f.content) && /\bexecute\(/.test(f.content),
            "[use-case-is-class-with-execute] `export class XUseCase { execute() }`",
          )
          .check(ctx.opts),
    },
    {
      id: "repository-contract-is-interface",
      title:
        "repository interface in application: export interface XRepositoryInterface, named after its file, no I prefix",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/repository-interfaces/**`)
          .should()
          .adhereTo(
            (f) =>
              has(
                new RegExp(
                  `export interface ${pascal(f.name.replace(/\.repository-interface$/, ""))}RepositoryInterface\\b`,
                ),
              )(f),
            "[repository-contract-is-interface] `export interface XRepositoryInterface` in x.repository-interface.ts (no `I` prefix)",
          )
          .check(ctx.opts),
    },
    {
      id: "repository-method-naming",
      title:
        "repository interface methods are <verb><Noun>, never fetch; get never returns null, find does",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/repository-interfaces/**`)
          .should()
          .adhereTo(
            (f) =>
              interfaceBodies(f.content).every((body) =>
                [...body.matchAll(METHOD)].every(([, name, returns]) => {
                  const verb = /^[a-z]+/.exec(name!)?.[0];
                  const nullable = /\b(null|undefined)\b/.test(returns!);
                  if (!/^[a-z]+[A-Z]\w*$/.test(name!) || verb === "fetch") return false;
                  if (verb === "get") return !nullable;
                  if (verb === "find") return nullable;
                  return true;
                }),
              ),
            "[repository-method-naming] name methods <verb><Noun> (never fetch); `getX` never returns null|undefined, `findX` does",
          )
          .check(ctx.opts),
    },
    {
      id: "use-case-depends-on-contracts",
      title:
        "use case constructor parameters are typed by XRepositoryInterface or another XUseCase",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/use-cases/**`)
          .should()
          .adhereTo(
            (f) =>
              constructorParams(f.content).every((params) =>
                params.every((p) => /^\w+(RepositoryInterface|UseCase)$/.test(p.type ?? "")),
              ),
            "[use-case-depends-on-contracts] type every constructor parameter as XRepositoryInterface or XUseCase: never an adapter, an implementation or a platform object",
          )
          .check(ctx.opts),
    },
    {
      id: "required-part-throws-in-domain",
      title: "a use case asks a domain object for a required part instead of throwing when its optional lookup misses",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/use-cases/**`)
          .should()
          .adhereTo(
            (f) => !throwsForMissingPart(f.content),
            "[required-part-throws-in-domain] ask the domain object for the part it requires (`book.invoiceNamed(id)`), which throws its exception, instead of `const x = book.findInvoice(id); if (!x) throw`",
          )
          .check(ctx.opts),
    },
    {
      id: "use-case-branches-on-no-closed-set",
      title: "a use case compares no value with a member of a closed set: the domain decides which case applies",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/use-cases/**`)
          .should()
          .adhereTo(
            (f) => !branchesOnClosedSet(f.content),
            "[use-case-branches-on-no-closed-set] ask the domain object the question (`book.needsPayment(invoice)`) instead of `if (invoice.status === InvoiceStatus.DUE)` in the use case",
          )
          .check(ctx.opts),
    },
    {
      id: "use-case-serves-one-request",
      title: "a use case tests no parameter of execute to find out which request it was given",
      check: () =>
        ctx
          .files()
          .inFolder(`${o.modules}/application/use-cases/**`)
          .should()
          .adhereTo(
            (f) => !asksItsInput(f.content),
            "[use-case-serves-one-request] write one use case per request (`ChooseAccountUseCase`, `ReleaseAccountUseCase`) instead of testing an input (`account === null`, `if (archive)`) to find out which one was asked",
          )
          .check(ctx.opts),
    },
  ],
});
