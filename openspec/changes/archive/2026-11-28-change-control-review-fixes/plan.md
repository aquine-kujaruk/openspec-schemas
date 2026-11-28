---
name: change-control-review-fixes
description: The fixes the review of Change Control settled on 2026-11-28 land as clean-core rules and in every factory module that breaks them; the domain decides the policy a use case branched on, closed sets are validated enums, domain helpers are private, every export has a caller, class members breathe, the ACL is called adapter interface, and an adapter parses what it returns.
created_at: 2026-11-28
created_by: Edgar
approved_at: 2026-11-28
schema: spec-plan
---

# Change Control review fixes

## Goal

The defects the person pointed at while reviewing Change Control (capture session 20261128-195553) are fixed in Change Control and in every factory module that repeats them, and each one is held by a rule `factory check` runs, so the next module reviewed shows fewer of them. The anti-corruption layer is called adapter interface everywhere but in archived changes. The person's open doubts of the same review (controller composition, entities, protected areas, adapter granularity, internal ports) are decided on Easel and land in a second change.

## Findings

- `AuthorizeWriteUseCase` branches on `PathKind.Harness` and `PathKind.Outside` (`factory/change-control/application/use-cases/authorize-write.use-case.ts:31-38`, seen 2026-11-28). The rubric row S25 that holds `branch-by-responsibility` is an audit row whose warnings fail nothing (`schemas/shared/cores/clean-core/review/RUBRIC.md:30`, seen 2026-11-28).
- `PathKind` is a const object no schema validates (`factory/change-control/domain/schemas/write-boundary.schema.ts:22`); the factory's other closed sets pair the object with `z.enum` (`factory/maintenance/domain/schemas/maintenance-item.schema.ts:9-12`), seen 2026-11-28.
- 32 top-level helper functions sit in 8 domain files, among them `within`, `refusalFor` and `harness` in `write-boundary.aggregate.ts`, and 7 domain files export a type outside `domain/schemas`, among them `PathResolution` (grep over `factory/*/domain`, seen 2026-11-28).
- The whole-product check turns Fallow's `unused-exports` and `unused-types` off (`schemas/shared/cores/clean-core/checks.ts:4-22`). With both on, Fallow reports 39 unused exports and 50 unused type exports in factory (`fallow dead-code` with factory's entries, seen 2026-11-28). Entry files are entries, so `guard` (`factory/change-control.ts:47`) is not reported, and no file imports it (grep, seen 2026-11-28).
- 36 class members in 16 factory files follow the previous member without a blank line, e.g. `factory/production/infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts:25-41`; `code-breathes` judges statements, not members (awk over factory, seen 2026-11-28).
- "ACL" appears in 80 factory files, 14 test files, 17 schema files, 8 consolidated specs, the runbook `architecture-rules`, `docs/flow.md` and `CONTRIBUTING.md` (grep, seen 2026-11-28).
- 12 repository implementations call `.parse`: 6 on what an adapter returns (`work-order`, `equipment`, `plant`, `write-boundary`, `final-inspection`, `stage-hold`) and 6 on what an internal Port returns (`released-work-order`, `process`, `drawing`, `inspection`, `work-order-validation` twice) (grep, seen 2026-11-28). The consolidated requirement `schema-package-only-at-boundaries` already says repositories never parse.
- `test/integration/production/stage-start-repository.test.ts` fails on a clean checkout of main as well on this machine: its fixture's review reports `ENOENT … package.json` (vitest on a worktree of main, seen 2026-11-28). Until a phase lands, `pnpm run check` also fails on the generated cases and case/rule id tests of the phases still pending.

## Decisions

- The fixes are the ones the person named in the review session and approved in chat on 2026-11-28 («Sí. Todo, todo lo que has propuesto»), asking that clear defects be fixed without a hash-it-out. @by:person
- Each fix lands as a clean-core rule `factory check` runs and in every factory module that breaks it, not only in Change Control. @by:person
- The anti-corruption layer is renamed adapter interface, except in archived changes. @by:person
- Its shape mirrors the repository interface: folder `infrastructure/adapter-interfaces/`, files `<name>.adapter-interface.ts`, types `<Name>AdapterInterface`, rules `adapter-interface-paired`, `adapter-implements-interface` and `repository-depends-on-adapter-interface`, scaffold kind `adapter-interface`. Discarded: `adapter-contracts/`, a third naming pattern. @by:agent
- The six internal Ports keep their parse in the repository implementation; the second change decides them with the person (Easel question `port-validation`). Discarded: moving them now against `internal-ports-composed-directly`. @by:agent
- Converting the 32 adapters that are not classes, and the rule that an adapter is a class, go to the change that regroups adapters per external system, so no adapter is rewritten twice. Discarded: converting them here. @by:agent
- Change Control's controller loses its public `guard` and the entry stops exporting it; how the controller is composed is left to the second change. @by:agent
- Unused class members (52 reported by Fallow) stay out of `no-unused-exports`: the person asked for exports. @by:agent
- `schema-validates-at-runtime` asks a schema file to declare its runtime schema instead of exporting it, so that `no-unused-exports` and it can both hold: 47 of the 52 unused exports were schemas only their own file uses. The decision `domain-contracts-execute` asks for an executable schema, not for an export. Discarded: exempting schemas from `no-unused-exports`. @by:agent
- A module read whole as a type (`typeof import("./x-contract.adapter.ts")`), which Fallow does not follow, is imported as `import type * as XContractAdapterModule` instead, so its declarations count as used; `no-harness-escapes` forbids suppressing the finding. Discarded: a file-level `fallow-ignore-file`. @by:agent
- The three renamed rule ids change in `.factory-rules.json`; an installed project sees them through `factory doctor` as rules the update changed. @by:agent

## Open questions

## Architecture decisions

### Decision: branch-by-responsibility · A branch lives with the responsibility it decides

@modifies:branch-by-responsibility @base:2026-11-28-use-cases-branch-only-on-io @area:product @topic:clean-core @applies:schemas,factory @enforced:S25,authorize-write-acceptance,use-case-branches-on-no-closed-set @by:person

A branch that decides a domain policy SHALL live in the domain; a branch in a use case SHALL only coordinate whether to perform I/O, and SHALL NOT compare a value with a member of a domain closed set.

**Why** A use case reads as orchestration; a policy branch inside it is a hidden state machine. The rubric row alone let `AuthorizeWriteUseCase` branch on `PathKind`.

**Alternatives** Keeping the rubric row as the only guard: its warnings fail nothing.

**Consequences** A use case that compares with an enum member fails `factory check`; the domain object exposes the question the use case needs, such as whether released work orders must be read.

### Decision: code-breathes · Blocks are separated; a comment is the exception

@modifies:code-breathes @base:2026-11-28-code-breathes @area:product @topic:clean-core @applies:schemas,factory @enforced:code-breathes @by:person

A statement SHALL be separated by a blank line from the statement before it when either spans several lines or when it is a `return` or `throw` that is not alone in its block; single-line declarations and imports MAY stay together. A class member SHALL be separated by a blank line from the member before it, except between field declarations. A comment SHALL stay only when it is a seed the next agent could not deduce from the code and the artifacts.

**Why** Code that breathes reads in blocks, and a comment is a second copy of what the code says that the next change has to keep in step. Methods written one after another on consecutive lines read as one block.

**Alternatives** Leaving members to the formatter: Prettier keeps them glued.

**Consequences** A method that follows another without a blank line fails `factory check`.

### Decision: domain-object-owns-its-file · A domain file is its class

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:domain-helpers-are-private,closed-set-validated-by-schema @by:person

A file of `domain/entities`, `domain/aggregates`, `domain/value-objects` or `domain/services` SHALL declare its class and nothing else at the top level: a helper SHALL be a private method of the class and a type SHALL live in `domain/schemas`. A closed set declared in `domain/schemas` SHALL be validated by the schema package's enum form in the same file.

**Why** Helpers outside the class and types exported beside it spread one concept over loose functions, and a closed set nothing validates is a list of strings with a name.

**Alternatives** A rubric row: the shape is deterministic, so a rule decides it.

**Consequences** `within`, `refusalFor` and `harness` become private methods of `WriteBoundaryAggregate`, and 29 other helpers move into their classes.

### Decision: exports-have-callers · Every export has a caller

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:no-unused-exports @by:person

A product SHALL export a value or a type only when another file imports it; entry files are the product's public surface and stay exempt.

**Why** An export without a caller is an API nobody uses that every change has to keep working.

**Alternatives** Keeping only `no-unused-files`: a file can be used while half of its exports are dead.

**Consequences** `factory check` fails on an unused export or exported type; the 89 that factory has today are removed or unexported.

### Decision: adapter-interface-names-the-contract · The contract an adapter implements is its adapter interface

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:adapter-interface-paired,adapter-implements-interface,repository-depends-on-adapter-interface @by:person

The contract between a repository implementation and a resource adapter SHALL be called adapter interface: `infrastructure/adapter-interfaces/<name>.adapter-interface.ts` declaring `<Name>AdapterInterface`, its record schemas and, for an internal port, `<Name>Port`.

**Why** "ACL" read as a security access list or a pattern name, not as what the file is: the interface an adapter implements, next to the repository interface the use case depends on.

**Alternatives** Keeping ACL; `adapter-contracts/`.

**Consequences** Every clean-core product renames its folder, files, types and rule ids; archived changes keep the old word.

### Decision: adapter-parses-its-output · An adapter returns parsed records

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:repository-parses-only-ports @by:person

An adapter SHALL return records already parsed with the record schema of its adapter interface. A repository implementation SHALL parse only what an internal `<Name>Port` returns.

**Why** The adapter is where the outside's shape enters; parsing it there leaves the adapter interface with types and the contract, and the repository with the mapping.

**Alternatives** Parsing in the repository implementation, as today.

**Consequences** `work-order`, `equipment`, `plant`, `write-boundary`, `final-inspection` and `stage-hold` adapters parse their own output; their repositories stop importing record schemas.

## Procedures

### Procedure: maintain-architecture-rules · Read, change and verify a Clean Core rule

@modifies:maintain-architecture-rules @base:2026-11-18-independizar-aceptacion-del-modelo @purpose:operate @topic:clean-core @env:local @by:agent

**When** A maintainer investigates a diagnostic or adds, tightens, relaxes or retires an architectural rule.

**Requires** This repository with its dependencies. Deterministic and semantic cases run with Vitest. Live evidence uses the configured evaluator and its credentials. Follow the decision model access procedure when you need live access.

**Steps**

1. Locate the layer and its requirement under `openspec/specs/architecture/<layer>/spec.md`, or the rubric row under the core's or schema's `review/RUBRIC.md`. Search the slug or row id under `schemas/shared/cores/clean-core/workstreams/` or in the framework workstream of its owning schema. Read the requirement, the rule in `<layer>.rules.ts` or the row's question, its cases and their `expect` blocks in `<layer>.examples.md`, and the valid reference in the same file. For example, `adapter-interface-paired` has an `adapter-interface-without-adapter` case: ArchUnit identifies `src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts`.
2. Follow the sequential change runbook. In the delta, give the rule a stable slug. Show the smallest case that breaks it and the closest valid case. Include the imported files for checks that resolve imports. For a relaxed rule, exercise the newly accepted example and a nearby violation that should still fail. For a retired rule, remove its requirement, registration, cases and outcome together, and verify neighbouring rules.
3. Choose a reproducible check where the facts permit it. Fallow can examine references across resolved files, Oxlint can inspect syntax, imports and globals, and ArchUnit can check conventions and relationships specific to the architecture. Keep a rubric row for what only interpretation decides. Reproduce the missed violation before changing the check, and keep a legitimate near miss in the reference.
4. For a deterministic rule, add the check in the owning layer and run `pnpm exec factory generate` and `pnpm exec factory expect <layer>`. Inspect the recorded diff: the new example must identify the intended file and tool.
5. For a rubric row, write its binary question and, under `## <row> · <slug>` in the layer's `examples.md`, a counterexample and a closely matched valid case with every file the judgement needs, such as two independent cycle detections against one detection and a caller that delegates to it. Declare `yes` or `no` in each case’s `expect` block. Configure the evaluator separately. Run `pnpm exec factory expect <layer> --case <row>/<case> --changed` to refresh the matching evidence in `<layer>.scores.json`. Read confidence in the expected answer (p for yes, 1−p for no). At 95% or above the case passes. From 90% inclusive to below 95% it passes with a warning. Below 90%, inspect the mismatch before changing the example or question.
6. Run the generated Vitest suite for the layer, the slug/case consistency tests and `pnpm exec factory check` on Factory, then `pnpm exec factory review` with the key set when the change requires a live product audit. Read the judgement report: compare each raw score with the mean of all its earlier observations. A shift of at least 20 points raises a warning even when confidence passes. Inspect the named model, question or file changes and retain all observations. A review that reports itself incomplete is rerun once the cause is fixed. Follow the configuration through the consuming schema and the built package; Clean Core is shared by clean-backend and clean-react.
7. Resolve findings within the existing workflow: the person decides at planning or reviews and gives feedback at verification. Record a correction or an evidenced justification for every review warning before closing.

**Verification** A maintainer can find the slug or row, reproduce the diagnostic or judgement and verify the reference. A semantic refresh only changes execution evidence. The layer replays offline when the matching evidence exists. For a live product audit, the evidence records its completion and the disposition of every warning.

## Screens

## Phases

### Phase 1: The domain decides what Change Control's use case branched on

**Seams**

```ts
// factory/change-control/domain/aggregates/write-boundary.aggregate.ts
needsReleasedWorkOrders(paths: string[]): boolean;
authorize(paths: string[], started: ReleasedWorkOrder[]): AuthorizationValueObject; // one private method per path, early returns
// factory/change-control/domain/schemas/write-boundary.schema.ts
export const PathKindSchema = z.enum(PathKind); // PathResolution moves here
// schemas/shared/cores/clean-core/workstreams/app-domain/application.rules.ts
id: "use-case-branches-on-no-closed-set"
```

**Tests**

- `test/acceptance/change-control` keeps passing; a unit test of `WriteBoundaryAggregate` covers a harness, an outside and a product path.
- The tests generated from `architecture/application`: `use-case-branches-on-enum` breaks the new rule and the reference breaks nothing.

- [x] Move the path branching from `AuthorizeWriteUseCase` into `WriteBoundaryAggregate`, with the per-path decision in a private method that returns early
- [x] Make `guard` private in `ChangeControlController` and stop exporting it from `factory/change-control.ts`
- [x] Write `use-case-branches-on-no-closed-set` with its case in `application.examples.md`, record it with `pnpm exec factory expect application` and generate the tests; fix any other use case it reports
- [x] Verify the phase: `pnpm run check`

### Phase 2: Domain files are their class and closed sets are validated

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts
id: "domain-helpers-are-private"
id: "closed-set-validated-by-schema"
```

**Tests**

- The tests generated from `architecture/domain`: `helper-function-in-aggregate`, `type-exported-from-entity` and `closed-set-without-enum-schema` break their rules; the reference breaks nothing.
- The factory's unit and acceptance tests keep passing.

- [x] Write both rules with their cases in `domain.examples.md`, record them with `pnpm exec factory expect domain` and generate the tests
- [x] Turn the 32 top-level domain helpers into private methods and move the 7 exported domain types into `domain/schemas`
- [x] Validate `PathKind` and every other unvalidated closed set of `domain/schemas` with `z.enum`
- [x] Verify the phase: `pnpm run check`

### Phase 3: Class members breathe

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts
// code-breathes also reports a class member glued to the member before it (fields may stay together)
```

**Tests**

- The tests generated from `architecture/modules`: `members-glued` breaks `code-breathes`; consecutive fields in the reference break nothing.

- [x] Extend `code-breathes` to class members, add `members-glued` to `modules.examples.md`, record it and generate the tests
- [x] Separate the glued members in factory (6 files once phase 2 had rewritten the rest) and in the reference and scaffold blocks of the examples
- [x] Verify the phase: `pnpm run check`

### Phase 4: Every export has a caller

**Seams**

```ts
// schemas/shared/cores/clean-core/checks.ts
{ id: "no-unused-exports", args: ["dead-code", "--quiet"], config: (o) => ({ /* entries as no-unused-files */ rules: { "unused-exports": "error", "unused-types": "error" } }) }
```

**Tests**

- The implementer's tests: `factory check` evaluates `no-unused-exports` after every workstream's rules and no workstream check does; an ignored path is left out.

- [x] Add the whole-product check `no-unused-exports` and teach it in the `app-domain` skill where it names the unused-code check
- [x] Remove or unexport the unused exports and exported types factory has (52 exports unexported, 8 types unexported or removed; 42 declarations read through module type queries now imported by name space)
- [x] Verify the phase: `pnpm run check`

### Phase 5: The ACL is called adapter interface

**Seams**

```ts
// factory/<module>/infrastructure/adapter-interfaces/<name>.adapter-interface.ts
export interface <Name>AdapterInterface { /* … */ }
// schemas/shared/cores/clean-core/workstreams/adapters/adapters.rules.ts
id: "adapter-interface-paired"; id: "adapter-implements-interface";
// schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.rules.ts
id: "repository-depends-on-adapter-interface"
```

**Tests**

- The tests generated from `architecture/adapters` and `architecture/infrastructure` under the new rule ids and case names; the implementer's scaffold test renders the `adapter-interface` kind at `src/billing/infrastructure/adapter-interfaces/invoice.adapter-interface.ts`.
- The factory's tests keep passing.

- [x] Rename folders, files, types, imports and the three rule ids in `factory`, `test` and `schemas` (rules, skills, examples, scaffolds, expect blocks), with `git mv`
- [x] Rename the word in `docs/flow.md`, `CONTRIBUTING.md` and `.factory-rules.json`, regenerate the tests and record the expectations again
- [x] Verify the phase: `pnpm run check`

### Phase 6: Adapters parse their own output

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.rules.ts
id: "repository-parses-only-ports"
// e.g. WriteBoundaryAdapter.readConfiguration(): Promise<WriteBoundaryRecord> // parsed with WriteBoundaryRecordSchema
```

**Tests**

- The tests generated from `architecture/infrastructure`: `repository-parses-adapter-output` breaks the rule; a repository that parses a Port's result does not.
- The integration tests of the six repositories keep passing; a malformed record now fails in the adapter with the module's exception.

- [x] Write `repository-parses-only-ports` with its cases, record it and generate the tests
- [x] Move the parse of the `work-order`, `equipment`, `plant`, `write-boundary`, `final-inspection` and `stage-hold` records into their adapters
- [x] Verify the phase: `pnpm run check`

## Feedback

## Next step
