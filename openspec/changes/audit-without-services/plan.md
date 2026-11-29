---
name: audit-without-services
description: The audit context models the rubric, the audit's scope and the rounds of questions as domain objects, so its use case only reads, asks its objects and writes, and its two services disappear.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
---

# The audit without services

## Goal

The audit context reads like an audit in a plant. An auditor takes a rubric (`RubricEntity`, its rows being `RubricRowValueObject`s), fixes the scope of what is audited (`AuditScopeValueObject`), and goes through rounds of questions over batches of files (`AuditRoundEntity`), narrowing each finding to lines. It records each pass in its ledger (`AuditLedgerEntity`). `AuditFunnelService` and `AuditRubricService` disappear. `AuditUseCase.execute` reads, hydrates, asks its objects, asks the repository for the model's answers round by round, and writes the pass, with no business branch of its own. Behaviour does not change.

## Findings

- The person called `audit.use-case.ts` suspicious: "so much code in a use case… look at this many conditionals", and "heavy use of services; doesn't that mean we are losing entities and value objects? … there is a gap between code that works and the domain represented: there is no container of real life that represents what that service says". Source: capture 20261129-120647, 03:04–04:07, frame 381.
- They contrasted it with use cases they like: input comes in, hydrate from the repository, call methods of domain objects, hand back to the repository or return. Source: capture, 05:33–06:25, frame 688.
- `AuditUseCase.execute` is 96 lines with about 12 branches. It builds `AuditRubricService` and `AuditFunnelService` with `new` in its fields, and passes the funnel five callbacks (`applies`, `ask`, `outline`, `warningTitle`, and the rows and files). Source: `factory/audit/application/use-cases/audit.use-case.ts`, 2026-11-29.
- `AuditRubricService` (214 lines) holds `precondition`, `gaps`, `inventoryRow`, `appliesOwnershipReview`, `warningTitle`, `missingEntities`, `entitySchemas`, `parseRubric`, `checkGeneric`, `loadRubric` and `loadDocuments`. These are the rubric's own rules over its rows. `AuditFunnelService.inspect` (177 lines) batches files per folder, asks the model through a callback, and narrows candidates to spans. Source: `factory/audit/domain/services/*.ts`, 2026-11-29.
- `domain-rules-catch-corruption` adds `--full` and checklists to this use case, and `names-say-what-they-are` renames the ledger's `touched` and summary. So this change comes after both. Source: those plans, 2026-11-29.

## Decisions

- The rubric is an entity whose identity is the fingerprint of its accepted rows, which the ledger already computes (`rubricHash`). A pass judged under another fingerprint is another rubric. @by:agent
- A round of questions is an entity (`AuditRoundEntity`), because it changes as answers arrive: it yields the questions of its next batch (`nextQuestions()`) and takes the answers (`record(answers)`) until it has no batch left (`isFinished`). The model is asked by the use case through the repository, never from the domain. Callbacks into the domain were discarded: they hid I/O inside a service. @by:agent
- The scope is a value object built from the listed files and the rows. It answers `domainFiles`, `coreCount` and `toJudge(ledger, full)`. @by:agent
- The report's lines are built by the controller from the use case's result (after `controllers-only-translate`), not by the use case. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The rubric is a domain object

**Seams**

```ts
// factory/audit/domain/value-objects/rubric-row.value-object.ts
export class RubricRowValueObject { readonly id: string; readonly question: string; readonly folders: string[]; readonly checklist: string[]; readonly crossFile: boolean; readonly verdict: "accepted" | "rejected"; constructor(props: RubricRowParams); appliesTo(file: AuditFileParams): boolean; }
// factory/audit/domain/entities/rubric.entity.ts
export class RubricEntity {
  readonly id: string; readonly rows: RubricRowValueObject[];
  static fromDocuments(documents: AuditRubricResponse[], packages: string[], hashContent: (content: string) => string): RubricEntity;
  static precondition(key: string | undefined, rubrics: string[], keyVariable: string): string | undefined;
  askedRows(): RubricRowValueObject[]; inventoryRow(): RubricRowValueObject | undefined;
  gapsFor(selected: number, coreFiles: number): string[];
  missingEntities(paths: string[]): AuditFindingValueObject[];
  warningTitle(row: RubricRowValueObject, file: AuditFileParams, inventory: AuditFileParams[]): string;
}
```

**Tests**

- `test/unit/audit/domain/entities/rubric.entity.test.ts` takes over every case of `audit-rubric.service.test.ts`, and the old file is deleted.
- `test/unit/audit/domain/value-objects/rubric-row.value-object.test.ts` (new): `appliesTo` holds for a file in one of the row's folders and not otherwise.

- [ ] app-domain: write `RubricRowSchema` and `RubricRowParams` in `factory/audit/domain/schemas/rubric-row.schema.ts`
- [ ] app-domain: write `RubricRowValueObject` with `appliesTo` in `factory/audit/domain/value-objects/rubric-row.value-object.ts`
- [ ] app-domain: write `RubricSchema` (identity `id` first, documented) in `factory/audit/domain/schemas/rubric.schema.ts`
- [ ] app-domain: write `RubricEntity` in `factory/audit/domain/entities/rubric.entity.ts`, moving `parseRubric`, `checkGeneric`, `loadRubric` and `loadDocuments` into `fromDocuments` and its private methods
- [ ] app-domain: move `precondition`, `gaps`, `inventoryRow`, `appliesOwnershipReview`, `warningTitle`, `missingEntities` and `entitySchemas` from `AuditRubricService` into `RubricEntity`
- [ ] app-domain: delete `factory/audit/domain/services/audit-rubric.service.ts`
- [ ] app-domain: move `test/unit/audit/domain/services/audit-rubric.service.test.ts` to `test/unit/audit/domain/entities/rubric.entity.test.ts`, and write `rubric-row.value-object.test.ts`
- [ ] app-domain: verify the phase: `pnpm run test -- test/unit/audit`

### Phase 2: The scope and the rounds replace the funnel

**Seams**

```ts
// factory/audit/domain/value-objects/audit-scope.value-object.ts
export class AuditScopeValueObject { readonly files: AuditFileParams[]; readonly domainFiles: AuditFileParams[]; constructor(props: AuditScopeParams); get coreCount(): number; toJudge(ledger: AuditLedgerEntity, rubric: RubricEntity, full: boolean): AuditFileParams[]; }
// factory/audit/domain/entities/audit-round.entity.ts
export class AuditRoundEntity {
  readonly id: string; // identity: the rubric's id and the pass's commit
  static open(rubric: RubricEntity, files: AuditFileParams[], settings: AuditSettingsParams): AuditRoundEntity;
  nextQuestions(): { state: string; questions: AuditQuestionParams[]; locations: string[] } | undefined;
  record(answers: AuditAnswersResponse, outline: AuditSpanParams[][]): void;
  get isFinished(): boolean;
  findings(): AuditFindingValueObject[];
}
```

**Tests**

- `test/unit/audit/domain/entities/audit-round.entity.test.ts` takes over every case of `audit-funnel.service.test.ts`, driving the round with `nextQuestions` and `record` in place of the `ask` callback, and the old file is deleted.
- `test/unit/audit/domain/value-objects/audit-scope.value-object.test.ts` (new): `toJudge` returns every file with `full`, only touched files without it, and every file under a new rubric id.

- [ ] app-domain: write `AuditScopeSchema` and `AuditScopeValueObject` in `factory/audit/domain/schemas/audit-scope.schema.ts` and `factory/audit/domain/value-objects/audit-scope.value-object.ts`, moving the domain-file and core-count selection out of `AuditUseCase`
- [ ] app-domain: write `AuditRoundSchema` (identity `id` first, documented) in `factory/audit/domain/schemas/audit-round.schema.ts`
- [ ] app-domain: write `AuditRoundEntity` in `factory/audit/domain/entities/audit-round.entity.ts`, moving the batching, question building, candidate narrowing and threshold of `AuditFunnelService.inspect` into `open`, `nextQuestions`, `record` and `findings`
- [ ] app-domain: delete `factory/audit/domain/services/audit-funnel.service.ts` and the empty `services` folder
- [ ] app-domain: move `test/unit/audit/domain/services/audit-funnel.service.test.ts` to `test/unit/audit/domain/entities/audit-round.entity.test.ts`, and write `audit-scope.value-object.test.ts`
- [ ] app-domain: verify the phase: `pnpm run test -- test/unit/audit`

### Phase 3: The use case only orchestrates

**Seams**

```ts
// factory/audit/application/use-cases/audit.use-case.ts
export class AuditUseCase {
  constructor(repository: AuditRepositoryInterface);
  execute(input: AuditInputParams): Promise<AuditResultParams>; // findings, incomplete reasons, counts; no lines
}
```

**Tests**

- `test/acceptance/audit/audit.feature.test.ts` passes unchanged.
- `test/integration/audit/audit-repository.test.ts` passes unchanged.

- [ ] app-domain: rewrite `AuditUseCase.execute`: check `RubricEntity.precondition`, read the rubrics, packages and files, hydrate `RubricEntity`, `AuditScopeValueObject` and `AuditLedgerEntity`, loop `AuditRoundEntity.nextQuestions` → `repository.askQuestions` → `record` until `isFinished`, save the pass, and return `AuditResultParams`
- [ ] app-domain: remove the `funnel` and `rubric` fields and the `byRange` helper from `AuditUseCase`, moving the ordering of findings to `AuditRoundEntity.findings`
- [ ] cli-framework: build the report lines in `AuditController` from `AuditResultParams` (each finding's `format()`, the ledger's `generateSummary`, the incomplete reasons), returning them as `ControllerResult.lines`
- [ ] app-domain: run `pnpm run factory:dev line audit --full` with the key set and confirm S12, S25, S28, S31 and S32 raise no warning on `factory/audit`, recording any under Feedback
- [ ] modules: verify the phase: `pnpm run check`

## Feedback

- `factory-runs-on-its-last-release`, 2026-11-29: Edgar approved this plan on 2026-11-29. `approved_at` is held back until release 1.0.1 is installed, because release 1.0.0 generates tests from every ready change and its completion gate held the first change to this change's scenarios. Restore `approved_at: 2026-11-29` when this change starts.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
