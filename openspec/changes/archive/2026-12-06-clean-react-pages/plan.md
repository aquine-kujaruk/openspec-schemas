---
name: clean-react-pages
description: A clean-react plan cuts the frontend by its page map, each workstream proves itself apart, and verify walks every action of the real local app.
created_at: 2026-12-06
created_by: Edgar
approved_at: 2026-12-06
schema: spec-plan
---

# Cut a web product by its pages and prove each workstream apart

## Goal

A plan of a `clean-react` change that creates or renames modules asks the person the page map and cuts one module per family of views over the same data, with the shell, the router and the notices in `shared`. Each workstream proves itself before verify joins them: `react-framework` tests every page in each of its failure states over in-memory adapters whose operations a test can switch to fail, `adapters` tests every HTTP adapter against the real API, and the core keeps its acceptance tests. Verify does not let a web change through until every action of the app has been walked in the real local app.

## Findings

- The person decided in the design session of 2026-12-06, decision 14 (`@by:person`), that the schema should ask a web plan for the page map, cut modules per view family, and prove each workstream on its own before combining them. `react-framework` proves the pages failing over in-memory adapters with a failure switch. `adapters` proves the HTTP adapters with a contract test against the real API. The core proves itself with its acceptance tests. Verify requires the local walk. Decision 11 asks for "a walk of every action in the local app with existing data" before delivering a web change. Decision 13 says what shared holds: sidebar, quick actions, notices and router. Source: hash-out synthesis `hash-out-2026-12-06.md`, read 2026-12-06.
- Agent decisions of the same session: the in-memory e2e adapters accept a per-operation failure switch that the test sets with `addInitScript`. The web↔API contract tests compose the real API in-process and seed it through its routes. Source: same synthesis, 2026-12-06.
- `@e2e-dev/web` 0.15.4 is the version `factory gauge run e2e` pins (`gauge-run.adapter.ts`). It exposes `browser.addInitScript(script, arg)`, which "adds a script every document runs before the page's own, from the next navigation on", and the overload takes a function with one JSON argument. Source: `node_modules/@e2e-dev/web/dist/browser.d.ts` in the mau checkout, 2026-12-06.
- The clean-react plan instruction comes from `planInstruction(PHASES)` of `schemas/spec-plan/schema.ts`. Its paragraph on domain discovery asks every schema for the events, commands, concepts and bounded contexts, and nothing asks a web plan for its pages. Source: `schemas/spec-plan/schema.ts`, `schemas/clean-react/schema.ts`, 2026-12-06.
- The adapters skill says "No product tests for now … Contract tests against the real services … are a later decision; when they come, they belong here." Source: `schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md`, 2026-12-06.
- `integration-test-targets-repository-implementation` accepts only `test/integration/<module>/<x>-repository.test.ts`, so today a contract test under the integration root breaks it. `factory gauge run integration` runs every `**/*.test.ts` under that root. Source: `integration.rules.ts`, `gauge-run.adapter.ts`, 2026-12-06.
- The reference instance module of `framework.examples.md` picks the in-memory adapter on `import.meta.env.DEV`. On that rule, the dev server would never reach the real API, so a walk on it would not exercise the real app. Source: `schemas/clean-react/workstreams/react-framework/framework.examples.md`, 2026-12-06.
- The core's example rules run under the repository's own configuration (`exampleArchitecture`, platform `node`), so a lint rule limited to web products cannot show its counterexample from the adapters layer. Source: `adapters.feature.steps.ts`, `catalog.adapter.ts`, 2026-12-06.
- Validation already knows the schema's spike workstream (`c.spike`) and the consolidated procedures (`c.consolidated.procedures`). Source: `schemas/spec-plan/validators/standard/validator.ts`, 2026-12-06.
- Pending items from mau (`mau/AGENTS.md`, "Pending in openspec-schemas", read 2026-12-06), checked against 2.6.0:
  - The `react-framework` skill still says `pnpm exec factory line check --workstream react` on its Check line (`SKILL.md`, line 83). The registered workstream is `react-framework`. This change fixes it.
  - The `modulePackages` discrepancy does not apply to `clean-react` in 2.6.0. Its defaults set `modulePackages: true`, and `catalog.adapter.ts` resolves each product over its schema's defaults (`resolveConfig(defaults, shared, own)`). The note came from a `clean-backend` product on 2.0.1. Nothing to fold in.
  - `e2e` resolving from the repository root is intended. `docs/products.md` says the end-to-end folder stays at the root and is shared by every product. Not folded in.
  - The `history` false positive of the clean-react environment rule comes from `restrictedGlobals`/`forbiddenCalls` in `factory/` (factory side), and it is unrelated to pages. Not folded in.
- `openspec/specs/implementer/spec.md` still names the React workstream `react` in its topology and ownership tables. That spec belongs to the factory side, so it is left as is.
- The GitHub access `github-personal` answered `aquine-kujaruk` (`gh api user --jq .login`, 2026-12-06). The targeted suites `integration.feature.test.ts`, `plan-validation.feature.test.ts` and `test/schemas/flow` passed 168 tests (`pnpm exec vitest run …`, 2026-12-06).

## Decisions

- Open the change with `spec-plan`, the schema of every change to `schemas/` (precedent `scope-react-view-review`). Discarded: `clean-backend`, which builds `factory/`. @by:agent
- This change touches the schemas side only (`schemas/`, `test/schemas`, `docs/`), so each phase closes with `pnpm run check:schemas` and verify runs the full `pnpm run check`. @by:agent
- `planInstruction` takes the discovery paragraph as a second argument, and `clean-react` passes its page-map paragraph. Discarded: a second discovery paragraph appended to clean-react's phases text, which would leave the plan asking for both kinds of discovery. @by:agent
- A module of a web product is a family of views over the same data, and its name says what those views show. The shell (navigation, quick actions), the router and the notices live in `shared`. The page map goes under Decisions, and each family agreed with the person is a module tagged `@by:person`. Discarded: event-storming questions for a frontend, which cut one module for the whole app. @by:person
- The walk covers every action of the whole app, as decision 11 asks. Each web change carries the product's procedure of topic `local-walk` (`@adds` on the first one, `@modifies` after), adding or changing the actions of its screens, and verify carries out the whole procedure on the real local app. Discarded: walking only the pages the change touches, which the person did not ask for. @by:person
- Validation enforces the walk with a rule, `screens-walked`: a plan that lists screens must carry a procedure tagged `@topic:local-walk` whose `@env` includes `local`. Verify already executes every `local` procedure of the plan and records its outcome, so the walk's verdict reaches the evidence without a factory change. Discarded: a new verify flag, which would touch `factory/` and split the change in two. @by:agent
- A contract test lives under the integration root at `test/integration/<module>/<x>-adapter.test.ts`, next to the adapter `<x>.adapter.ts` it proves, so `factory gauge run integration` runs it with no new test kind. A new rule in the integration layer, `contract-test-targets-adapter`, checks that path. `integration-test-targets-repository-implementation` leaves those files out. Discarded: a new `contract` test root, which needs `factory/` changes. Also discarded: a lint rule in the adapters layer limited to web products, whose counterexample the core's examples cannot run under the repository's `node` platform. The plan instruction and the adapters skill ask for one contract test per HTTP adapter instead. @by:agent
- The in-memory adapter of a web product takes the set of its operations that fail. The adapter instance module builds it, in mode `e2e`, from `globalThis.failingOperations`, which the end-to-end test sets with `browser.addInitScript` before the page loads. The instance module picks the in-memory adapter on `import.meta.env.MODE === "e2e"`, never on `DEV`, so the dev server reaches the real API that the walk needs. @by:agent
- The failure tests of a page are written in the phase that replaces its stubs, at `test/e2e/<module>/<page>.failures.e2e.ts`, one test per operation the page calls. A stub has no failure path, and the in-memory adapters exist only once the core's seams are built. Each screen of the plan lists, after its journeys, what the page shows when each of its operations fails, and its spike paints those states. @by:agent
- Fold in only the `--workstream react` fix from mau's pending list. Findings give the reason each other item is left out. @by:agent
- When the plan instruction, the plan skill and the implement flow change, `docs/flow.md` changes with them, so that a reader of the docs sees the same flow. @by:agent
- The pull request merges once `pnpm run check` passes, as the delivery runbook does by default, with no review by the person first. Discarded: leaving it open for the person. The person's standing rule is that an archived change of this repository merges to `main` without asking. @by:agent

## Open questions

None.

## Architecture decisions

### Decision: web-modules-are-view-families · A web product is cut into one module per family of views

@adds @area:product @topic:modules @applies:schemas,phases @enforced:plan-instruction,plan-skill @by:person

A plan of a web product that creates, adds or renames modules SHALL first ask the person for the page map: the pages, what each one shows and lets the person do, and which pages show the same data. Each module SHALL be one family of views over the same data, named after what those views show. The shell, the router and the notices SHALL live in `shared`. The plan SHALL NOT cut one module for the whole app.

**Why** One module for the whole app grew into a single overview call and one controller that every page shared, so a failure in one section broke every page. A frontend's natural seam is the data its views share, not the events of a backend process.

**Alternatives** The light domain discovery of the backend (events, commands, concepts, contexts) was discarded for a frontend: its questions do not map to pages, and the plans that used it ended up with one module.

**Consequences** A web plan's discovery asks different questions from a backend's. A page that reads data of two families reaches the second through its own module's adapters or through `shared`, never by importing another module.

### Decision: web-proves-each-workstream-apart · Each workstream of a web change proves itself before verify joins them

@adds @area:product @topic:flow @applies:schemas,phases @enforced:screens-walked,contract-test-targets-adapter,verify-skill @by:person

In a web change, `react-framework` SHALL test every page in each of its failure states over the in-memory adapters, with each operation switchable to fail by the end-to-end test. `adapters` SHALL test every HTTP adapter against the real API, composed in-process when the repository holds it. The core SHALL keep its acceptance tests. Before delivery, verify SHALL walk every action of the app in the real local app, against the local API and the data it already holds.

**Why** Stubs and in-memory adapters passed while the real app failed: the joins between the screens, the adapters and the API were proven by nothing until someone opened the app.

**Alternatives** Was discarded: end-to-end tests against the real API, which are slow, flaky and depend on data. So was a walk limited to the pages a change touches, which the person did not ask for.

**Consequences** Every web change writes failure tests and contract tests and updates the walk procedure. Verify of a web change needs the API and its local data running, and the walk grows with the app.

## Procedures

## Screens

## Phases

### Phase 1: A web plan asks the page map and carries the walk

**Proves** flow/plan, flow/plan-validation

This phase changes what the planner reads and what validation enforces. The discovery paragraph becomes an argument of `planInstruction`, so that `clean-react` swaps the backend's event questions for the page map. Clean-react's phases text gains the proof paragraph: the contract tests, the failure tests and the walk procedure the plan must hold. The shared plan skill points to both. Validation gains `screens-walked`. These are the seams the tasks build against:

```ts
// schemas/spec-plan/schema.ts
export const DISCOVERY: string; // the current paragraph, unchanged
export const planInstruction = (phases = PHASES, discovery = DISCOVERY): string;

// schemas/clean-react/schema.ts
const PAGES: string;  // page-map discovery, starts "When a change creates a product's modules"
const PROOF: string;  // proof paragraph, appended to PHASES
planInstruction(`${PHASES}\n\n${PROOF}`, PAGES);
```

Start with the instruction, since the tests and the skill quote it. Extract the discovery paragraph into an exported `DISCOVERY` and give `planInstruction` a second parameter that defaults to it. Every other schema keeps exactly the text it has today.

- [x] Add the `discovery` parameter and the exported `DISCOVERY` constant to `planInstruction` in `schemas/spec-plan/schema.ts`; the instruction of `spec-plan` and `clean-backend` stays identical.

Then write clean-react's two paragraphs. `PAGES` keeps the discovery's trigger and its last sentence ("A change that only works inside standing modules runs no discovery."). It asks one question at a time: what pages the product has, what each shows and lets the person do, and which pages show the same data. Each family of views over the same data is a module named after what it shows, never after a layer. The shell with its navigation, the router and the notices live in `shared`. The page map goes under Decisions, and each agreed family is a module tagged `@by:person`. Never cut one module for the whole app. `PROOF` says: the core keeps its acceptance tests. Write one `adapters` task per HTTP adapter the change adds or changes, for its contract test at `test/integration/<module>/<x>-adapter.test.ts`, which runs the adapter against the real API (composed in-process when the repository holds it, otherwise started locally), seeds the API through its routes, parses every operation's records and checks every failure maps to its domain exception. Each in-memory adapter takes the operations that fail. In the phase that replaces the stubs, write one `react-framework` task per page for `test/e2e/<module>/<page>.failures.e2e.ts`, one test per operation the page calls, which switches that operation to fail before the page loads and checks the state the screen lists. Each screen lists, after its journeys, what its page shows when each operation fails, and its spike paints it. Every change that lists screens carries the product's procedure `@purpose:operate @topic:local-walk @env:local` (`@adds` on the first web change, `@modifies` after), whose steps are every action of every page of the app with the result each leaves; verify carries it out on the real local app. The two paragraphs may be written in parallel with the next task, after the first one.

- [x] Write the `PAGES` paragraph in `schemas/clean-react/schema.ts` and pass it as the discovery of its plan instruction.
- [x] Write the `PROOF` paragraph in `schemas/clean-react/schema.ts` and append it to the phases text of its plan instruction.

The plan skill is shared by every schema, so its steps say "in a web product" where they differ: step 9 points a web product to the page map instead of the event questions, step 11 asks each screen for its failure states, and step 12 makes the `local-run` procedure serve the product in two modes (development, with its HTTP adapters against the local API, and `e2e`, with the in-memory ones) and makes the plan carry the `local-walk` procedure.

- [x] Update steps 9, 11 and 12 of `schemas/shared/phases/plan/SKILL.md` for the page map, the failure states and the `local-walk` procedure.

Validation follows the instruction. `screens-walked` applies only when `c.spike` is set and the plan lists at least one screen. It looks for a procedure of the plan tagged `@topic:local-walk` whose `@env` names `local`, and otherwise reports the change not ready with a message that says which procedure to add. Write the rule first, then its step adapter, then generate the scenarios. The existing screen fixture must keep its rows ready, so `planScreenApproved` also writes a walk procedure.

- [x] Add the rule `screens-walked` to `schemas/spec-plan/validators/standard/validator.ts` and register it with the other rules.
- [x] Add the steps `planScreens` and `planWalkProcedure` to `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`, and make `planScreenApproved` write a `local-walk` procedure tagged `@env:local`.
- [x] Generate `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts` with `pnpm run factory:dev gauge make`.

The checked-in suite of `flow/plan` proves the instruction and the skill by their text. Rewrite the discovery rule so that `spec-plan` and `clean-backend` keep the event questions and `clean-react` teaches the page map. Then add the rules this delta adds and modifies. These two tasks may run in parallel.

- [x] Rewrite the discovery rule and add the rule "A web change that creates or renames modules asks the person the page map first" in `test/schemas/flow/plan-instruction.ts`.
- [x] Add the rules "A web change's screens are spiked while planning" (failure states) and "A web change carries the walk of every action of the app" to `test/schemas/flow/plan.test.ts`.

Run `pnpm run test:changed` after each task that leaves something runnable, then close the phase.

- [x] Verify the phase with `pnpm run check:schemas`.

### Phase 2: Each workstream proves itself apart, and verify walks the app

**Proves** architecture/integration, flow/implement

This phase gives each workstream its proof. Integration gains the contract test's path rule. Adapters gain the contract test and the failure switch. React-framework gains the failure tests and the view-family modules. Verify gains the walk. These are the shapes the examples and the skills teach:

```ts
// src/<module>/infrastructure/adapters/in-memory-invoice.adapter.ts (adapters)
export class InMemoryInvoiceAdapter implements InvoiceAdapterInterface {
  constructor(private readonly failing: ReadonlySet<string> = new Set()) {}
  // each operation: if (this.failing.has("listInvoices")) throw new InvoiceUnavailableException(…)
}

// src/<module>/infrastructure/adapters/invoice.adapter.ts (adapters)
export const invoiceAdapter: InvoiceAdapterInterface = import.meta.env.MODE === "e2e"
  ? new InMemoryInvoiceAdapter(new Set(globalThis.failingOperations ?? []))
  : new HttpInvoiceAdapter();

// test/e2e/<module>/<page>.failures.e2e.ts (react-framework)
await browser.addInitScript((operations) => { globalThis.failingOperations = operations; }, ["listInvoices"]);

// test/integration/<module>/http-invoice-adapter.test.ts (adapters)
const adapter = new HttpInvoiceAdapter(new HttpApiAdapter(api.url)); // api: the real API, served locally
```

Start with the rule, so the examples can show it. Write `contract-test-targets-adapter` in the integration layer. It checks that every `<x>-adapter.test.ts` under the integration root sits in a module folder and that `src/<module>/infrastructure/adapters/<x>.adapter.ts` exists. `integration-test-targets-repository-implementation` skips those files.

- [x] Add the rule `contract-test-targets-adapter`, and the exclusion of `*-adapter.test.ts` from `integration-test-targets-repository-implementation`, to `schemas/shared/cores/clean-core/workstreams/infrastructure/integration.rules.ts`.
- [x] Add a contract test to the `## reference` of `schemas/shared/cores/clean-core/workstreams/infrastructure/integration.examples.md`, with the counterexamples `contract-test-without-adapter` and `contract-test-outside-module-folder`, and record them with `pnpm run factory:dev expect integration --changed`.
- [x] Generate `schemas/shared/cores/clean-core/workstreams/infrastructure/integration.feature.test.ts` with `pnpm run factory:dev gauge make`.

Then the adapters. In the reference, the in-memory adapter takes the failing operations and throws the module's domain exception from each listed one. The skill replaces "No product tests for now" with the contract test of each HTTP adapter and the failure switch. The examples task goes before the skill task, which quotes it.

- [x] Give the in-memory adapter of the `## reference` of `schemas/shared/cores/clean-core/workstreams/adapters/adapters.examples.md` its `failing` operations, and record the cases with `pnpm run factory:dev expect adapters --changed`.
- [x] Rewrite the contract-test and in-memory paragraphs of `schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md`: one contract test per HTTP adapter against the real API, and in-memory adapters that take their failing operations.

React-framework comes next. Its instance module picks the in-memory adapter on mode `e2e` and reads the switch. The skill says that each module is a family of views and `shared` holds the shell, the router and the notices. It also says that the phase replacing the stubs writes each page's failure tests, and its Check line names `--workstream react-framework`. The examples task and the skill task go in series.

- [x] Change the instance module `invoice.adapter.ts` in the `## reference` of `schemas/clean-react/workstreams/react-framework/framework.examples.md` to pick on `import.meta.env.MODE === "e2e"` and pass `globalThis.failingOperations`, and record the cases with `pnpm run factory:dev expect framework --changed`.
- [x] Update `schemas/clean-react/workstreams/react-framework/SKILL.md` for the view-family modules and `shared`, the failure tests over the in-memory adapters, the `e2e` mode, and the Check command `pnpm exec factory line check --workstream react-framework`.

Verify carries out the walk. Step 2 of the verify skill already executes every `local` procedure. It now says that a procedure of topic `local-walk` runs on the real local app: the product served by its `local-run` procedure in development mode, its HTTP adapters against the local API and the data it already holds, never mode `e2e`. Every action must reach its result for the walk to pass as `--procedure local-walk@local=passed`.

- [x] Add the walk to step 2 of `schemas/shared/phases/verify/SKILL.md`.

The docs tell the same story. Update the web paragraph and the test kinds of `docs/flow.md`.

- [x] Update the web change paragraph and the test kinds in `docs/flow.md`: the page map, failure tests, contract tests and the local walk.

The checked-in suite of `flow/implement` proves the skills by their text. Add one rule per requirement this delta adds or modifies.

- [x] Add the rules "The spike workstream builds the approved screens and writes their end-to-end tests", "The adapters workstream proves each HTTP adapter against the real API" and "Verify walks every action of a web product in the real local app" to `test/schemas/flow/implement.test.ts`.

Run `pnpm run test:changed` after each task that leaves something runnable, then close the phase.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

- **the verify phase**: The installed factory 2.6.0 maps no generated test to the delta spec architecture/integration in this repository: it looks for workstream rule files ending in .js, and this repository's end in .ts, so work-order inspect reports the spec missing. No plan, spec or task changes: the change is verified with the working tree's work-order inspect (pnpm run factory:dev), which runs integration.feature.test.ts, as the archived change factory-runs-on-its-last-release was.

## Next step

Approve the plan. Once approved: commit the plan, implement, verify, archive and deliver through the delivery runbook.
