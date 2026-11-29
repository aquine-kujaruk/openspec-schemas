---
name: controllers-only-translate
description: Controllers compose their module directly and return a result; one CLI file reads the transport and turns results into output and exit codes, so ports, wiring and composition files go.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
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

- [ ] cli-framework: write `controller-returns-a-result` in `schemas/shared/frameworks/backend/controllers.rules.ts`: a controller file imports no terminal or `Io`, reads no `process.`, and no static method is typed to return `number`
- [ ] cli-framework: write the cases `controller-writes-terminal`, `controller-returns-exit-code` and `controller-reads-environment` in `controllers.examples.md`
- [ ] cli-framework: write `controller-holds-no-wiring` in `controllers.rules.ts`: a controller file declares no exported `…Ports` type, no top-level `let` and no exported `configure…` function
- [ ] cli-framework: write the cases `controller-declares-ports` and `controller-mutable-wiring` in `controllers.examples.md`
- [ ] cli-framework: write `transport-translates-results` in `schemas/shared/frameworks/backend/handlers.rules.ts`: only `shared/framework/router/<transport>.ts` names a `FailureKind` next to a number or status
- [ ] cli-framework: write the case `handler-maps-exit-code` in `handlers.examples.md`
- [ ] cli-framework: update the reference controller in `controllers.examples.md` to return a `ControllerResult`, and add `ejs` scaffolds for `src/shared/framework/router/controller-result.ts` and `src/shared/framework/router/cli.ts`
- [ ] cli-framework: teach the pattern in `schemas/clean-cli/workstreams/cli-framework/SKILL.md`: request in, `ControllerResult` out, one transport file, with the Express analogy in one sentence
- [ ] cli-framework: teach the same in `schemas/clean-lambda/workstreams/lambda-framework/SKILL.md`, naming `shared/framework/router/lambda.ts` as its transport file
- [ ] cli-framework: run `pnpm run factory:dev gauge make`, `pnpm run factory:dev expect controllers` and `expect handlers`, and read the recorded diff
- [ ] cli-framework: verify the phase: `pnpm run test -- schemas/shared/frameworks schemas/clean-cli schemas/clean-lambda`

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

- [ ] cli-framework: write `factory/shared/framework/router/controller-result.ts` with `FailureKind` and `ControllerResult`
- [ ] cli-framework: extend `CliRequest` in `factory/shared/framework/router/index.ts` with `input`, `workingDirectory` and `projectDirectory`
- [ ] cli-framework: write `requestOf` in `cli.ts`, moving there the reading of standard input from `factory/shared/framework/hook-input.ts`, of the working directory, and of `CLAUDE_PROJECT_DIR`
- [ ] cli-framework: write `answer` in `cli.ts`, the only place mapping a `FailureKind` to an exit code
- [ ] cli-framework: make the `Router` in `index.ts` pass the whole `CliRequest` to the controller and return its `ControllerResult`
- [ ] cli-framework: make `runCli` build the request with `requestOf` and return `answer(result, host)`
- [ ] cli-framework: add the `cli.test.ts` cases under **Tests**
- [ ] cli-framework: verify the phase: `pnpm run test -- test/schemas/cli.test.ts`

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

- [ ] cli-framework: write `BaseController.projectRoot(request)` in `index.ts` from the logic `ChangeControlController` holds today
- [ ] cli-framework: rewrite `ChangeControlController` to compose `WriteBoundaryAdapter`, `WriteBoundaryRepositoryImplementation`, `AuthorizeWriteUseCase` and `AuthorizeWriteSaga` from the request and return refusals as `warnings` with `failure.kind: "refused"`; delete `ChangeControlPorts` and `configureChangeControlController`
- [ ] cli-framework: delete `factory/change-control/framework/change-control.composition.ts`, moving what is left into the controller
- [ ] cli-framework: rewrite `AuditController` the same way and delete `factory/audit/framework/audit.composition.ts`
- [ ] cli-framework: rewrite `EngineeringController` the same way and delete `factory/engineering/framework/engineering.composition.ts`
- [ ] cli-framework: rewrite `FloorController` the same way and delete `factory/floor/framework/floor.composition.ts`
- [ ] cli-framework: rewrite `InspectionController` the same way, deleting `InspectionPorts`, and delete `factory/inspection/framework/inspection.composition.ts`
- [ ] cli-framework: rewrite `MaintenanceController` the same way and delete `factory/maintenance/framework/maintenance.composition.ts`
- [ ] cli-framework: rewrite `PlanningController` the same way and delete `factory/planning/framework/planning.composition.ts`
- [ ] cli-framework: rewrite `StandardizationController` the same way and delete `factory/standardization/framework/standardization.composition.ts`
- [ ] cli-framework: change each `<module>.handler.ts` to type its router as `Router<CliSource, CliRequest, ControllerResult>`
- [ ] modules: update `factory/main.ts` so its handler modules return `ControllerResult`
- [ ] cli-framework: update the controller tests under `test/schemas/` to the new signatures
- [ ] modules: verify the phase: `pnpm run check`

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

- [ ] cli-framework: write `framework-json-has-schema` in `controllers.rules.ts`: every `.json` under a module's `framework/` has a `<name>.schema.ts` beside it that parses it
- [ ] cli-framework: write the case `framework-json-without-schema` in `controllers.examples.md`
- [ ] cli-framework: rename `factory/change-control/framework/layout.ts` to `layout.schema.ts`, holding `LayoutSchema` and the loader that parses `layout.json`
- [ ] cli-framework: teach the rule in `schemas/clean-cli/workstreams/cli-framework/SKILL.md`
- [ ] modules: verify the phase: `pnpm run check`

## Feedback

- `factory-runs-on-its-last-release`, 2026-11-29: Edgar approved this plan on 2026-11-29. `approved_at` is held back until release 1.0.1 is installed, because release 1.0.0 generates tests from every ready change and its completion gate held the first change to this change's scenarios. Restore `approved_at: 2026-11-29` when this change starts.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
