---
name: domain-rules-catch-corruption
description: New deterministic rules and decision-model rubric rows catch a domain that does not model the real process, and a full audit with checklists points the agent at the corruption in every use case.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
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

- [ ] app-domain: write `constructor-takes-only-props` in `domain.rules.ts`
- [ ] app-domain: write the cases `constructor-takes-a-function` and `constructor-takes-two-props` under `## constructor-takes-only-props` in `domain.examples.md`
- [ ] app-domain: write `schema-file-describes-an-object` in `domain.rules.ts`: a `domain/schemas` file whose exported schemas are all `z.string`, `z.number` or `z.boolean` chains
- [ ] app-domain: write the cases `id-schema-file` and `name-schema-file` under `## schema-file-describes-an-object` in `domain.examples.md`
- [ ] app-domain: run `pnpm run factory:dev gauge make` and `pnpm run factory:dev expect domain`, and read the recorded diff
- [ ] app-domain: teach both rules in `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md`, one sentence each with its slug
- [ ] app-domain: verify the phase: `pnpm run test -- schemas/shared/cores/clean-core/workstreams/app-domain`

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

- [ ] app-domain: change `AuditLedgerEntity`'s constructor to take only `props`, and move the hash into `generateHash(hashContent)`, updating `audit.use-case.ts` and `audit-ledger.entity.test.ts`
- [ ] app-domain: delete `factory/engineering/domain/schemas/standard-id.schema.ts`, write `id: z.string().min(1)` in `StandardSchema`, and type `StandardValueObject.id` and `SampleValueObject`'s standard id as `string`
- [ ] app-domain: delete `factory/engineering/domain/schemas/work-center-id.schema.ts`, write the field in `work-center.schema.ts`, and type it `string` where it is read
- [ ] app-domain: inline `line-name.schema.ts` into the schemas that import it and delete it
- [ ] app-domain: inline `process-name.schema.ts` into the schemas that import it and delete it
- [ ] app-domain: inline `work-order-name.schema.ts` into the schemas that import it and delete it
- [ ] app-domain: fix any other `constructor-takes-only-props` or `schema-file-describes-an-object` finding `pnpm run factory:dev line check` reports
- [ ] modules: verify the phase: `pnpm run factory:dev line check`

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

- [ ] modules: add the column `Where it hides` to the rubric table in `schemas/shared/cores/clean-core/review/RUBRIC.md`
- [ ] modules: write the checklist of S11: "an aggregate holding one entity; a name ending in boundary, context, manager or info; a builder method that assembles parts no caller reads"
- [ ] modules: write the checklist of S12: "a service method computing from another object's fields; a service with no state; a service named after an action"
- [ ] modules: write the checklist of S25: "if/else or switch over a field of a domain object; a literal compared in the use case; more than one return value built in the use case"
- [ ] modules: write the checklist of S28: "a service whose only caller is one use case; a service taking one entity and returning a new value from it"
- [ ] modules: add row S31, "Would someone who works in the process this code models recognise this entity or aggregate, by its name and what it holds, as a thing of their work, rather than a container made for the code?", layers `domain/entities, domain/aggregates`, with its checklist
- [ ] modules: add row S32, "Does this use case call a domain service, or branch around its result, for logic an entity or value object of its context could own?", layers `application/use-cases`, with its checklist
- [ ] app-domain: write the cases `S31 · artificial-container` (yes) and `S31 · thing-of-the-work` (no) in `domain.examples.md`, and `S32 · service-instead-of-object` (yes) and `S32 · object-owns-the-rule` (no) in `application.examples.md`
- [ ] modules: record the four rubric cases with `pnpm run factory:dev expect domain --case S31/artificial-container --changed` and the three others, each at 95 % or more
- [ ] app-domain: read the `Where it hides` column into `checklist` in `AuditRubricService.parseRubric`, and add `checklist` to the rubric row of `audit-material.schema.ts`
- [ ] app-domain: send the checklist with the question in the request `AuditUseCase` builds for the model, after the question, as "Look for:"
- [ ] app-domain: print the checklist under each warning of its row in `AuditFindingValueObject.format`
- [ ] cli-framework: add the `--full` flag to the audit route in `factory/audit/framework/handlers/audit.routes.ts` and pass it to `AuditController.review`
- [ ] app-domain: make `AuditUseCase.execute` judge every core file when `full` is true, whatever the recorded pass
- [ ] app-domain: write the steps `fullReviewRuns`, `rowWithChecklistFlags` and `warningPrintsChecklist` in `test/acceptance/audit/audit.feature.steps.ts`, and run `pnpm run factory:dev gauge make`
- [ ] app-domain: add the `parseRubric` cases under **Tests**
- [ ] app-domain: run `pnpm run factory:dev line audit --full` on the factory with the key set, and list every S31 and S32 warning under Feedback, naming the change that remodels it
- [ ] modules: verify the phase: `pnpm run check`

## Feedback

- `factory-runs-on-its-last-release`, 2026-11-29: Edgar approved this plan on 2026-11-29. `approved_at` is held back until release 1.0.1 is installed, because release 1.0.0 generates tests from every ready change and its completion gate held the first change to this change's scenarios. Restore `approved_at: 2026-11-29` when this change starts.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
