---
name: controllers-only-translate
description: Controllers compose their module directly and return a result; one CLI file reads the transport and turns results into output and exit codes, so ports, wiring and composition files go.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# Controllers only translate

## Goal

A controller receives a plain request, builds its module from its classes, and returns a `ControllerResult`: data, lines, and a failure kind when it fails. One file, `shared/framework/router/cli.ts`, reads the CLI transport (arguments, standard input, working directory, environment) into that request and turns the result into output and an exit code, the way Express's server turns a controller's answer into HTTP. Controllers declare no ports, no module-level `wiring` and no `configure…` function. The eight `<module>.composition.ts` files disappear. The `cli-framework` workstream teaches and scaffolds this pattern, so every CLI built with `clean-cli` is the same.

## Findings

- All 8 controllers declare `let wiring` and `configure<Module>Controller` (16 occurrences), and `ChangeControlController` and `InspectionController` declare `…Ports` types. Source: grep over `factory/*/framework/controllers/*.ts`, 2026-11-29.
- `ChangeControlController.authorizeWrite` reads the hook input, the working directory and `CLAUDE_PROJECT_DIR` through its ports, writes warnings to `io`, and returns exit code 2 or 0. Source: `factory/change-control/framework/controllers/change-control.controller.ts`, 2026-11-29.
- The handlers route a `CliRequest { command, args }` to a controller method and return its `number`. `runCli` in `shared/framework/router/cli.ts` already parses the command and prints usage. Source: `change-control.handler.ts`, `factory/shared/framework/router/cli.ts`, 2026-11-29.
- The reference controller in `schemas/shared/frameworks/backend/controllers.examples.md` builds its use case with `new` and returns its data, with no ports and no wiring. So the factory breaks the pattern its own reference teaches. Source: that file, 2026-11-29.
- The person called the controller ports over-engineering ("in the Lambda backends I didn't need all that glue; TypeScript connects one to the other"). They asked that controllers hold only what adapts data to the caller, with one central file translating a result and its error kind into the transport. They also asked that the CLI framework be standardised. Source: capture 20261129-120647, 02:18–02:56, 13:24, 14:05–14:56, 30:05–32:13.
- The person asked whether JSON configuration with a schema in the framework (such as `layout.json`) is a piece missing from the architecture, and asked to test it with evidence. Source: capture, 10:30–11:31, 11:57–13:05.
- `layout.json` sits in `factory/change-control/framework/` with `layout.ts` beside it. The build copies every `factory/**/framework/layout.json` into the package. Source: `ls`, `tools/build.ts` line 313, 2026-11-29.

## Decisions

- `ControllerResult<Data>` is `{ data?: Data; lines?: string[]; warnings?: string[]; failure?: { kind: FailureKind; message: string } }`, with `FailureKind` being `refused`, `invalid` or `broken`. `cli.ts` maps them to exit codes 2, 2 and 1, and no failure to 0. Throwing domain exceptions up to the router was discarded: a refusal of a write is an answer, not an error. @by:agent
- The CLI request is `{ command, args, input, workingDirectory, projectDirectory }`, read once by `cli.ts`. `input` is the parsed standard input when one is piped, else `{}`. @by:agent
- What two controllers need alike (the project root from the request, the products loader) goes into `BaseController` as protected static helpers. @by:agent
- `cli-framework` gains the scaffolds of `shared/framework/router/cli.ts` and `controller-result.ts`, so a new CLI starts from them. @by:agent
- A framework may hold a `<name>.json` that sets parameters for its module, always beside a Zod schema that validates it on load; `framework-json-has-schema` enforces it and `layout.ts` becomes `layout.schema.ts`. Leaving framework JSON unregulated was discarded. @by:person
- What crosses modules (floor's `buildingWorkOrders`, planning's `assess` and `recordFeedback`, maintenance's `doctor`, engineering's `products`) and the SDK the schema rules import are built in `factory/plant.ts`, outside the modules, and reach the controllers as named plant services that `BaseController.register(services)` stores once and `BaseController.plant<T>(name)` reads. A controller importing another module was discarded: `modules-are-isolated` holds. @by:person

## Open questions

## Architecture decisions

### Decision: controllers-only-translate · A controller returns a result; one transport file speaks the transport

@adds @area:product @topic:framework @applies:framework @enforced:controller-returns-a-result,controller-holds-no-wiring,transport-translates-results @by:person

A controller SHALL receive a plain request, compose its module from its classes and return a `ControllerResult`. Exactly one file per transport SHALL read the transport into requests and turn results into its answers, mapping each failure kind to its exit code or status.

**Why** Ports, module-level wiring and composition files around every controller added glue the person's Lambda backends never needed, and spread transport details over every context (capture 20261129-120647).

**Alternatives** Keep ports so controllers can be tested with fakes: discarded, because acceptance tests already run through the use cases with in-memory adapters.

**Consequences** A controller test goes through the router or calls the static method with a request. A new transport adds one file to `shared/framework/router`.

## Procedures

## Screens

## Phases

### Phase 1: The rules and the scaffolds

**Seams**

```ts
// factory/shared/framework/router/controller-result.ts
export type FailureKind = "refused" | "invalid" | "broken";
export type ControllerResult<Data = unknown> = { data?: Data; lines?: string[]; warnings?: string[]; failure?: { kind: FailureKind; message: string } };
// factory/shared/framework/router/index.ts
export type CliRequest = { command: string; args: string[]; input: Record<string, unknown>; workingDirectory: string; projectDirectory?: string };
// schemas/shared/frameworks/backend/controllers.rules.ts
{ id: "controller-returns-a-result" } { id: "controller-holds-no-wiring" }
// schemas/shared/frameworks/backend/handlers.rules.ts
{ id: "transport-translates-results" }
```

**Tests**

- The generated `controllers` and `handlers` suites run `controller-writes-terminal`, `controller-returns-exit-code`, `controller-reads-environment`, `controller-declares-ports`, `controller-mutable-wiring` and `handler-maps-exit-code`, and both references keep every rule.

- [x] cli-framework: write `controller-returns-a-result` in `schemas/shared/frameworks/backend/controllers.rules.ts`: a controller file imports no terminal or `Io`, reads no `process.`, and no static method is typed to return `number`
- [x] cli-framework: write the case `controller-writes-terminal` under `## controller-returns-a-result` in `schemas/shared/frameworks/backend/controllers.examples.md`, whose `expect` block says the rule flags it
- [x] cli-framework: write the case `controller-returns-exit-code` under `## controller-returns-a-result` in `schemas/shared/frameworks/backend/controllers.examples.md`, whose `expect` block says the rule flags it
- [x] cli-framework: write the case `controller-reads-environment` under `## controller-returns-a-result` in `schemas/shared/frameworks/backend/controllers.examples.md`, whose `expect` block says the rule flags it
- [x] cli-framework: write `controller-holds-no-wiring` in `controllers.rules.ts`: a controller file declares no exported `…Ports` type, no top-level `let` and no exported `configure…` function
- [x] cli-framework: write the case `controller-declares-ports` under `## controller-holds-no-wiring` in `schemas/shared/frameworks/backend/controllers.examples.md`, whose `expect` block says the rule flags it
- [x] cli-framework: write the case `controller-mutable-wiring` under `## controller-holds-no-wiring` in `schemas/shared/frameworks/backend/controllers.examples.md`, whose `expect` block says the rule flags it
- [x] cli-framework: write `transport-translates-results` in `schemas/shared/frameworks/backend/handlers.rules.ts`: only `shared/framework/router/<transport>.ts` names a `FailureKind` next to a number or status
- [x] cli-framework: write the case `handler-maps-exit-code` under `## transport-translates-results` in `schemas/shared/frameworks/backend/handlers.examples.md`, whose `expect` block says the rule flags it
- [x] cli-framework: make the reference controller in `schemas/shared/frameworks/backend/controllers.examples.md` take a request and return a `ControllerResult`
- [x] cli-framework: add to `schemas/shared/frameworks/backend/controllers.examples.md` the `ejs` scaffold whose destination is src/shared/framework/router/controller-result.ts
- [x] cli-framework: add to `schemas/shared/frameworks/backend/handlers.examples.md` the `ejs` scaffold whose destination is src/shared/framework/router/cli.ts
- [x] cli-framework: add to `schemas/clean-cli/workstreams/cli-framework/SKILL.md` the pattern in two sentences: a controller takes a request and returns a `ControllerResult`, and one transport file turns it into output and an exit code, as Express turns a controller's answer into HTTP
- [x] cli-framework: teach the same in `schemas/clean-lambda/workstreams/lambda-framework/SKILL.md`, naming shared/framework/router/lambda.ts as its transport file
- [x] cli-framework: regenerate `schemas/clean-cli/workstreams/cli-framework/controllers.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the new controller cases
- [x] cli-framework: verify the phase: run `pnpm run test -- schemas/shared/frameworks schemas/clean-cli schemas/clean-lambda`; it exits 0

### Phase 2: The CLI transport file

**Seams**

```ts
// factory/shared/framework/router/cli.ts
export const runCli: (given: string[], own: Commands, host: CliHost) => Promise<number>; // unchanged signature
export const answer: (result: ControllerResult, host: CliHost) => number; // prints lines and warnings, maps failure.kind
export const requestOf: (command: string, args: string[], host: CliHost) => Promise<CliRequest>;
```

**Tests**

- `test/schemas/cli.test.ts`: `answer` prints `lines` to standard output and `warnings` and `failure.message` to standard error, and returns 0, 2, 2 and 1 for no failure, `refused`, `invalid` and `broken`. `requestOf` parses piped JSON into `input`, gives `{}` with no input, and reads `CLAUDE_PROJECT_DIR` into `projectDirectory`.

- [x] cli-framework: write `factory/shared/framework/router/controller-result.ts` with `FailureKind` and `ControllerResult`
- [x] cli-framework: extend `CliRequest` in `factory/shared/framework/router/index.ts` with `input`, `workingDirectory` and `projectDirectory`
- [x] cli-framework: write `requestOf(command, args, host)` in `factory/shared/framework/router/cli.ts`, returning a `CliRequest` whose `input` is the parsed piped JSON or `{}`
- [x] cli-framework: remove from `factory/shared/framework/hook-input.ts` the reading of standard input that `requestOf` now does; afterwards `pnpm run typecheck` passes
- [x] cli-framework: write `answer` in `factory/shared/framework/router/cli.ts`, printing `lines` and `warnings`, and returning 0 with no failure, 2 for `refused` or `invalid`, and 1 for `broken`
- [x] cli-framework: make the `Router` in `index.ts` pass the whole `CliRequest` to the controller and return its `ControllerResult`
- [x] cli-framework: make `runCli` build the request with `requestOf` and return `answer(result, host)`
- [x] cli-framework: add to `test/schemas/cli.test.ts` one case per exit code `answer` returns: 0, 2, 2 and 1
- [x] cli-framework: add to `test/schemas/cli.test.ts` the three cases of `requestOf`: piped JSON, no input, and `CLAUDE_PROJECT_DIR`
- [x] cli-framework: verify the phase: run `pnpm run test -- test/schemas/cli.test.ts`; it exits 0

### Phase 3: Every controller composes and returns

**Seams**

```ts
// factory/shared/framework/router/index.ts
export abstract class BaseController {
  protected static projectRoot(request: CliRequest): string;
}
// e.g. factory/change-control/framework/controllers/change-control.controller.ts
static authorizeWrite(request: CliRequest): Promise<ControllerResult<{ refusals: string[] }>>;
```

**Tests**

- `test/schemas/change-control-controller.test.ts` and the other controller tests call each method with a `CliRequest` and assert on the `ControllerResult`.
- The acceptance suites keep passing unchanged: they enter through the use cases.

- [x] cli-framework: add the protected static `projectRoot(request)` to `BaseController` in `factory/shared/framework/router/index.ts`, returning the project root `ChangeControlController` computes today
- [x] cli-framework: add the static `register(services)` to `BaseController` in `factory/shared/framework/router/index.ts`, storing the plant services once
- [x] cli-framework: add the protected static `plant(name)` to `BaseController` in `factory/shared/framework/router/index.ts`, returning the registered plant service of that name
- [x] cli-framework: write the private static `configuration` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: write the private static `released` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: write the private static `hookInput` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: write the private static `filesOf` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: write the private static `projectOf` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: write the private static `workingDirectory` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: write the private static `projectDirectory` of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`, built as `factory/change-control/framework/change-control.composition.ts` builds that port today
- [x] cli-framework: make `ChangeControlController.authorizeWrite` in `factory/change-control/framework/controllers/change-control.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `ChangeControlController` in `factory/change-control/framework/controllers/change-control.controller.ts`
- [x] cli-framework: delete `factory/change-control/framework/change-control.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/change-control/framework/handlers/change-control.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `initialize` of `AuditController` in `factory/audit/framework/controllers/audit.controller.ts`, built as `factory/audit/framework/audit.composition.ts` builds that port today
- [x] cli-framework: write the private static `records` of `AuditController` in `factory/audit/framework/controllers/audit.controller.ts`, built as `factory/audit/framework/audit.composition.ts` builds that port today
- [x] cli-framework: make `AuditController.review` in `factory/audit/framework/controllers/audit.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `AuditController` in `factory/audit/framework/controllers/audit.controller.ts`
- [x] modules: register in `factory/plant.ts` the plant service `judgements` that `factory/audit/framework/audit.composition.ts` returned
- [x] cli-framework: delete `factory/audit/framework/audit.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/audit/framework/handlers/audit.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `catalog` of `EngineeringController` in `factory/engineering/framework/controllers/engineering.controller.ts`, built as `factory/engineering/framework/engineering.composition.ts` builds that port today
- [x] cli-framework: write the private static `installedSchemas` of `EngineeringController` in `factory/engineering/framework/controllers/engineering.controller.ts`, built as `factory/engineering/framework/engineering.composition.ts` builds that port today
- [x] cli-framework: write the private static `listProducts` of `EngineeringController` in `factory/engineering/framework/controllers/engineering.controller.ts`, built as `factory/engineering/framework/engineering.composition.ts` builds that port today
- [x] cli-framework: write the private static `prepareLine` of `EngineeringController` in `factory/engineering/framework/controllers/engineering.controller.ts`, built as `factory/engineering/framework/engineering.composition.ts` builds that port today
- [x] cli-framework: make `EngineeringController.schemas` in `factory/engineering/framework/controllers/engineering.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `EngineeringController.prepare` in `factory/engineering/framework/controllers/engineering.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `EngineeringController` in `factory/engineering/framework/controllers/engineering.controller.ts`
- [x] modules: register in `factory/plant.ts` the plant service `graph` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `schema` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `products` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `project` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `schemaYaml` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `sdkLoadSchema` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `listProducts` that `factory/engineering/framework/engineering.composition.ts` returned
- [x] cli-framework: delete `factory/engineering/framework/engineering.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/engineering/framework/handlers/engineering.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `process` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `files` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `runner` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `starting` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `orders` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `validate` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `builds` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `findings` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `preparation` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `activeChanges` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: write the private static `productOf` of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`, built as `factory/floor/framework/floor.composition.ts` builds that port today
- [x] cli-framework: make `FloorController.buildingWorkOrders` in `factory/floor/framework/controllers/floor.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `FloorController.archiveOrder` in `factory/floor/framework/controllers/floor.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `FloorController.releasedWorkOrders` in `factory/floor/framework/controllers/floor.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `FloorController.handoff` in `factory/floor/framework/controllers/floor.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `FloorController.implement` in `factory/floor/framework/controllers/floor.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `FloorController` in `factory/floor/framework/controllers/floor.controller.ts`
- [x] modules: register in `factory/plant.ts` the plant service `buildingWorkOrders` that `factory/floor/framework/floor.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `archiveOrder` that `factory/floor/framework/floor.composition.ts` returned
- [x] cli-framework: delete `factory/floor/framework/floor.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/floor/framework/handlers/floor.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `workOrders` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `drawingProjection` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `initialize` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `line` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `drawings` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `gauges` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `lint` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `recordedLedger` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `installedLedger` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `recordRules` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `deterministicIds` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `brokenBy` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `activeChanges` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `loadProcess` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `raiseFeedback` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: write the private static `hold` of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`, built as `factory/inspection/framework/inspection.composition.ts` builds that port today
- [x] cli-framework: make `InspectionController.projectDrawings` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.generate` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.test` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.check` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.rules` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.verify` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.inspect` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `InspectionController.gate` in `factory/inspection/framework/controllers/inspection.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `InspectionController` in `factory/inspection/framework/controllers/inspection.controller.ts`
- [x] modules: register in `factory/plant.ts` the plant service `projectDrawings` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `readEvidence` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `digestOf` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `writeEvidence` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `exampleFile` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `examples` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `expectFile` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `rules` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `test` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `judgementCases` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `sdkArchitecture` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `sdkExampleArchitecture` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `sdkExamples` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `sdkExpectations` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `sdkRuleIds` that `factory/inspection/framework/inspection.composition.ts` returned
- [x] cli-framework: delete `factory/inspection/framework/inspection.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/inspection/framework/handlers/inspection.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `equipment` of `MaintenanceController` in `factory/maintenance/framework/controllers/maintenance.controller.ts`, built as `factory/maintenance/framework/maintenance.composition.ts` builds that port today
- [x] cli-framework: write the private static `missingPackage` of `MaintenanceController` in `factory/maintenance/framework/controllers/maintenance.controller.ts`, built as `factory/maintenance/framework/maintenance.composition.ts` builds that port today
- [x] cli-framework: make `MaintenanceController.findSuspectProcedures` in `factory/maintenance/framework/controllers/maintenance.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `MaintenanceController.doctor` in `factory/maintenance/framework/controllers/maintenance.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `MaintenanceController` in `factory/maintenance/framework/controllers/maintenance.controller.ts`
- [x] modules: register in `factory/plant.ts` the plant service `doctor` that `factory/maintenance/framework/maintenance.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `installed` that `factory/maintenance/framework/maintenance.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `suspects` that `factory/maintenance/framework/maintenance.composition.ts` returned
- [x] cli-framework: delete `factory/maintenance/framework/maintenance.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/maintenance/framework/handlers/maintenance.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `documents` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `reading` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `decisions` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `schemaNames` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `loadProcess` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `sources` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `activeChanges` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `schemaOf` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `localPath` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: write the private static `raised` of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`, built as `factory/planning/framework/planning.composition.ts` builds that port today
- [x] cli-framework: make `PlanningController.recordFeedback` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `PlanningController.assess` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `PlanningController.reading` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `PlanningController.feedback` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `PlanningController.validate` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `PlanningController.listFeedback` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: make `PlanningController.reviewerRepair` in `factory/planning/framework/controllers/planning.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`
- [x] modules: register in `factory/plant.ts` the plant service `assess` that `factory/planning/framework/planning.composition.ts` returned
- [x] modules: register in `factory/plant.ts` the plant service `recordFeedback` that `factory/planning/framework/planning.composition.ts` returned
- [x] cli-framework: delete `factory/planning/framework/planning.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/planning/framework/handlers/planning.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] cli-framework: write the private static `documents` of `StandardizationController` in `factory/standardization/framework/controllers/standardization.controller.ts`, built as `factory/standardization/framework/standardization.composition.ts` builds that port today
- [x] cli-framework: write the private static `checkAfterArchive` of `StandardizationController` in `factory/standardization/framework/controllers/standardization.controller.ts`, built as `factory/standardization/framework/standardization.composition.ts` builds that port today
- [x] cli-framework: make `StandardizationController.archive` in `factory/standardization/framework/controllers/standardization.controller.ts` take a `CliRequest` and return a `ControllerResult`
- [x] cli-framework: delete the `wiring`, the ports type and the `configure` function of `StandardizationController` in `factory/standardization/framework/controllers/standardization.controller.ts`
- [x] cli-framework: delete `factory/standardization/framework/standardization.composition.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: type the router of `factory/standardization/framework/handlers/standardization.handler.ts` as `Router<CliSource, CliRequest, ControllerResult>`
- [x] modules: change `HandlerModule` in `factory/main.ts` so `handler(request)` returns `ControllerResult`
- [x] modules: point each type of `factory/plant-types.ts` at the plant services instead of a composition file
- [x] cli-framework: make `test/schemas/change-control-controller.test.ts` call `authorizeWrite` with a `CliRequest` and assert on its `ControllerResult`
- [x] cli-framework: change each call of a controller method under `test/schemas/` to pass a `CliRequest`; afterwards `pnpm run typecheck` passes
- [x] modules: verify the phase: run `pnpm run check`; it exits 0

### Phase 4: Framework configuration carries its schema

**Seams**

```ts
// factory/change-control/framework/layout.schema.ts (renamed from layout.ts)
export const LayoutSchema: z.ZodArray<…>;
export type LayoutParams = z.infer<typeof LayoutSchema>;
// schemas/shared/frameworks/backend/controllers.rules.ts
{ id: "framework-json-has-schema" }
```

**Tests**

- The generated `controllers` suite runs `framework-json-without-schema`.

- [x] cli-framework: write `framework-json-has-schema` in `controllers.rules.ts`: every .json under a module's framework folder has a `<name>.schema.ts` beside it that parses it
- [x] cli-framework: write the case `framework-json-without-schema` in `controllers.examples.md`
- [x] cli-framework: rename factory/change-control/framework/layout.ts to `factory/change-control/framework/layout.schema.ts`, holding `LayoutSchema`
- [x] cli-framework: parse layout.json with `LayoutSchema` in the loader of `factory/change-control/framework/layout.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] cli-framework: teach the rule in `schemas/clean-cli/workstreams/cli-framework/SKILL.md`
- [x] modules: verify the phase: run `pnpm run check`; it exits 0

## Feedback

- **the person**: Edgar decided on 2026-11-30: each controller composes its own module with new from the request; what crosses modules (floor's buildingWorkOrders, planning's assess and recordFeedback, maintenance's doctor, engineering's products) and the SDK the schema rules import are built in factory/plant.ts, outside the modules, and reach the controllers as named plant services that BaseController registers once and reads with a protected static helper; no controller holds let wiring or a configure function. The composition files disappear. Edgar also chose, as for the earlier changes, to split the refused tasks into one task per file, object or command.
- **the implement phase**: factory expect knows no controllers or handlers layer: the backend frameworks hold no rubric and no scores file, so the two tasks that refreshed them are dropped. No phase undone.
- The router's reference and scaffold moved from `src/shared/framework/router.ts` to `src/shared/framework/router/index.ts`, so the new scaffolds `router/controller-result.ts` and `router/cli.ts` sit beside it in one folder, as in the factory; imports of `shared/framework/router` resolve the same.

- **the implement phase**: The agent chose to read stdin only for routes declaring `input: true` (`write authorize` and `stage hold`). Reading from an open pipe for every command can block commands that do not use it. `stage hold` moved its hook input to `CliRequest` in Phase 2 so that removing `hookInput` leaves the tree type-correct. The legacy numeric handlers keep their exit codes while Phase 3 migrates them.

- **the implement phase**: Previous exit codes 3 and 4 become `FailureKind.broken` and exit 1. The private reading adapter builder is named `readingAdapter` alongside the public `reading(request)` command. The transport scaffold opts in to reading stdin, as the factory does. The short-loop suite reached all 119 test files, so the controller work ran type checks across successive migrations and shared the changed-test pass across the related tasks.

- **the implement phase**: The approved framework JSON example is in the controllers delta so the generator runs it in both backend workstreams. The write-boundary integration test also validates the published layout and rejects an area without paths.

- **the verify phase**: The first review reported 44 warnings. The source spans of 42 match `origin/main` verbatim, including the equipment adapter blocks at shifted line numbers. They belong to existing domain, application, adapter and saga code outside this migration. The two S24 warnings in `InspectionController` cover the contiguous fields of the verification summary (lines 136–143) and the construction of one final inspection adapter and its snapshot (lines 338–377). Each is one unit of composition or formatting. The deterministic `code-breathes` check passes.
- **the verify phase**: All 20 scenarios passed and every check passed. Seven task proofs remain disputed. Phase 1 names two destinations rendered from EJS, the transport path mentioned in the Lambda skill, and a shared test path although the generator writes the `controllers.feature.test.ts` suites to the CLI and Lambda workstreams. Phase 4 names the `.json` extension and the generic `framework/` location, the source of the Git-detected layout rename, and the JSON input whose loader changed. The approved task text still needs a proof decision.
- **the verify phase**: Seven ticked tasks named in backticks what is no file of this repository on the branch: two scaffold destinations, the illustrative lambda transport, the .json extension and the framework folder, the source of the layout rename and the layout.json the loader reads, and a generated suite whose real path is under the cli-framework workstream. Those names are now written without backticks, or with their real path. No phase undone.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
