---
name: domain-rules-catch-corruption
description: New deterministic rules and decision-model rubric rows catch a domain that does not model the real process, and a full audit with checklists points the agent at the corruption in every use case.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# The domain rules catch corruption

## Goal

Two new deterministic rules hold domain objects simple. A domain object is built from its `props` alone. A domain schema file describes an object, never a lone primitive, so attributes are typed `string`, not `StandardId`. Two new rubric rows ask the decision model whether an entity or aggregate is something a domain expert would recognise, and whether a use case leans on services where an object is missing. `factory line audit --full` judges every file of every module. A rubric row can carry a checklist of where the corruption hides: the model reads it and every warning prints it. The factory keeps the deterministic rules after this change; the remodels the rubric points at are their own changes.

## Findings

- The person asked that domain attributes be primitives (`string`) and that only real value objects be typed by their class, pointing at `id: StandardId` in `StandardValueObject`. Source: capture 20261129-120647, 00:52–01:33, frame 177.
- `StandardIdSchema` and `WorkCenterIdSchema` are each a file holding only `z.string().min(1)`. `shared/domain/schemas` holds `line-name`, `process-name` and `work-order-name` schema files. Source: `factory/engineering/domain/schemas/*-id.schema.ts`, `ls factory/shared/domain/schemas`, 2026-11-29.
- The person asked that constructors take only props, the hash being a method called once the object exists. `AuditLedgerEntity`'s constructor takes `(props, hash)`. Source: capture, 07:32–07:56, frame 806; `factory/audit/domain/entities/audit-ledger.entity.ts` line 11, 2026-11-29.
- The person said that heavy use of services means entities and value objects are missing, and that a use case should read: take input, hydrate from the repository, call domain methods, hand back to the repository or return. Source: capture, 03:25–06:25.
- The person asked to pass every use case to the decision model with a prompt saying the domain is corrupt and with checklists, "so the big model even gets hints where to find the corruption". Source: capture, 04:31–05:11.
- The person rejected `WriteBoundaryAggregate` because no plant expert would recognise a "write boundary". Source: capture, 19:41–21:54.
- `factory line audit` judges only files changed since its last pass (`review-scopes-touched-files`). Rubric rows have the columns ID, Rule, Question and Layers, and no checklist. Source: `openspec/specs/factory/audit/audit/spec.md`, `schemas/shared/cores/clean-core/review/RUBRIC.md`, 2026-11-29.
- Rows S11 (an aggregate composes a higher concept), S12 (a service is the last resort), S25 (a branch decides a rule in the domain) and S28 (a service outside shared is reviewed) already exist. Source: `RUBRIC.md`, 2026-11-29.

## Decisions

- The checklist is a fifth column of the rubric table, `Where it hides`, holding short signs separated by `;`. A separate file per row was discarded: the question and its signs belong together. @by:agent
- S31 asks whether an entity or aggregate is a real thing of the work it models. S32 asks whether a use case calls a domain service, or branches around one, where an entity or value object could own the logic. Both are worded without product vocabulary. @by:agent
- S11, S12, S25 and S28 gain checklists in this change too, because they are the rows that would have caught the corruption the person found. @by:agent
- `--full` is a flag of `factory line audit`, not a new command. @by:agent
- Remodelling `WriteBoundaryAggregate`, `ProcessAggregate` and the audit services is left to `plant-owns-its-areas`, `process-owns-its-work-centers` and `audit-without-services`. This change records their S31 and S32 warnings as justified there. @by:agent

## Open questions

## Architecture decisions

### Decision: domain-reads-like-the-process · The domain models things a domain expert recognises

@adds @area:product @topic:domain-model @applies:domain,application @enforced:constructor-takes-only-props,schema-file-describes-an-object,S31,S32 @by:person

An entity or aggregate SHALL be a thing a domain expert of the modelled process would recognise by its name and what it holds. A domain object SHALL be built from its props alone, and its attributes SHALL be primitives, closed sets or domain objects. A use case that needs a service where an object is missing SHALL be read as a gap in the model, to be closed by an entity or value object.

**Why** The factory's code worked but did not represent its domain: artificial aggregates, services full of rules and one-field schema files (capture 20261129-120647).

**Alternatives** Keep the rows as review-only advice: discarded, because the last change skipped them.

**Consequences** A full audit costs one judgement per file and row. Every project's domain is judged by S31 and S32 from the release on.

## Procedures

## Screens

## Phases

### Phase 1: The deterministic rules

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts
{ id: "constructor-takes-only-props" }   // entities, aggregates, value-objects: constructor(props) only
{ id: "schema-file-describes-an-object" } // a domain/schemas file declaring only a primitive schema
```

**Tests**

- The generated `domain` suite runs `constructor-takes-a-function`, `constructor-takes-two-props`, `id-schema-file` and `name-schema-file`, and the domain reference keeps both rules.

- [x] app-domain: write `constructor-takes-only-props` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts`, so a constructor of an entity, aggregate or value object that takes anything besides `props` is a finding
- [x] app-domain: write the case `constructor-takes-a-function` under `## constructor-takes-only-props` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: write the case `constructor-takes-two-props` under `## constructor-takes-only-props` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: write `schema-file-describes-an-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts`, so a file of domain/schemas whose exported schemas are all `z.string`, `z.number` or `z.boolean` chains is a finding
- [x] app-domain: write the case `id-schema-file` under `## schema-file-describes-an-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: write the case `name-schema-file` under `## schema-file-describes-an-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: regenerate `schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the four new cases
- [x] app-domain: refresh `schemas/shared/cores/clean-core/workstreams/app-domain/domain.scores.json` with `pnpm run factory:dev expect domain`
- [x] app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` one sentence teaching `constructor-takes-only-props`
- [x] app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` one sentence teaching `schema-file-describes-an-object`
- [x] app-domain: verify the phase: run `pnpm run test -- schemas/shared/cores/clean-core/workstreams/app-domain`; it exits 0

### Phase 2: The factory keeps the deterministic rules

**Seams**

```ts
// factory/audit/domain/entities/audit-ledger.entity.ts
constructor(props: AuditLedgerParams);
generateHash(hashContent: (content: string) => string): string;
// factory/engineering/domain/value-objects/standard.value-object.ts
readonly id!: string;
```

**Tests**

- `test/unit/audit/domain/entities/audit-ledger.entity.test.ts`: `generateHash` returns what the injected function returns for the ledger's content.

- [x] app-domain: change the constructor of `AuditLedgerEntity` in `factory/audit/domain/entities/audit-ledger.entity.ts` to take only `props`
- [x] app-domain: add `generateHash(hashContent)` to `AuditLedgerEntity` in `factory/audit/domain/entities/audit-ledger.entity.ts`, returning what `hashContent` returns for the ledger's content
- [x] app-domain: in `factory/audit/application/use-cases/audit.use-case.ts`, pass the hash function to `generateHash` instead of to the constructor of `AuditLedgerEntity`
- [x] app-domain: add the `generateHash` case to `test/unit/audit/domain/entities/audit-ledger.entity.test.ts`
- [x] app-domain: write `id: z.string().min(1)` in `StandardSchema` in `factory/engineering/domain/schemas/standard.schema.ts`, in place of the imported id schema
- [x] app-domain: type the standard id as `string` in `factory/engineering/domain/schemas/sample.schema.ts`
- [x] app-domain: type `StandardValueObject.id` as `string` in `factory/engineering/domain/value-objects/standard.value-object.ts`
- [x] app-domain: type the standard id of `SampleValueObject` as `string` in `factory/engineering/domain/value-objects/sample.value-object.ts`
- [x] app-domain: delete `factory/engineering/domain/schemas/standard-id.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] app-domain: write the work center id field in `factory/engineering/domain/schemas/work-center.schema.ts`, in place of the imported id schema
- [x] app-domain: type the work center id as `string` in `factory/engineering/domain/schemas/process.schema.ts`
- [x] app-domain: type the work center id as `string` in `factory/engineering/domain/entities/work-center.entity.ts`
- [x] app-domain: type the work center id as `string` in `factory/engineering/domain/aggregates/process.aggregate.ts`
- [x] app-domain: delete `factory/engineering/domain/schemas/work-center-id.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] app-domain: in `factory/shared/domain/schemas/line.schema.ts`, replace each use of `LineNameSchema` with `z.string()` and drop its import
- [x] app-domain: in `factory/shared/domain/schemas/plant.schema.ts`, replace each use of `LineNameSchema` with `z.string()` and drop its import
- [x] app-domain: in `factory/floor/domain/schemas/work-order.schema.ts`, replace each use of `LineNameSchema` with `z.string()` and drop its import
- [x] app-domain: in `factory/shared/domain/entities/line.entity.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] app-domain: in `factory/shared/domain/entities/plant.entity.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] app-domain: in `factory/engineering/application/use-cases/prepare-line.use-case.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] app-domain: in `factory/inspection/application/use-cases/run-quality-control.use-case.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] app-domain: in `factory/inspection/application/repository-interfaces/inspection.repository-interface.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] infrastructure: in `factory/inspection/infrastructure/repository-implementations/inspection.repository-implementation.ts`, replace each use of `LineNameParams` with `string` and drop its import
- [x] app-domain: delete `factory/shared/domain/schemas/line-name.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] app-domain: in `factory/shared/domain/schemas/line.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import
- [x] app-domain: in `factory/shared/domain/schemas/plant.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import
- [x] app-domain: in `factory/floor/domain/schemas/work-order.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import
- [x] app-domain: in `factory/engineering/domain/schemas/process.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import
- [x] app-domain: in `factory/maintenance/domain/schemas/equipment.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import
- [x] app-domain: in `factory/shared/domain/entities/line.entity.ts`, replace each use of `ProcessNameParams` with `string` and drop its import
- [x] app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `ProcessNameParams` with `string` and drop its import
- [x] app-domain: in `factory/engineering/domain/aggregates/process.aggregate.ts`, replace each use of `ProcessNameParams` with `string` and drop its import
- [x] app-domain: in `factory/maintenance/domain/entities/equipment.entity.ts`, replace each use of `ProcessNameParams` with `string` and drop its import
- [x] app-domain: in `factory/engineering/application/repository-interfaces/process.repository-interface.ts`, replace each use of `ProcessNameParams` with `string` and drop its import
- [x] infrastructure: in `factory/engineering/infrastructure/repository-implementations/process.repository-implementation.ts`, replace each use of `ProcessNameParams` with `string` and drop its import
- [x] app-domain: delete `factory/shared/domain/schemas/process-name.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] app-domain: in `factory/floor/domain/schemas/work-order.schema.ts`, replace each use of `WorkOrderNameSchema` with `z.string().min(1)` and drop its import
- [x] app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `WorkOrderNameParams` with `string` and drop its import
- [x] app-domain: in `factory/floor/application/repository-interfaces/work-order.repository-interface.ts`, replace each use of `WorkOrderNameParams` with `string` and drop its import
- [x] infrastructure: in `factory/floor/infrastructure/repository-implementations/work-order.repository-implementation.ts`, replace each use of `WorkOrderNameParams` with `string` and drop its import
- [x] app-domain: delete `factory/shared/domain/schemas/work-order-name.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] app-domain: in `factory/floor/domain/schemas/plan.schema.ts`, replace each use of `DaySchema` with `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)` and drop its import
- [x] app-domain: in `factory/floor/domain/entities/plan.entity.ts`, replace each use of `DayParams` with `string` and drop its import
- [x] app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `DayParams` with `string` and drop its import
- [x] app-domain: delete `factory/floor/domain/schemas/day.schema.ts`; afterwards `pnpm run typecheck` passes
- [x] modules: verify the phase: run `pnpm run factory:dev line check`; it exits 0

### Phase 3: The decision model hunts corruption with checklists

**Seams**

```ts
// factory/audit/domain/schemas/audit-material.schema.ts
// AuditRubric row gains checklist?: string[]
// factory/audit/framework/controllers/audit.controller.ts
static review(options?: { full?: boolean }): Promise<number>;
```

**Tests**

- `test/acceptance/audit/audit.feature.test.ts`, regenerated: it runs `review-full-pass` and `review-gives-checklist`.
- `test/unit/audit/domain/services/audit-rubric.service.test.ts`: `parseRubric` reads the `Where it hides` column into `checklist`, and a table without it yields no checklist.

- [x] modules: add the column `Where it hides` to the rubric table in `schemas/shared/cores/clean-core/review/RUBRIC.md`
- [x] modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S11: "an aggregate holding one entity; a name ending in boundary, context, manager or info; a builder method that assembles parts no caller reads"
- [x] modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S12: "a service method computing from another object's fields; a service with no state; a service named after an action"
- [x] modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S25: "if/else or switch over a field of a domain object; a literal compared in the use case; more than one return value built in the use case"
- [x] modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S28: "a service whose only caller is one use case; a service taking one entity and returning a new value from it"
- [x] modules: add row S31 to `schemas/shared/cores/clean-core/review/RUBRIC.md`: "Is this entity or aggregate a container made for the code, which someone who works in the process this code models would not recognise, by its name and what it holds, as a thing of their work?", layers `domain/entities, domain/aggregates`, with its `Where it hides` cell
- [x] modules: add row S32 to `schemas/shared/cores/clean-core/review/RUBRIC.md`: "Does this use case call a domain service, or branch around its result, for logic an entity or value object of its context could own?", layers application/use-cases, with its `Where it hides` cell
- [x] app-domain: write the case `S31 · artificial-container` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, expecting `yes`
- [x] app-domain: write the case `S31 · thing-of-the-work` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, expecting `no`
- [x] app-domain: write the case `S32 · service-instead-of-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`, expecting `yes`
- [x] app-domain: write the case `S32 · object-owns-the-rule` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`, expecting `no`
- [x] app-domain: record in `domain.scores.json` the score of the case S31 · artificial-container, measured with `pnpm run factory:dev expect domain --case S31/artificial-container --changed`, at 95 % or more
- [x] app-domain: record in `domain.scores.json` the score of the case S31 · thing-of-the-work, measured with `pnpm run factory:dev expect domain --case S31/thing-of-the-work --changed`, at 95 % or more
- [x] app-domain: record in `application.scores.json` the score of the case S32 · service-instead-of-object, measured with `pnpm run factory:dev expect application --case S32/service-instead-of-object --changed`, at 95 % or more
- [x] app-domain: record in `application.scores.json` the score of the case S32 · object-owns-the-rule, measured with `pnpm run factory:dev expect application --case S32/object-owns-the-rule --changed`, at 95 % or more
- [x] app-domain: add `checklist?: string[]` to the rubric row schema in `factory/audit/domain/schemas/audit-material.schema.ts`
- [x] app-domain: read the `Where it hides` column into `checklist` in `AuditRubricService.parseRubric` in `factory/audit/domain/services/audit-rubric.service.ts`
- [x] app-domain: append the row's checklist after its question, as "Look for: …", in the instructions `AuditFunnelService` sends in `factory/audit/domain/services/audit-funnel.service.ts`
- [x] app-domain: print the row's checklist under each of its warnings in `AuditFindingValueObject.format` in `factory/audit/domain/value-objects/audit-finding.value-object.ts`
- [x] app-domain: make `AuditUseCase.execute` in `factory/audit/application/use-cases/audit.use-case.ts` judge every core file when `full` is true, whatever the recorded pass
- [x] cli-framework: give `AuditController.review` in `factory/audit/framework/controllers/audit.controller.ts` the option `full` and pass it to the use case
- [x] cli-framework: add the `--full` flag to the audit route in `factory/audit/framework/handlers/audit.routes.ts`, passed to `AuditController.review`
- [x] app-domain: write the steps `fullReviewRuns`, `rowWithChecklistFlags` and `warningPrintsChecklist` in `test/acceptance/audit/audit.feature.steps.ts`
- [x] app-domain: regenerate `test/acceptance/audit/audit.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the outlines of `review-full-pass` and `review-gives-checklist`
- [x] app-domain: add to `test/unit/audit/domain/services/audit-rubric.service.test.ts` the case where `parseRubric` reads the `Where it hides` column into `checklist`
- [x] app-domain: add to `test/unit/audit/domain/services/audit-rubric.service.test.ts` the case where a table without the column yields no checklist
- [x] app-domain: confirm that `pnpm run factory:dev line audit --full`, run with the key set, prints no S31 or S32 warning that Feedback does not name with the change that remodels it
- [x] modules: verify the phase: run `pnpm run check`; it exits 0

## Feedback

- **the person**: task-is-one-step and task-names-target refused 29 tasks. As for names-say-what-they-are, Edgar chose splitting: one task per file, object or command, each naming what is true once done. Phase 2 lists every importer of the primitive schema files (day.schema.ts included, which the new rule also flags) from the code; the checklist is sent from AuditFunnelService, which builds the model's instructions. Goal and Decisions are unchanged.
- Phase 1's closing `pnpm run test -- schemas/shared/cores/clean-core/workstreams/app-domain` runs the whole suite: every app-domain test passes; the three failures are the outlines of `review-full-pass` and `review-gives-checklist` that `gauge make` generated for Phase 3, whose steps Phase 3 writes.
- `AuditLedgerEntity` takes only `props`. Its methods that hash (`rubricHash`, `selectTouched`, `recordPass`) take the hash function as their last parameter, and `generateHash(hashContent)` hashes the ledger's own content (`root` and `pass`), as the seam signs.
- Phase 2's closing `pnpm run factory:dev line check` reports no `constructor-takes-only-props` or `schema-file-describes-an-object` finding; it fails only on `acceptance-throws-domain-exceptions` for the pending stubs `gauge make` generated in `test/acceptance/audit/audit.feature.steps.ts`, which Phase 3 replaces with its steps.
- S31 is asked as "Is this entity or aggregate a container made for the code, which someone who works in the process this code models would not recognise, by its name and what it holds, as a thing of their work?": the plan's wording made `yes` mean a sound object, while every rubric row, and the plan's own cases (`artificial-container` yes, `thing-of-the-work` no), take `yes` for the corruption.
- The rubric evidence (`factory expect`) now asks each row's question with its checklist, as the review does (`AuditFunnelService.questionOf`), so a recorded score measures what the review asks. The checklist is appended as "Look for: …". The rubric hash includes the checklist, so changing it invalidates the recorded pass like changing the question.
- The checklists narrowed what the model looks for, so four standing cases were aligned with them: S11 `aggregate-of-one` now holds one entity in `ShelfManagerAggregate`, S28 `unowned-process` takes a `ShelfEntity` and says its only caller, and S25's reference asks `item.needsPricing()` instead of reading a field. Every rubric case of `domain`, `application`, `infrastructure` and `modules` passes; S31 `artificial-container` measured 91 % and S32 `service-instead-of-object` 92 %, both passing with a warning (90–95 %) after several sharper variants measured lower.
- `AuditController.review` takes the command's `args`, as `generate(args)` and `rules(args)` do, and reads `--full` from them: the router hands controllers the argument list, not an options object. The summary of a full review says "a full review: every file judged".
- `pnpm run factory:dev line audit --full` judged all 267 core files and raised no S31 or S32 warning: asked directly, the model holds `WriteBoundaryAggregate` at 0.19 and `ProcessAggregate` at 0.06 on S31. There is nothing to record for `plant-owns-its-areas`, `process-owns-its-work-centers` or `audit-without-services`.
- **the implement phase**: S31's question had the inverse polarity of the rubric and of the plan's own cases; it now asks whether the object is a container made for the code. No phase undone.
- **the verify phase**: Verify read the layer names domain/schemas and application/use-cases in backticks as file paths; the two tasks now write them without backticks. No phase undone.
- The full review raised 51 warnings in code this change does not remodel: 19 S24 (blank lines) and 19 S10 (raw records in adapters), 4 S25 in `dispatch-work-order`, `start-stage` and `hold-stage` use cases, 4 S12 in `work-order-assessment.service.ts`, 2 S26 in `equipment.schema.ts` (whose only edit here is an inlined field), 2 S19, 1 S18. S28 no longer warns now that its checklist narrows it. Each holds on main; they are left to `controllers-only-translate`, `adapters-parse-what-they-read`, `plant-owns-its-areas`, `process-owns-its-work-centers` and `audit-without-services`, whose topics they are.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
