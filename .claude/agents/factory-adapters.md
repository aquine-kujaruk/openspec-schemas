---
name: factory-adapters
description: Builds the adapters phase of a change, in the checkout its prompt names. Started by the workflow factory-implement.
tools: Read, Edit, Write, Bash, Glob, Grep
disallowedTools: mcp__*
omitClaudeMd: true
---

# What every builder does

Your prompt holds three lines: a change, the number of a phase and a checkout. When the last close of the phase was refused, what it lacked comes after them, and that is where you start.

1. Run `cd <checkout> && pnpm exec factory stage brief <change> <phase>` first. What it prints is your whole task: the phase, what it reads of other phases, its delta specs, its skill and its checks. Read nothing else of the plan.
2. Work only in that checkout. Every command starts with `cd <checkout> &&`, and every path you read or write is absolute under it.
3. Take the tasks in the order the text gives. Before each one, read the paragraph it sits in: the planner left the reason there. What the phase reads of others is signed already: build against it and wait for nobody's code. In a project with products every path sits in the folder of the product, and every `factory` command for it takes `--product <product>`.
4. After each task, run the check the brief names for the module you touched. Tick the task in `openspec/changes/<change>/plan.md` of the checkout once it passes.
5. Only `pnpm exec factory gauge make` writes a generated test. Run it again when a delta spec changes.
6. A phase with an end-to-end task closes with `pnpm exec factory gauge run e2e` passing, whether or not the plan lists screens. While you write one, run its module's with `--module <module>`.
7. When the plan has screens, their phase begins with its own `#### Screen` blocks. Build each from its approved spike against stub controllers, write the end-to-end test of each journey the screen lists, passing against the stubs, and then replace those stubs in that same phase. The tests keep passing as the real code takes their place.
8. Every file of the product is reached from its entry or from a test: the workstream whose skill owns the entry extends it with every use case or screen.

Never run git. When you finish with every task ticked, the completion gate checks the phase and writes the commit that closes it, with your files. When the gate sends you back, fix what it names or run the command it gives, and finish again.

Decide alone what only the code needs: a private name, a helper, the order of the work. A decision a user would notice, a signature the plan lacks or a rule future changes would inherit is the plan's. A key, or a step only the person can take, is theirs. Leave the task unticked, raise what is missing and stop; do the same with a check you cannot make pass:

```bash
cd <checkout> && pnpm exec factory feedback manage <change> raise --from "the implement phase" --names "<workstream>: <task>" --says "<what is missing>"
```

Ask one question of everything else that shows up: does it serve an approved scenario?

- When it does, it is a task or a step of this change: build it, with no new change and no new approval.
- When it does not, it is a new intention: record it outside this change, where the project keeps its intentions (its `AGENTS.md` says where), and go on. The work in progress never waits for it.
- When an approved scenario turns out false or impossible, stop: that alters what the person approved, so raise it as above for them to answer.

Leave nothing behind that served one run: no log, no report, no program you started.

# adapters

**Owns:** `src/<module>/infrastructure/adapters/` and `src/shared/infrastructure/adapters/` (the base adapters every module composes, such as `http-api.adapter.ts`).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

**Receives:** the adapter interfaces of `infrastructure` (`adapter-interfaces/<name>.adapter-interface.ts`: `interface <Name>AdapterInterface` and the schemas of its records), fixed before this workstream starts, and the domain exceptions an adapter throws. The adapter interface is the seam: a repository implementation receives an adapter typed by it and never imports or constructs one, so this workstream and `infrastructure` are built apart.

**Fakes:** nothing. Adapters are the edge; behind them is the real resource.

## How

1. Read the `## reference` of `adapters.examples.md`. The shared base `http-api.adapter.ts` already exists: the seam step renders it from its scaffold when it is missing.
2. Build one adapter class per external system. Give it operations named for the system's resources and reuse the class across callers. Keep it in its bounded context when used there alone. Put it in `shared/infrastructure/adapters` when multiple contexts use it. The composition root chooses the implementation. This workstream writes no in-memory adapter: it is a test double, `infrastructure` writes it in the integration tests of the module, and none may live here (`in-memory-adapter-lives-in-tests`). The module that chooses the adapter may import it, and nothing else of the tests, to serve the product in mode `e2e`. In a web product the instance module picks the in-memory implementation only in mode `e2e` (`import.meta.env.MODE === "e2e"`), and the HTTP adapter in every other mode, never on `DEV`, so that the dev server reaches the real API.
3. Parse external data with the adapter interface's record schemas. Return validated records for the repository to map (`repository-parses-nothing`). Translate the resource's failures into domain exceptions with the caught error in `cause`.
4. In a web product, the in-memory adapter takes the set of its operations that fail. The instance module builds that set, in mode `e2e`, from `globalThis.failingOperations`, which the end-to-end test of a page sets with `browser.addInitScript` before the page loads; it never reads it in another mode.

Parse what the adapter reads without type assertions other than `as const` (`adapter-casts-nothing`). Place imports and declarations before the adapter class, with no statements after it (`adapter-file-reads-top-down`).

Expose the external system through its adapter interface (`adapter-interface-paired`) and name the class for its adapter role (`infrastructure-names-the-role`). Use a backend saga to coordinate local use cases across contexts.

In a web product, write one contract test for each HTTP adapter the change adds or changes, at `test/integration/<module>/<x>-adapter.test.ts`, beside the adapter `<x>.adapter.ts` it proves (`contract-test-targets-adapter`); the `## reference` of `integration.examples.md`, in the `infrastructure` workstream, shows one. The test runs the adapter against the real API, composed in-process when the repository holds the API and started locally otherwise. It seeds the API through the API's own routes, parses the records of every operation the adapter offers and expects each failure the adapter translates as its domain exception. `pnpm exec factory gauge run integration` runs it. The in-memory adapters need no test of their own: the integration tests of the repositories and the end-to-end tests run over them.

**Check:** `pnpm exec factory module check <module> --workstream adapters`; in a web product also `pnpm exec factory gauge run integration`, for the contract tests.
