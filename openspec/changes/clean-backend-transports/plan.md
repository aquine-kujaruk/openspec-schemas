---
name: clean-backend-transports
description: One backend schema, clean-backend, whose transports (http, cli, mcp, lambda) each project picks; clean-cli and clean-lambda leave the package.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: clean-cli
---

# One backend schema whose transports the project picks

## Goal

The package offers one schema for a backend, `clean-backend`: the clean core plus one framework workstream, `backend-framework`, that owns every transport. A project lists the transports a product is reached by in `factory.config.ts` (`transports: ["http", "cli", "mcp", "lambda"]`); each module keeps one route table whose every route says which transport reaches it, one controller per module, and as many handlers as its runtime needs. HTTP is served by Hono on Node, MCP is a transport like the others, and `clean-cli` and `clean-lambda` are no longer offered.

## Findings

- `clean-cli` and `clean-lambda` already share the controller and handler rules in `schemas/shared/frameworks/backend/{controllers,handlers}.rules.ts`; they differ only in their transport file (`router/cli.ts`, `router/lambda-routing.ts`) and in `lambda.rules.ts`. Source: `schemas/clean-cli/workstreams/cli-framework/workstream.ts`, `schemas/clean-lambda/workstreams/lambda-framework/workstream.ts`, 2026-12-01.
- A Lambda route already carries its transport as `kind` (`api-gateway` or `domain-event`). Source: `schemas/clean-lambda/workstreams/lambda-framework/lambda-routing.ts`, 2026-12-01.
- `cli-commands-are-noun-verb` sits in the shared `controllers.rules.ts`, so it is also checked on Lambda products. Source: `schemas/shared/frameworks/backend/controllers.rules.ts`, 2026-12-01.
- The Lambda skill names `shared/framework/router/lambda.ts`, while its scaffold writes `router/lambda-routing.ts`. Source: `schemas/clean-lambda/workstreams/lambda-framework/SKILL.md`, `lambda.examples.md`, 2026-12-01.
- A workstream's rules receive only `Options` (`modules`, the test roots, `entry`, `frameworks`, `schemaPackage`), with no place for a setting a schema defines. Source: `Options` in `factory/shared/domain/schemas/line-types.schema.ts`, 2026-12-01.
- A product entry of `factory.config.ts` carries `root`, `schema` and overrides of `FactoryConfig` keys. Source: `factory/shared/domain/schemas/configuration.schema.ts`, `docs/products.md`, 2026-12-01.
- An installed release refuses a project whose `factory.config.ts` names a schema it does not carry: `no schema is called <name>`. The hooks of this repository run the installed release (`pnpm exec factory write authorize`, `stage hold`), and `pnpm run factory:dev` reads the working tree's `schemas/`. Source: `factory/engineering/infrastructure/adapters/catalog.adapter.ts:83`, `.claude/settings.json`, `package.json`, 2026-12-01.
- pmbiller, a backend the person built at work, keeps one route table per module that mixes `RouteSource.REST_API` and `RouteSource.DOMAIN_EVENT` routes, and one Router with a routing strategy per source. Source: `modules/payment/app/src/infraestructure/handlers/routes.ts` and `payment.handler.ts` of that repository, read only, 2026-12-01.
- Hono runs on Node through `@hono/node-server`, and an app answers `app.fetch(new Request(...))` without a server, so Vitest on Node tests it. `Bun.serve` does not exist on Node, and Vite Plus runs `vp test` on Node. Source: hono.dev/docs/getting-started/bun and nodejs, bun.com/docs/runtime/http/server, viteplus.dev/guide/test, 2026-12-01.
- Versions at least two weeks old today: `hono` 4.13.19 (2026-11-16), `@hono/node-server` 2.1.9 (2026-11-17). Source: `npm view hono time`, `npm view @hono/node-server time`, 2026-12-01.
- The name `clean-backend` was the name of `clean-cli` before `clean-lambda` arrived. Source: `docs/upgrading.md`, "CLI and framework names", 2026-12-01.

## Decisions

- One schema for every backend, its transports picked per product; one schema per transport (adding `clean-hono` beside `clean-cli` and `clean-lambda`) was discarded. @by:person
- A transport has one route format and one translation file; a module has as many handlers as its runtime needs, each entering one transport (a Lambda function each, one HTTP app, one CLI entry, one MCP server). Unifying the handlers was discarded: Lambda requires its own exported `handler` per function. @by:person
- MCP is a transport: a tool call is routed like a command and its result is translated in `router/mcp.ts`. @by:agent
- HTTP uses Hono on Node with `@hono/node-server`; Hono and the other transport packages are vetoed in domain, application and infrastructure. Bun is out of this schema; a sibling schema on Bun may come later. Plain `Bun.serve` and Elysia were discarded. @by:person
- `clean-cli` and `clean-lambda` are retired with no alias; a project on them moves to `clean-backend`, with the Strangler Fig procedure of `legacy-products` when the move is large. Keeping them as aliases was discarded. @by:person
- The workstream is named `backend-framework`, after the kind of product its transports serve. @by:agent
- A schema declares the settings a project may give it (`settings`, a zod object) and the factory hands what the project set to the rules as `options.settings`, so `factory/` never names `transports`. A `transports` key typed in the factory's own configuration schema was discarded by `factory-knows-no-schema`. @by:agent
- Every product accepts `<module>[.<name>].<transport>.handler.ts` for each transport it lists, so a module may have one handler per Lambda function; a product with exactly one transport may keep `<module>.handler.ts` as a shorthand, with routes without `kind`. Renaming every handler of this repository was discarded: it changes nothing a rule checks. @by:agent
- The transport-specific rules stay in the layer of the spec they belong to (`cli-commands-are-noun-verb` in controllers, the Lambda rules in `lambda.rules.ts`) and check only products whose `transports` include them. @by:agent
- `schemas/shared/frameworks/backend/` stays where it is; moving it under `schemas/clean-backend/` was discarded as churn with no behaviour. @by:agent
- Example names of the consolidated specs that only use `clean-cli` as a string for a fixture schema (`repository/build`, `flow/plan`, `flow/plan-validation`, `factory/*`) stay: their step adapters write that schema themselves. @by:agent
- This repository's own `factory.config.ts` moves to `clean-backend` with `transports: ["cli"]`, and `schemas/clean-cli/` is deleted, in the first delivery after the release that carries `clean-backend` is installed (see Next step): before that, the installed release that runs the hooks cannot resolve `clean-backend`. This change stops shipping `clean-cli` and deletes `schemas/clean-lambda/`. @by:person
- Pull requests merge directly once archived, without waiting for CI. @by:person
- This change is the third of four: after `modules-are-bounded-contexts` and `legacy-products`, before `modules-are-packages`. @by:person

## Open questions

## Architecture decisions

### Decision: core-plus-framework · A schema is the clean core plus one framework

@modifies:core-plus-framework @base:2026-11-28-bounded-contexts-and-sagas @area:product @topic:schemas @applies:schemas,toolkit @enforced:build-spec @by:person

A schema that builds product code SHALL name one core and add one framework workstream (`backend-framework`, `react-framework`). A core SHALL be a folder of `schemas/shared/cores/` that holds its workstreams, lists them and says which waits for which, and it SHALL name no framework and no package of one. A schema's name SHALL start with the short name of its core and end with what it builds: `clean-backend` for a backend reached by the transports its project picks, `clean-react` for a React frontend. What every backend transport shares SHALL live once in `schemas/shared/frameworks/backend/`.

**Why** A backend is the same clean core whatever reaches it; one schema per transport repeated the same rules and forced a product reached two ways to split into two apps.

**Alternatives** A schema per transport (`clean-cli`, `clean-lambda`, `clean-hono`) was discarded: the rules they share were copied and a product could not have two transports.

**Consequences** A project names the transports of each backend product; adding a transport to the package adds a route format, a translation file and its rules, not a schema.

### Decision: one-framework-workstream · A schema's framework is one workstream

@modifies:one-framework-workstream @base:2026-11-21-one-react-workstream @area:product @topic:schemas @applies:schemas,phases @enforced:build-spec,implementer-spec @by:person

A schema that adds a framework to its core SHALL add it as one workstream that owns every layer of the framework and, in a backend, every transport the project picks. In a web schema that workstream SHALL be the spike workstream. It SHALL build the screens of a change against stub controllers in the first phase that touches them, and it SHALL replace those stubs with the real controllers in a phase whose seams sign the use cases and adapters they compose. The controller a page destructures SHALL NOT be a seam between workstreams.

**Why** The person wants the screen and the logic behind it built by the same hands, with one rule set; in a backend, the controller and every way of reaching it are built by the same hands.

**Alternatives** A workstream per transport was discarded: the controller would be shared between workstreams.

**Consequences** `backend-framework` grows with every transport; its rules check only the transports a product lists.

### Decision: transports-are-picked-per-product · A backend's transports are a setting of its product

@adds @area:product @topic:framework @applies:framework,schemas,toolkit @enforced:route-knows-its-transport,transport-translates-results,handler-enters-one-transport,http-handler-exports-an-app @by:person

A `clean-backend` product SHALL list in `factory.config.ts` the transports that reach it, among `http`, `cli`, `mcp` and `lambda`. Each module SHALL keep one route table whose every route says by its `kind` which listed transport reaches it, and the same controller method MAY be reached by several transports. Each transport SHALL have one route format and one translation file, `shared/framework/router/<transport>.ts`. A module SHALL have as many handlers as its runtime requires, each entering one transport. MCP SHALL be a transport. HTTP SHALL be served by Hono on Node: an HTTP handler exports its app, only the entry serves it, and a test calls `app.fetch`. Transport packages SHALL be imported only by the framework and the entry. The factory SHALL read the transports as a setting the schema declares, never by name.

**Why** A bounded context can be reached from several points; saying in the route how it is reached keeps one controller and lowers the entropy of one app per transport, as the person's Lambda backends already do with sources.

**Alternatives** One handler for every runtime was discarded: Lambda needs its own exported handler per function. A transport per schema was discarded with `core-plus-framework`.

**Consequences** A product with one transport keeps `<module>.handler.ts`; several transports name each handler `<module>[.<name>].<transport>.handler.ts`. Bun needs another schema.

### Decision: controllers-only-translate · A controller returns a result; one transport file speaks the transport

@modifies:controllers-only-translate @base:2026-11-30-controllers-only-translate @area:product @topic:framework @applies:framework @enforced:controller-returns-a-result,controller-holds-no-wiring,transport-translates-results @by:person

A controller SHALL receive a plain request, compose its module from its classes and return a `ControllerResult`. Exactly one file per transport the product lists SHALL read the transport into requests and turn results into its answers, mapping each failure kind to its exit code (`cli`), its status (`http`, `lambda`) or its error flag (`mcp`).

**Why** Ports, module-level wiring and composition files around every controller added glue the person's Lambda backends never needed, and spread transport details over every context (capture 20261129-120647).

**Alternatives** A translation per handler was discarded: one module reached by several transports would repeat it.

**Consequences** Adding a transport adds one translation file; no controller changes.

### Decision: factory-is-a-clean-backend-line · The factory is a clean-backend line reached by the command line

@modifies:factory-is-a-clean-backend-line @base:2026-11-28-factory-cli-through-controllers @area:product @topic:layout @applies:factory,tools,schemas,packages @enforced:factory-check @by:person

The command's code SHALL be a line of this plant manufactured with the `clean-backend` process with the transport `cli`: `factory/<module>/` holds only what the process's work centers make, including the optional `framework/controllers`, the entry files sit directly under `factory/` (`main.ts`, one composition file per module, and `sdk.ts`, the only part `schemas/` and `packages/` import, as `factory/sdk`), and the tests sit in `test/acceptance/<module>/`, `test/unit/<module>/` and `test/integration/<module>/`. `pnpm exec factory line check` SHALL pass on it. What only this repository runs SHALL live in `tools/`, which no package carries, and the tests of this repository's schemas in `test/schemas/`, which the line ignores.

**Why** The factory teaches the clean core; held by the same standards it gives every line, its own code cannot drift.

**Alternatives** Keeping the factory on `clean-cli` was discarded: the package no longer offers it.

**Consequences** The factory moves to `clean-backend` once the installed release carries it.

## Procedures

### Procedure: maintain-architecture-rules · Read, change and verify a Clean Core rule

@modifies:maintain-architecture-rules @base:2026-11-29-factory-runs-on-its-last-release @purpose:operate @topic:rules @env:local @by:agent

**When** A maintainer investigates a diagnostic or adds, tightens, relaxes or retires an architectural rule.

**Requires** This repository with its dependencies. Deterministic and semantic cases run with Vitest. Live evidence uses the configured evaluator and its credentials. Follow the decision model access procedure when you need live access. Every command below runs the working tree through `pnpm run factory:dev`; `pnpm exec factory` is the installed release and does not see the rule being changed.

**Steps**

1. Locate the layer and its requirement under `openspec/specs/architecture/<layer>/spec.md`, or the rubric row under the core's or schema's `review/RUBRIC.md`. Search the slug or row id under `schemas/shared/cores/clean-core/workstreams/` or in the framework workstream of its owning schema. Read the requirement, the rule in `<layer>.rules.ts` or the row's question, its cases and their `expect` blocks in `<layer>.examples.md`, and the valid reference in the same file. For example, `adapter-interface-paired` has an `adapter-interface-without-adapter` case: ArchUnit identifies `src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts`.
2. Follow the sequential change runbook. In the delta, give the rule a stable slug. Show the smallest case that breaks it and the closest valid case. Include the imported files for checks that resolve imports. For a relaxed rule, exercise the newly accepted example and a nearby violation that should still fail. For a retired rule, remove its requirement, registration, cases and outcome together, and verify neighbouring rules. For a rule of one transport, check it only when the product's `transports` include that transport, and give it a case in a product that lists another.
3. Choose a reproducible check where the facts permit it. Fallow can examine references across resolved files, Oxlint can inspect syntax, imports and globals, and ArchUnit can check conventions and relationships specific to the architecture. Keep a rubric row for what only interpretation decides. Reproduce the missed violation before changing the check, and keep a legitimate near miss in the reference.
4. For a deterministic rule, add the check in the owning layer and run `pnpm run factory:dev gauge make` and `pnpm run factory:dev expect <layer>`. Inspect the recorded diff: the new example must identify the intended file and tool.
5. For a rubric row, write its binary question and, under `## <row> · <slug>` in the layer's `examples.md`, a counterexample and a closely matched valid case with every file the judgement needs, such as two independent cycle detections against one detection and a caller that delegates to it. Declare `yes` or `no` in each case's `expect` block. Configure the evaluator separately. Run `pnpm run factory:dev expect <layer> --case <row>/<case> --changed` to refresh the matching evidence in `<layer>.scores.json`. Read confidence in the expected answer (p for yes, 1−p for no). At 95% or above the case passes. From 90% inclusive to below 95% it passes with a warning. Below 90%, inspect the mismatch before changing the example or question.
6. Run the generated Vitest suite for the layer, the slug/case consistency tests and `pnpm run factory:dev line check` on Factory, then `pnpm run factory:dev line audit` with the key set when the change requires a live product audit. Read the judgement report: compare each raw score with the mean of all its earlier observations. A shift of at least 20 points raises a warning even when confidence passes. Inspect the named model, question or file changes and retain all observations. A review that reports itself incomplete is rerun once the cause is fixed. Follow the configuration through the consuming schema and the built package; Clean Core is shared by `clean-backend` and `clean-react`.
7. Resolve findings within the existing workflow: the person decides at planning or reviews and gives feedback at verification. Record a correction or an evidenced justification for every review warning before closing.

**Verification** A maintainer can find the slug or row, reproduce the diagnostic or judgement and verify the reference. A semantic refresh only changes execution evidence. The layer replays offline when the matching evidence exists. For a live product audit, the evidence records its completion and the disposition of every warning.

## Screens

## Phases

### Phase 1: A schema declares settings a project can give it

The rules of a workstream receive `Options` built from the schema's defaults, the top level of `factory.config.ts` and the product entry, but a key that only one schema understands has nowhere to go. A schema now declares the settings it accepts as a zod object; the factory merges what the project sets in the same order as every other key, parses it with that object and hands the result to the rules as `options.settings`. The factory never names a setting: `factory-knows-no-schema` keeps holding. These are the seams the later phases build against:

```ts
// factory/shared/domain/schemas/line-types.schema.ts
export type Options = {
  // …the keys it has today…
  /** What the project set for the settings its schema declares, parsed by that schema. */
  settings: Record<string, unknown>;
};

export type SchemaDefinition = {
  // …the keys it has today…
  /** The settings a project may give this schema in `factory.config.ts`, at the top level or in a product entry. */
  settings?: z.ZodType<Record<string, unknown>>;
};
```

Start with the types; the configuration and the catalog build on them, in series:

- [x] app-domain: add `settings` to `Options` and an optional `settings` zod object to `SchemaDefinition` in `factory/shared/domain/schemas/line-types.schema.ts`; `pnpm run typecheck` passes with `settings: {}` wherever an `Options` is built
- [x] app-domain: let a product entry and the top level of factory.config.ts carry keys the factory does not know in `factory/shared/domain/schemas/configuration.schema.ts`, kept aside as the project's settings instead of being refused
- [x] adapters: in `factory/engineering/infrastructure/adapters/catalog.adapter.ts`, merge the settings in the order schema defaults, top level, product entry, parse them with the schema's `settings` when it declares one, and fail with `<product>: <message of the parse>` when they do not parse; a schema with no `settings` gets `{}`
- [x] adapters: pass the parsed settings as `options.settings` to every workstream's `layers` and `config` in the same adapter

Prove it with the products tests, which already build projects with products, and keep the genericity test honest:

- [x] add to `test/schemas/products.test.ts` a case whose scratch schema declares `settings: z.object({ transports: z.array(z.string()) })` and whose product sets `transports: ["cli"]`, and assert the layers receive `{ transports: ["cli"] }`; add a case where the value does not parse and assert the error names the product
- [x] add `"transports"` to the words `test/schemas/factory-knows-no-schema.test.ts` forbids in `factory/`
- [x] verify the phase: `pnpm run test -- test/schemas` and `pnpm run factory:dev line check`

### Phase 2: clean-backend and its transports

**Proves** architecture/handlers, architecture/lambda, architecture/controllers

The new schema extends `spec-plan`, names `clean-core` and adds one workstream, `backend-framework`. It declares its one setting, the transports, and vetoes in the core and the infrastructure every package a transport brings: Hono, the MCP SDK, Express-like servers and the AWS Lambda packages. Its workstream reuses the shared backend layers (controllers, handlers) and the Lambda layer, moved out of `clean-lambda`.

```ts
// schemas/clean-backend/schema.ts
export const TRANSPORTS = ["http", "cli", "mcp", "lambda"] as const;
export const settings = z.object({ transports: z.array(z.enum(TRANSPORTS)).min(1) });

const delivery: VetoedParams = {
  packages: ["hono", "@hono/node-server", "@modelcontextprotocol/sdk", "express", "fastify", "koa", "@nestjs/common", "@nestjs/core", "@types/aws-lambda", "@aws-sdk/client-lambda"],
  patterns: ["hono/*", "@hono/*", "@modelcontextprotocol/*", "express/*", "fastify/*", "koa/*", "@nestjs/*", "@aws-sdk/*"],
};

export default {
  name: "clean-backend",
  extends: "spec-plan",
  description: "Clean Architecture for a backend reached by the transports its project picks: http, cli, mcp and lambda",
  records,
  artifacts: artifacts(planInstruction(PHASES), "Goal, decisions, tagged architecture decisions and procedures, and phases with seams, tests and tasks"),
  core: "clean-core",
  workstreams: ["backend-framework"],
  settings,
  defaults: {
    ...defaults,
    frameworks: { core: delivery, infrastructure: delivery },
    workstreams: { "backend-framework": { dependsOn: [] } },
  },
} satisfies SchemaVariant;
```

The routes of every transport share one source type, which the router scaffold exports and every `<module>.routes.ts` uses:

```ts
// src/shared/framework/router/sources.ts (scaffold)
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
type EventClass = { readonly name: string; readonly eventType?: string };

export type HttpSource = { kind: "http"; method: HttpMethod; path: string };
export type CliSource = { kind: "cli"; command: string; usage?: string };
export type McpSource = { kind: "mcp"; tool: string; description: string };
export type LambdaSource =
  | { kind: "api-gateway"; path: string; httpMethod: HttpMethod }
  | { kind: "domain-event"; event: EventClass; eventSource?: string };
export type RouteSource = HttpSource | CliSource | McpSource | LambdaSource;
```

Each transport has one translation file, the only place a failure kind becomes something the transport speaks:

```ts
// src/shared/framework/router/http.ts (scaffold)
export const STATUSES: Record<FailureKind, number> = { refused: 403, invalid: 400, broken: 500 };
export async function requestOf(c: Context): Promise<HttpRequest>;
export function answer(c: Context, result: ControllerResult): Response;

// src/shared/framework/router/mcp.ts (scaffold)
export function requestOf(tool: string, args: Record<string, unknown>): McpRequest;
export function answer(result: ControllerResult): { content: { type: "text"; text: string }[]; isError: boolean };

// src/shared/framework/router/lambda.ts (scaffold, was lambda-routing.ts)
export function matchesLambda(source: LambdaSource, request: LambdaRequest): boolean;
export function answer(result: ControllerResult): { statusCode: number; body: string };

// src/<module>/framework/handlers/<module>.http.handler.ts (scaffold)
export const app: Hono; // built from the module's http routes; never calls serve()
```

Create the schema first; the workstream folder and its files follow, and the four scaffolds may be written in parallel once `sources.ts` exists:

- [x] write `schemas/clean-backend/schema.ts` as the seam above, with the `PHASES` text of `schemas/clean-cli/schema.ts`
- [x] write `schemas/clean-backend/workstreams/backend-framework/workstream.ts`, whose `layers` are `controllers(options)`, `handlers(options)` and `lambda(options)` and whose examples are the shared `controllers.examples.md`, `handlers.examples.md` and the moved `lambda.examples.md`
- [x] move `schemas/clean-lambda/workstreams/lambda-framework/lambda.rules.ts` to `schemas/clean-backend/workstreams/backend-framework/lambda.rules.ts`, checking only when `options.settings.transports` includes `lambda`, and finding handlers named `<module>.handler.ts` or `<module>[.<name>].lambda.handler.ts`
- [x] move `lambda.examples.md` to `schemas/clean-backend/workstreams/backend-framework/lambda.examples.md`, renaming its scaffold router/lambda-routing.ts to router/lambda.ts, adding `answer` beside `matchesLambda`, and giving every route source its `kind`
- [x] move `lambda-routing.ts` to `schemas/clean-backend/workstreams/backend-framework/lambda.ts`, identical to the scaffold, so `test/schemas/handlers-runtime.test.ts` imports it from there
- [x] add the scaffold src/shared/framework/router/sources.ts to `schemas/shared/frameworks/backend/handlers.examples.md`, as the seam above
- [x] add the scaffold src/shared/framework/router/http.ts to `handlers.examples.md`, reading a Hono `Context` into the request and answering with `STATUSES`
- [x] add the scaffold src/shared/framework/router/mcp.ts to `handlers.examples.md`, answering a text content and `isError: true` when the result has a failure
- [x] add the scaffold `src/<module>/framework/handlers/<module>.http.handler.ts` to `handlers.examples.md`: a Hono `app` that registers each http route of the module's table on its method and path and answers through router/http.ts
- [x] add the scaffold `src/<module>/framework/handlers/<module>.mcp.handler.ts` to `handlers.examples.md`: a function that registers each mcp route as a tool on the `McpServer` it receives and answers through router/mcp.ts
- [x] give the `CliSource` of the scaffold router/index.ts in `handlers.examples.md` the optional `kind: "cli"`, so a one-transport product's routes stay valid

The rules come next. Each one reads `options.settings.transports`; a product with one transport accepts handlers named `<module>.handler.ts` and routes without `kind`. These rule edits are independent of each other:

- [x] in `schemas/shared/frameworks/backend/handlers.rules.ts`, make `handler-enters-one-transport` accept `<module>[.<name>].<transport>.handler.ts` for any listed transport, and `<module>.handler.ts` only when there is exactly one transport, and add the case `handler-without-its-transport` to `handlers.examples.md`
- [x] in `handlers.rules.ts`, make `transport-translates-results` require one `shared/framework/router/<transport>.ts` per listed transport and refuse a status or error-flag mapping anywhere else; add the cases `controller-maps-status` and `mcp-handler-sets-is-error` to `handlers.examples.md`
- [x] add `route-knows-its-transport` to `handlers.rules.ts`: with several transports every route source has a `kind` of a listed transport (`api-gateway` and `domain-event` count as `lambda`); add the cases `route-without-transport` and `route-with-undeclared-transport` to `handlers.examples.md`
- [x] add `http-handler-exports-an-app` to `handlers.rules.ts`: a `*.http.handler.ts` exports `app` and imports nothing from `@hono/node-server`; add the cases `http-handler-serves` and `http-handler-without-app` to `handlers.examples.md`
- [x] make `cli-commands-are-noun-verb` in `schemas/shared/frameworks/backend/controllers.rules.ts` check only when the transports include `cli`, and only routes whose source is a CLI command
- [x] keep `schemas/clean-cli/workstreams/cli-framework/workstream.ts` working until `schemas/clean-cli/` is deleted: give its layers `settings: { transports: ["cli"] }` when the options carry none
- [x] write `schemas/clean-backend/workstreams/backend-framework/SKILL.md`: what it owns (`src/<module>/framework/{controllers,sagas,handlers}`, `src/shared/framework/router/`), one route table per module with each route's `kind`, one handler per runtime entry, the translation file per transport, Hono only in `framework/` and the HTTP app served only by the entry with `@hono/node-server`, MCP tools as routes, and the Lambda paragraph of the old skill naming router/lambda.ts

The tests of the HTTP scaffold need Hono in this repository; add it as a development dependency only, since the package never carries it:

- [x] add `hono@4.13.19` and `@hono/node-server@2.1.9` to `devDependencies` in `package.json` with `pnpm add -D`, updating `pnpm-lock.yaml`
- [x] change the import of `matchesLambda` in `test/schemas/handlers-runtime.test.ts` to `schemas/clean-backend/workstreams/backend-framework/lambda.ts`
- [x] add to `test/schemas/handlers-runtime.test.ts` a case where the scaffold's HTTP `app` over a route `GET /orders` answers 200 to `app.fetch(new Request("http://test/orders"))`, and 400 when the controller returns an `invalid` failure

Generate the tests of the new holder and record what each rule reports, in series:

- [x] run `pnpm run factory:dev gauge make`; afterwards `schemas/clean-backend/workstreams/backend-framework/handlers.feature.test.ts` holds the rows of the handlers delta spec
- [x] run `pnpm run factory:dev expect handlers`; afterwards each new handlers case names the file its example breaks
- [x] run `pnpm run factory:dev expect controllers`; afterwards `flat-verb-command` still names its routes file
- [x] run `pnpm run factory:dev expect lambda`; afterwards `handler-default-export` and `route-without-source` name their files
- [x] verify the phase: `pnpm run test -- schemas/clean-backend schemas/shared test/schemas`

### Phase 3: The package offers clean-backend and no longer clean-cli or clean-lambda

The packages list their schemas; `backend` and `fullstack` now carry `clean-backend` and `spec-plan` (and `clean-react` for `fullstack`). `clean-lambda` has no project here, so its folder goes now; `schemas/clean-cli/` stays until this repository's own configuration moves (see Next step), but no package ships it. These tasks are independent of each other, except the last:

- [x] list `clean-backend` and `spec-plan` in `schemas` of `packages/backend.ts`, and say "over the clean-backend and spec-plan schemas" in its description
- [x] list `clean-backend` in place of `clean-cli` and `clean-lambda` in `packages/fullstack.ts`, and update its description
- [x] delete `schemas/clean-lambda/`
- [x] make `tools/build.test.ts` expect `record.schemas["clean-backend"]?.workstreams` to contain `backend-framework`, in place of the `clean-lambda` and `clean-cli` expectations
- [x] set `SCHEMAS` in `test/schemas/flow/plan-instruction.ts` to `["clean-backend", "clean-react", "spec-plan"]`
- [x] make `test/schemas/core.test.ts` load `clean-backend` where it loads `clean-cli`, and expect `backend-framework` at `schemas/clean-backend/workstreams/backend-framework`
- [x] make `test/schemas/holders.test.ts` lay out `schemas/clean-backend` in its scratch repository in place of `schemas/clean-cli`, and expect `clean-backend` from `projectSchemaName`
- [x] make `test/schemas/products.test.ts` use `clean-backend` with `transports: ["cli"]` where it names `clean-cli` for a product
- [x] verify the phase: `pnpm run check`

### Phase 4: The documentation names one backend schema

Every document a person or an agent reads to pick a schema now names `clean-backend` and its transports. These tasks may go in parallel:

- [x] in `README.md`, replace the `clean-cli` and `clean-lambda` lines with one `clean-backend` line that names its transports and shows `transports` in a product entry
- [x] in `CONTRIBUTING.md`, replace `clean-cli` and `clean-lambda` in the schema list and the "adding a schema" section with `clean-backend` and how to add a transport (a route format, a translation file, its rules gated by `transports`)
- [x] in `docs/products.md`, show `api: { root: "apps/api", schema: "clean-backend", transports: ["http", "cli", "mcp"] }` in the examples and explain that each product lists its transports
The upgrade notes get one section, "One backend schema", written in these steps, in series:

- [x] open the section in `docs/upgrading.md` saying that `clean-backend`, once the old name of `clean-cli`, now names the one backend schema
- [x] add to that section of `docs/upgrading.md` the configuration move: `schema: "clean-cli"` becomes `schema: "clean-backend", transports: ["cli"]`, and `clean-lambda` becomes `transports: ["lambda"]`
- [x] add to that section of `docs/upgrading.md` the renames: `cli-framework` and `lambda-framework` become `backend-framework` in active plans, and router/lambda-routing.ts becomes router/lambda.ts
- [x] add to that section of `docs/upgrading.md` that a large move follows the Strangler Fig procedure of `legacy-products`
- [x] verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: Two Lambda functions in a Lambda-only module need distinct paths. Every product accepts <module>[.<name>].<transport>.handler.ts for each transport it lists; <module>.handler.ts stays a shorthand only when the product has exactly one transport. Follows the person's decision that a transport has one format and handlers are as many as the runtime needs.
- **the verify phase**: The installed verifier found the checks passing. Task proof treated product and scaffold paths in task descriptions as repository edits. Mark only actual changed artifacts as task paths and run the working-tree verifier to discover the generated architecture suites.

## Next step

Implement every phase in order, after `legacy-products` and before `modules-are-packages`. Once the release that carries `clean-backend` is installed here (step 3 of `cambio-secuencial`), deliver with that install a change that sets `schema: "clean-backend", transports: ["cli"]` in `factory.config.ts`, deletes `schemas/clean-cli/`, and passes `pnpm run check`.
