---
name: names-say-what-they-are
description: Identifiers are whole words, schema-inferred types end in Params, adapter responses end in Response, and domain members read as what the object does; the factory is renamed to match.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# Names say what they are

## Goal

A reader knows what a name is without opening its file. No identifier is shorter than three characters except `i`, `j` and `id`. A decision model flags abbreviations. Every type inferred from a schema ends in `Params`, and every type an adapter interface returns ends in `Response`. The decision model also checks that an entity's, aggregate's or value object's public members read as what the real thing does or is. The factory follows all of these.

## Findings

- In the session the person showed `p` and `from`/`to` in `audit-finding.schema.ts`, and `(a, b)` in `byRange` in `audit.use-case.ts`, and asked that a name of one or two characters, or an abbreviation, never be written except `i`/`j` in a loop, and that it be "heavily penalised, deterministically or with the decision model". Source: capture 20261129-120647, 09:38–10:09, frames 976 and 381.
- The person asked that every inferred type end in `Params` "with rules" (`WriteRequestParams`, `ReleaseWorkOrderParams`), and that adapter-interface types end in `Response`. Source: capture, 15:36–16:15 and 27:12–27:34.
- The person read `touched` and `summary` on `AuditLedgerEntity` and asked for `isTouched` and a verb such as `generateSummary`, so that the object reads like a dog that walks: "this has to be set in stone in the rules and the skill, and the decision judge should stand over it with a whip". Source: capture, 08:29–09:30.
- The factory declares 237 identifiers of one or two characters other than `i`/`j`, by a rough grep of `const`/`let` declarations, arrow parameters and schema fields. Source: `grep -rnoE` over `factory/`, 2026-11-29.
- 115 types in `factory/` come from `z.infer`, `z.input` or `z.output` and none ends in `Params`: audit 9, change-control 13, engineering 10, floor 10, inspection 31, maintenance 12, planning 6, shared 22, standardization 2. Most end in `Props`. Source: grep of `export type X = z.infer`, 2026-11-29.
- None of the 59 non-interface types under `factory/*/infrastructure/adapter-interfaces` ends in `Response`. Source: grep, 2026-11-29.
- oxlint 1.93, already a dependency, reports `eslint(id-length)` for one-letter names when run with `-D id-length`. Source: `pnpm exec oxlint -A all -D id-length` on a scratch file, 2026-11-29.
- The rubric's questions cannot name product vocabulary such as `order`, `invoice` or `payment`. Source: `schemas/shared/cores/clean-core/review/RUBRIC.md`, header, 2026-11-29.
- The scaffolds and examples name inferred types `InvoiceProps` (55 times) and `InvoiceBookProps` (15), so the examples change with the rule. Source: grep over `schemas/**/*.md`, 2026-11-29.

## Decisions

- `id` is allowed as the identity of an entity besides `i` and `j`. Allowing every two-letter English word (`to`, `at`, `of`) was discarded, because the person asked for no name of two characters. `from`/`to` become `firstLine`/`lastLine`. The person approved keeping `id`. @by:person
- `identifiers-are-words` runs oxlint's `id-length` with `min: 3` and exceptions `i`, `j` and `id`, over the core and the framework. A hand-written regex was discarded because it misses destructuring and parameters. @by:agent
- Abbreviations go to a decision-model rubric row (S29), because no list of abbreviations is complete. @by:agent
- `Props` becomes `Params` everywhere, the scaffolds included. The constructor parameter stays `props`. @by:agent
- Members reading as behaviour go to rubric row S30, judged per domain file. @by:agent

## Open questions

## Architecture decisions

### Decision: names-say-what-they-are · A name says what it is without opening its file

@adds @area:product @topic:naming @applies:domain,application,infrastructure,framework @enforced:identifiers-are-words,inferred-type-ends-in-params,adapter-response-ends-in-response,S29,S30 @by:person

An identifier SHALL spell whole words and be at least three characters long, except `i`, `j` and `id`. A type inferred from a schema SHALL end in `Params`, and a type an adapter interface returns SHALL end in `Response`. The public members of a domain object SHALL read as what the real thing does (a verb) or is (`is`, `has`, `can`, or a noun for what it holds).

**Why** Short and abbreviated names, `Props`-for-everything and members such as `touched` made the factory's own code unreadable to the person who reviews it (capture 20261129-120647).

**Alternatives** Leave naming to review: discarded, because it was already there and was skipped.

**Consequences** Every project's names change when it installs the release: doctor reports the new rules as `outdated` and offers an `adapt-to-rules` change.

## Procedures

## Screens

## Phases

### Phase 1: The rules and the rubric exist

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts
{ id: "identifiers-are-words" } // oxlint id-length { min: 3, exceptions: ["i", "j", "id"] }
// schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts
{ id: "inferred-type-ends-in-params" }
// schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.rules.ts
{ id: "adapter-response-ends-in-response" }
```

**Tests**

- The generated suites of `modules`, `domain` and `infrastructure` run the new cases `one-letter-parameter`, `two-letter-schema-field`, `inferred-type-props`, `inferred-type-bare-name` and `adapter-returns-record`, and the reference module of each layer keeps every rule.
- The rubric evidence records S29 (`abbreviated-names` yes, `spelled-names` no) and S30 (`state-named-as-noun` yes, `members-read-as-acts` no).

- [x] modules: write `identifiers-are-words` in `schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts`, running oxlint `id-length` with `min: 3` and exceptions `i`, `j` and `id` over the configured core and framework folders, so a name shorter than three characters there is a finding
- [x] modules: write the case `one-letter-parameter` under `## identifiers-are-words` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`, whose `expect` block says the rule flags it
- [x] modules: write the case `two-letter-schema-field` under `## identifiers-are-words` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: write `inferred-type-ends-in-params` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts`, so an exported type whose right side is `z.infer`, `z.input` or `z.output` and whose name does not end in `Params` is a finding
- [x] app-domain: write the case `inferred-type-props` under `## inferred-type-ends-in-params` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: write the case `inferred-type-bare-name` under `## inferred-type-ends-in-params` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it
- [x] infrastructure: write `adapter-response-ends-in-response` in `schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.rules.ts`, so a type or schema exported from `adapter-interfaces` that a method returns and whose name does not end in `Response` (`ResponseSchema` for the schema) is a finding
- [x] infrastructure: write the case `adapter-returns-record` under `## adapter-response-ends-in-response` in `schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.examples.md`, whose `expect` block says the rule flags it
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/shared/cores/clean-core/workstreams/app-domain/acceptance.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/shared/cores/clean-core/workstreams/app-domain/unit.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/clean-react/workstreams/react-framework/framework.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] app-domain: rename every `…Props` type to `…Params` in `schemas/clean-react/workstreams/react-framework/ui.examples.md`, keeping the constructor parameter `props`, so its reference keeps `inferred-type-ends-in-params`
- [x] infrastructure: rename the adapter-interface record types returned by a method to `…Response` in `schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.examples.md`, so its reference keeps `adapter-response-ends-in-response`
- [x] infrastructure: rename the adapter-interface record types returned by a method to `…Response` in `schemas/shared/cores/clean-core/workstreams/adapters/adapters.examples.md`, so its reference keeps `adapter-response-ends-in-response`
- [x] modules: add row S29 to `schemas/shared/cores/clean-core/review/RUBRIC.md` with the question in the modules delta and the layers `domain, application, infrastructure, framework`
- [x] modules: write the case `S29 · abbreviated-names` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`, expecting `yes`
- [x] modules: write the case `S29 · spelled-names` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`, expecting `no`
- [x] app-domain: add row S30 to `schemas/shared/cores/clean-core/review/RUBRIC.md`: "Read only the names of the public members of this entity, aggregate or value object. Does any of them fail to say what the real thing does or is: a verb for an action, is/has/can for a state, a noun for what it holds?", with the layers `domain/entities, domain/aggregates, domain/value-objects`
- [x] app-domain: write the case `S30 · state-named-as-noun` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` (a `touched` getter and a `summary()` that builds text), expecting `yes`
- [x] app-domain: write the case `S30 · members-read-as-acts` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, expecting `no`
- [x] modules: regenerate `schemas/shared/cores/clean-core/workstreams/modules/modules.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the two new `identifiers-are-words` cases
- [x] modules: refresh `schemas/shared/cores/clean-core/workstreams/modules/modules.scores.json` with `pnpm run factory:dev expect modules`
- [x] app-domain: refresh `schemas/shared/cores/clean-core/workstreams/app-domain/domain.scores.json` with `pnpm run factory:dev expect domain`
- [x] infrastructure: refresh `schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.scores.json` with `pnpm run factory:dev expect infrastructure`
- [x] modules: record in `modules.scores.json` the score of the case S29 · abbreviated-names, measured with `pnpm run factory:dev expect modules --case S29/abbreviated-names --changed`, at 95 % or more
- [x] modules: record in `modules.scores.json` the score of the case S29 · spelled-names, measured with `pnpm run factory:dev expect modules --case S29/spelled-names --changed`, at 95 % or more
- [x] app-domain: record in `domain.scores.json` the score of the case S30 · state-named-as-noun, measured with `pnpm run factory:dev expect domain --case S30/state-named-as-noun --changed`, at 95 % or more
- [x] app-domain: record in `domain.scores.json` the score of the case S30 · members-read-as-acts, measured with `pnpm run factory:dev expect domain --case S30/members-read-as-acts --changed`, at 95 % or more
- [x] app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` one sentence teaching `inferred-type-ends-in-params`
- [x] app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` one sentence teaching rubric row S30
- [x] infrastructure: add to `schemas/shared/cores/clean-core/workstreams/infrastructure/SKILL.md` one sentence teaching `adapter-response-ends-in-response`
- [x] modules: add to `schemas/shared/cores/clean-core/workstreams/modules/SKILL.md` one sentence teaching `identifiers-are-words`
- [x] modules: add to `schemas/shared/cores/clean-core/workstreams/modules/SKILL.md` one sentence teaching rubric row S29
- [x] modules: verify the phase: run `pnpm run test -- schemas/shared/cores/clean-core`; it exits 0

### Phase 2: The factory's types end in Params and Response

**Seams**

```ts
// e.g. factory/change-control/domain/schemas/write-request.schema.ts
export type WriteRequestParams = z.infer<typeof WriteRequestSchema>;
// e.g. factory/change-control/infrastructure/adapter-interfaces/write-boundary.adapter-interface.ts
export const WriteBoundaryRecordResponseSchema: z.ZodObject<…>;
export type WriteBoundaryRecordResponse = z.infer<typeof WriteBoundaryRecordResponseSchema>;
```

**Tests**

- No new suite: `pnpm run factory:dev line check` keeps `inferred-type-ends-in-params` and `adapter-response-ends-in-response` on every module.

- [x] app-domain: rename the type `AuditFindingProps` declared in `factory/audit/domain/schemas/audit-finding.schema.ts` to `AuditFindingParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditLedgerProps` declared in `factory/audit/domain/schemas/audit-ledger.schema.ts` to `AuditLedgerParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditFile` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `AuditFileParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditPass` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `AuditPassParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditQuestion` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `AuditQuestionParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditRow` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `AuditRowParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditRubric` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `AuditRubricParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuditSource` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `AuditSourceParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `LoadedAuditRow` declared in `factory/audit/domain/schemas/audit-material.schema.ts` to `LoadedAuditRowParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `AuthorizationProps` declared in `factory/change-control/domain/schemas/authorization.schema.ts` to `AuthorizationParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Refusal` declared in `factory/change-control/domain/schemas/authorization.schema.ts` to `RefusalParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `LineProps` declared in `factory/change-control/domain/schemas/line.schema.ts` to `LineParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PlantProps` declared in `factory/change-control/domain/schemas/plant.schema.ts` to `PlantParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProtectedAreaProps` declared in `factory/change-control/domain/schemas/protected-area.schema.ts` to `ProtectedAreaParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `RestrictedAreaProps` declared in `factory/change-control/domain/schemas/restricted-area.schema.ts` to `RestrictedAreaParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WorkOrderProps` declared in `factory/change-control/domain/schemas/work-order.schema.ts` to `WorkOrderParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PathResolution` declared in `factory/change-control/domain/schemas/write-boundary.schema.ts` to `PathResolutionParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ReleasedWorkOrder` declared in `factory/change-control/domain/schemas/write-boundary.schema.ts` to `ReleasedWorkOrderParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WritableLine` declared in `factory/change-control/domain/schemas/write-boundary.schema.ts` to `WritableLineParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WriteBoundary` declared in `factory/change-control/domain/schemas/write-boundary.schema.ts` to `WriteBoundaryParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WriteBoundaryAggregateProps` declared in `factory/change-control/domain/schemas/write-boundary.schema.ts` to `WriteBoundaryAggregateParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WriteRequest` declared in `factory/change-control/domain/schemas/write-request.schema.ts` to `WriteRequestParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PartProps` declared in `factory/engineering/domain/schemas/part.schema.ts` to `PartParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Folders` declared in `factory/engineering/domain/schemas/process.schema.ts` to `FoldersParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProcessProps` declared in `factory/engineering/domain/schemas/process.schema.ts` to `ProcessParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProcessRecord` declared in `factory/engineering/domain/schemas/process.schema.ts` to `ProcessRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Defect` declared in `factory/engineering/domain/schemas/sample.schema.ts` to `DefectParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `SampleProps` declared in `factory/engineering/domain/schemas/sample.schema.ts` to `SampleParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StandardId` declared in `factory/engineering/domain/schemas/standard-id.schema.ts` to `StandardIdParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StandardProps` declared in `factory/engineering/domain/schemas/standard.schema.ts` to `StandardParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WorkCenterId` declared in `factory/engineering/domain/schemas/work-center-id.schema.ts` to `WorkCenterIdParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WorkCenterProps` declared in `factory/engineering/domain/schemas/work-center.schema.ts` to `WorkCenterParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Day` declared in `factory/floor/domain/schemas/day.schema.ts` to `DayParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DecidedBy` declared in `factory/floor/domain/schemas/decision.schema.ts` to `DecidedByParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DecisionProps` declared in `factory/floor/domain/schemas/decision.schema.ts` to `DecisionParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DrawingRevisionProps` declared in `factory/floor/domain/schemas/drawing-revision.schema.ts` to `DrawingRevisionParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `RequirementChange` declared in `factory/floor/domain/schemas/drawing-revision.schema.ts` to `RequirementChangeParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `FeedbackProps` declared in `factory/floor/domain/schemas/feedback.schema.ts` to `FeedbackParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `OperationProps` declared in `factory/floor/domain/schemas/operation.schema.ts` to `OperationParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PlanProps` declared in `factory/floor/domain/schemas/plan.schema.ts` to `PlanParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StageProps` declared in `factory/floor/domain/schemas/stage.schema.ts` to `StageParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WorkOrderProps` declared in `factory/floor/domain/schemas/work-order.schema.ts` to `WorkOrderParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DefectProps` declared in `factory/inspection/domain/schemas/defect.schema.ts` to `DefectParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DrawingProps` declared in `factory/inspection/domain/schemas/drawing.schema.ts` to `DrawingParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DrawingRecord` declared in `factory/inspection/domain/schemas/drawing.schema.ts` to `DrawingRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Scenario` declared in `factory/inspection/domain/schemas/drawing.schema.ts` to `ScenarioParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `GaugeProps` declared in `factory/inspection/domain/schemas/gauge.schema.ts` to `GaugeParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `FinalInspection` declared in `factory/inspection/domain/schemas/inspect-work-order.schema.ts` to `FinalInspectionParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Finding` declared in `factory/inspection/domain/schemas/inspect-work-order.schema.ts` to `FindingParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `GaugeReport` declared in `factory/inspection/domain/schemas/inspect-work-order.schema.ts` to `GaugeReportParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `InspectionDrawings` declared in `factory/inspection/domain/schemas/inspect-work-order.schema.ts` to `InspectionDrawingsParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ResourceRun` declared in `factory/inspection/domain/schemas/inspect-work-order.schema.ts` to `ResourceRunParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Workstream` declared in `factory/inspection/domain/schemas/inspect-work-order.schema.ts` to `WorkstreamParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `CheckFailure` declared in `factory/inspection/domain/schemas/quality-certificate.schema.ts` to `CheckFailureParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `E2eResult` declared in `factory/inspection/domain/schemas/quality-certificate.schema.ts` to `E2eResultParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `InspectionVerdict` declared in `factory/inspection/domain/schemas/quality-certificate.schema.ts` to `InspectionVerdictParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProcedureEvidence` declared in `factory/inspection/domain/schemas/quality-certificate.schema.ts` to `ProcedureEvidenceParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `QualityCertificateProps` declared in `factory/inspection/domain/schemas/quality-certificate.schema.ts` to `QualityCertificateParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `QualityControlRunProps` declared in `factory/inspection/domain/schemas/quality-control-run.schema.ts` to `QualityControlRunParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `QualityControlRunRecord` declared in `factory/inspection/domain/schemas/quality-control-run.schema.ts` to `QualityControlRunRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `RuleConformance` declared in `factory/inspection/domain/schemas/rules-ledger.schema.ts` to `RuleConformanceParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `RulesLedger` declared in `factory/inspection/domain/schemas/rules-ledger.schema.ts` to `RulesLedgerParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ScenarioResultProps` declared in `factory/inspection/domain/schemas/scenario-result.schema.ts` to `ScenarioResultParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ClassDecl` declared in `factory/inspection/domain/schemas/source-shape.schema.ts` to `ClassDeclParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Import` declared in `factory/inspection/domain/schemas/source-shape.schema.ts` to `ImportParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Param` declared in `factory/inspection/domain/schemas/source-shape.schema.ts` to `ParamParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `BuildingStage` declared in `factory/inspection/domain/schemas/stage-hold.schema.ts` to `BuildingStageParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StageHoldProps` declared in `factory/inspection/domain/schemas/stage-hold.schema.ts` to `StageHoldParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StageRecord` declared in `factory/inspection/domain/schemas/stage-hold.schema.ts` to `StageRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `TaskProofProps` declared in `factory/inspection/domain/schemas/task-proof.schema.ts` to `TaskProofParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentNotes` declared in `factory/maintenance/domain/schemas/equipment-reading.schema.ts` to `EquipmentNotesParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentPlace` declared in `factory/maintenance/domain/schemas/equipment-reading.schema.ts` to `EquipmentPlaceParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentReading` declared in `factory/maintenance/domain/schemas/equipment-reading.schema.ts` to `EquipmentReadingParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentRepair` declared in `factory/maintenance/domain/schemas/equipment-reading.schema.ts` to `EquipmentRepairParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentProps` declared in `factory/maintenance/domain/schemas/equipment.schema.ts` to `EquipmentParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentRecord` declared in `factory/maintenance/domain/schemas/equipment.schema.ts` to `EquipmentRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `MaintenanceItemProps` declared in `factory/maintenance/domain/schemas/maintenance-item.schema.ts` to `MaintenanceItemParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `MaintenanceReportProps` declared in `factory/maintenance/domain/schemas/maintenance-report.schema.ts` to `MaintenanceReportParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `EquipmentProcedure` declared in `factory/maintenance/domain/schemas/procedure-reading.schema.ts` to `EquipmentProcedureParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProcedureNeed` declared in `factory/maintenance/domain/schemas/procedure-reading.schema.ts` to `ProcedureNeedParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProcedureRun` declared in `factory/maintenance/domain/schemas/procedure-reading.schema.ts` to `ProcedureRunParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `RuleConformance` declared in `factory/maintenance/domain/schemas/rule-conformance.schema.ts` to `RuleConformanceParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PlanFeedback` declared in `factory/planning/domain/schemas/plan-text.schema.ts` to `PlanFeedbackParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PlanTextProps` declared in `factory/planning/domain/schemas/plan-text.schema.ts` to `PlanTextParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Finding` declared in `factory/planning/domain/schemas/work-order-assessment.schema.ts` to `FindingParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Judged` declared in `factory/planning/domain/schemas/work-order-assessment.schema.ts` to `JudgedParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `JudgementRequest` declared in `factory/planning/domain/schemas/work-order-assessment.schema.ts` to `JudgementRequestParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Verdict` declared in `factory/planning/domain/schemas/work-order-assessment.schema.ts` to `VerdictParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Change` declared in `factory/shared/domain/schemas/change-record.schema.ts` to `ChangeParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Runner` declared in `factory/shared/domain/schemas/configuration.schema.ts` to `RunnerParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `LineName` declared in `factory/shared/domain/schemas/line-name.schema.ts` to `LineNameParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `LineRootsProps` declared in `factory/shared/domain/schemas/line-roots.schema.ts` to `LineRootsParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `LineProps` declared in `factory/shared/domain/schemas/line.schema.ts` to `LineParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Fallow` declared in `factory/shared/domain/schemas/line-types.schema.ts` to `FallowParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `LanguageServer` declared in `factory/shared/domain/schemas/line-types.schema.ts` to `LanguageServerParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Topology` declared in `factory/shared/domain/schemas/line-types.schema.ts` to `TopologyParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Vetoed` declared in `factory/shared/domain/schemas/line-types.schema.ts` to `VetoedParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Block` declared in `factory/shared/domain/schemas/plan-document.schema.ts` to `BlockParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `DeltaRequirement` declared in `factory/shared/domain/schemas/plan-document.schema.ts` to `DeltaRequirementParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Plan` declared in `factory/shared/domain/schemas/plan-document.schema.ts` to `PlanParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Tag` declared in `factory/shared/domain/schemas/plan-document.schema.ts` to `TagParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PlantProps` declared in `factory/shared/domain/schemas/plant.schema.ts` to `PlantParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `PlantRecord` declared in `factory/shared/domain/schemas/plant.schema.ts` to `PlantRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Platform` declared in `factory/shared/domain/schemas/platform.schema.ts` to `PlatformParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `ProcessName` declared in `factory/shared/domain/schemas/process-name.schema.ts` to `ProcessNameParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Review` declared in `factory/shared/domain/schemas/review.schema.ts` to `ReviewParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Consolidated` declared in `factory/shared/domain/schemas/standing-record.schema.ts` to `ConsolidatedParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `Standing` declared in `factory/shared/domain/schemas/standing-record.schema.ts` to `StandingParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WorkOrderName` declared in `factory/shared/domain/schemas/work-order-name.schema.ts` to `WorkOrderNameParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `WorkOrderRecord` declared in `factory/shared/domain/schemas/work-order-record.schema.ts` to `WorkOrderRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StandardizationProps` declared in `factory/standardization/domain/schemas/standardization.schema.ts` to `StandardizationParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the type `StandingRecordProps` declared in `factory/standardization/domain/schemas/standing-record.schema.ts` to `StandingRecordParams` with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `WriteBoundaryRecord` declared in `factory/change-control/infrastructure/adapter-interfaces/write-boundary.adapter-interface.ts` to `WriteBoundaryRecordResponse`, and its schema to `WriteBoundaryRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `EndToEndRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` to `EndToEndRecordResponse`, and its schema to `EndToEndRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `FileGaugeRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` to `FileGaugeRecordResponse`, and its schema to `FileGaugeRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `FinalInspectionRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` to `FinalInspectionRecordResponse`, and its schema to `FinalInspectionRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `InspectionCertificateRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` to `InspectionCertificateRecordResponse`, and its schema to `InspectionCertificateRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `InspectionRun` declared in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` to `InspectionRunResponse`, and its schema to `InspectionRunResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `GaugeRunRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/gherkin.adapter-interface.ts` to `GaugeRunRecordResponse`, and its schema to `GaugeRunRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `InspectionRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/lint.adapter-interface.ts` to `InspectionRecordResponse`, and its schema to `InspectionRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `RubricObservation` declared in `factory/inspection/infrastructure/adapter-interfaces/rubric-evidence.adapter-interface.ts` to `RubricObservationResponse`, and its schema to `RubricObservationResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `GateRecord` declared in `factory/inspection/infrastructure/adapter-interfaces/stage-hold.adapter-interface.ts` to `GateRecordResponse`, and its schema to `GateRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `EquipmentInstallation` declared in `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts` to `EquipmentInstallationResponse`, and its schema to `EquipmentInstallationResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `RuleConformanceRecord` declared in `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts` to `RuleConformanceRecordResponse`, and its schema to `RuleConformanceRecordResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `Raised` declared in `factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts` to `RaisedResponse`, and its schema to `RaisedResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] infrastructure: rename the type `StartedChange` declared in `factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts` to `StartedChangeResponse`, and its schema to `StartedChangeResponseSchema`, with a symbol rename; afterwards `pnpm run typecheck` passes
- [x] modules: verify the phase: run `pnpm run factory:dev line check`; it exits 0

### Phase 3: The factory's names are words

**Seams**

```ts
// no new signature
```

**Tests**

- No new suite: `identifiers-are-words` keeps on every module and rubric rows S29 and S30 raise no warning in `pnpm run factory:dev line audit`.

- [x] app-domain: rename the field `p` of `AuditFindingSchema` in `factory/audit/domain/schemas/audit-finding.schema.ts` to `probability`; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the field `from` of `AuditFindingSchema` in `factory/audit/domain/schemas/audit-finding.schema.ts` to `firstLine`; afterwards `pnpm run typecheck` passes
- [x] app-domain: rename the field `to` of `AuditFindingSchema` in `factory/audit/domain/schemas/audit-finding.schema.ts` to `lastLine`; afterwards `pnpm run typecheck` passes
- [x] app-domain: in `factory/audit/application/use-cases/audit.use-case.ts`, rename the parameters `(a, b)` of `byRange` to `(first, second)`
- [x] app-domain: rename the method `touched` of `AuditLedgerEntity` in `factory/audit/domain/entities/audit-ledger.entity.ts` to `selectTouched`; afterwards `pnpm run typecheck` passes
- [x] app-domain: in `factory/audit/domain/entities/audit-ledger.entity.ts`, rename the summary method to `generateSummary`, with every caller
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/application/use-cases/audit.use-case.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/domain/entities/audit-ledger.entity.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/domain/schemas/audit-finding.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/domain/schemas/audit-material.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/domain/services/audit-funnel.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/domain/services/audit-rubric.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/audit/domain/value-objects/audit-finding.value-object.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/audit/framework/audit.composition.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/audit/framework/controllers/audit.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/audit/infrastructure/adapters/typescript.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/audit/infrastructure/repository-implementations/audit.repository-implementation.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/change-control/framework/controllers/change-control.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/engineering/domain/aggregates/process.aggregate.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/engineering/framework/controllers/engineering.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/engineering/infrastructure/adapter-interfaces/plant.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/engineering/infrastructure/adapters/catalog.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/engineering/infrastructure/adapters/plant.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/floor/domain/aggregates/work-order.aggregate.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/floor/domain/schemas/decision.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/floor/domain/schemas/drawing-revision.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/floor/domain/value-objects/decision.value-object.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/floor/framework/controllers/floor.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/inspection/domain/entities/final-inspection.entity.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/inspection/domain/schemas/scenario-result.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/inspection/domain/services/architecture-standards.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/inspection/domain/services/rule-conformance.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/inspection/domain/value-objects/scenario-result.value-object.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/inspection/framework/controllers/inspection.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/inspection/framework/inspection.composition.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapter-interfaces/architecture-samples.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapter-interfaces/lint.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapter-interfaces/rubric-evidence.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapters/architecture-samples.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapters/drawing-projection.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapters/gauge-run.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapters/gherkin.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapters/lint.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/inspection/infrastructure/adapters/rubric-evidence.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/maintenance/domain/services/equipment-inspection.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/maintenance/domain/services/suspect-procedure.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/maintenance/framework/controllers/maintenance.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/maintenance/infrastructure/adapters/equipment.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/maintenance/infrastructure/repository-implementations/equipment.repository-implementation.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/planning/application/use-cases/assess-work-order.use-case.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/planning/domain/entities/plan-text.entity.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/planning/domain/services/work-order-assessment.service.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/planning/framework/controllers/planning.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/planning/infrastructure/adapters/decision-judge.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/shared/domain/schemas/configuration.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/shared/domain/schemas/io.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/shared/domain/schemas/line-types.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/shared/domain/schemas/plan-document.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/shared/domain/schemas/standing-record.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/shared/domain/schemas/validation.schema.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/shared/framework/command.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/shared/framework/router/cli.ts` to words, so `identifiers-are-words` reports nothing there
- [x] infrastructure: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapter-interfaces/terminal.adapter-interface.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapters/decision-model.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapters/environment.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapters/file-system.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapters/openspec.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapters/process.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] adapters: rename the identifiers shorter than three characters in `factory/shared/infrastructure/adapters/terminal.adapter.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: rename the identifiers shorter than three characters in `factory/standardization/domain/aggregates/standardization.aggregate.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/standardization/framework/controllers/standardization.controller.ts` to words, so `identifiers-are-words` reports nothing there
- [x] cli-framework: rename the identifiers shorter than three characters in `factory/standardization/framework/sagas/standardize.saga.ts` to words, so `identifiers-are-words` reports nothing there
- [x] app-domain: confirm that `pnpm run factory:dev line audit`, run with the key set, prints no S29 or S30 warning
- [x] modules: verify the phase: run `pnpm run check`; it exits 0

## Feedback

- **the person**: The decision model refused 31 of 42 tasks under task-is-one-step. Edgar chose to split the plan: one task per file, rename or command, each naming what is true once done. Phase 2's renames are listed per schema file and adapter interface from the code; Phase 3 has one task per file that oxlint id-length flags (402 findings in 70 files). Goal and Decisions are unchanged.
- `identifiers-are-words` is an archunit rule that runs oxlint's `id-length` (`min: 3`, exceptions `i`, `j`, `id`) once over the modules root and flags each file it reports: the factory attributes an oxlint finding to a rule only by an id written in its message, and `id-length` writes none. Its examples therefore record the tool `archunit`.
- The reference module broke `identifiers-are-words` in its scaffolds (the type parameter `S` of `validateSchema` and `HttpApiAdapter`, `at` in `InMemoryInvoiceAdapter`); they are now `Schema` and `index`, in `domain.examples.md`, `adapters.examples.md` and the two `clean-react` examples.
- The modules delta carries no wording for S29, so the row asks: "Read only the identifiers this file declares: classes, methods, parameters, variables and properties. Answer yes only if at least one of them is a shortened form of an English word, such as cfg for config, msg for message, idx for index, ctx for context or tmp for temporary. Answer no if every identifier is a complete English word or a compound of complete words; i, j and id count as complete."
- S30 keeps the plan's question. Its `state-named-as-noun` case measured 94 % (pass with a warning, 90–95 %), not 95 %: variants measured 55–94 %, the model being unsteady on this question; `members-read-as-acts` measured 98 %, and S29's cases 100 % and 97 %.
- `tools/test-setup.ts` exports the developer's key for the rubric tests, so `stage-start-repository.test.ts` and `implementer/generated-from-changes.ts`, which run the factory in scratch projects, had the decision model judge their fixture tasks (`task-is-one-step`, since `plan-tasks-small-and-checkable`) and failed with a key present. Both now run the factory with `OPENAI_API_KEY` empty, as CI does.
- Phase 2's renames were made with TypeScript's rename over the whole program (`factory`, `schemas`, `test`, `tools`, `packages`), so every importer and every re-export of `factory/sdk.ts` follows; `pnpm run typecheck` passes. Its closing `pnpm run factory:dev line check` holds `inferred-type-ends-in-params` and `adapter-response-ends-in-response` on every module, and fails only on `identifiers-are-words`, which Phase 3 clears file by file.
- `AuditLedgerEntity.touched` is a method that selects the files touched since the last pass, not a boolean getter, so it became `selectTouched`: `isTouched` would name a state it does not return.
- Phase 3's renames were made with TypeScript's rename, one per identifier oxlint's `id-length` reported (381), each name chosen from the identifier's type or role and refused when the enclosing function already used it; no rename creates a shadow that captures an outer name (checked with oxlint `no-shadow` per name). The audit fields became `probability`, `firstLine` and `lastLine` in `AuditFindingSchema`, `AuditSpan` and the TypeScript adapter's spans. The rubric baseline's `by` became `decidedBy`, and the committed `*.scores.json` were migrated; a scenario's `by` became `vouchedBy`; `Io` became `Terminal`.
- `pnpm run factory:dev line audit` with the key raised S29 on `ctx` and `tmp`, now `context` and `temporary`, and on `importsOf` in `architecture-standards.service.ts`, whose short names are Node's `posix` and `dirname`, which the file imports and does not declare. The second run printed no S29 or S30 warning. Both runs ended `incomplete` on a missing model answer for S26 at `factory/inspection/domain/schemas/drawing.schema.ts`, a row this change does not touch.
- **the implement phase**: AuditLedgerEntity.touched is a method returning the files touched since the last pass, not a getter; the task renames it selectTouched instead of isTouched. No phase undone.
- **the verify phase**: Verify read the rubric case ids S29/… and S30/… in backticks as file paths. The four evidence tasks now name the case without backticks; each still names its scores file and its command. No phase undone. The path heuristic of verify takes any backticked text with a slash for a path, which a later change should narrow.
- Reviewer repair, approved by Edgar on 2026-11-30: the decision model refused S26 on `factory/inspection/domain/schemas/drawing.schema.ts` (a schema file with no entity), reproduced with main's version of the file too, so every full review ended `incomplete`; the ledger had hidden it on main by judging only touched files. S26's question now ends "Answer no for a schema file that defines no entity." It answers 0.73, 0.82 and 0.05 on three schema files without an entity (below the 0.85 warning threshold), and its cases measure 99 % (`undocumented-identity`) and 95 % (`reference`).
- The review ran over the whole factory for the first time, because S29 and S30 changed the rubric, and raised 58 warnings, none of S29 or S30: 42 S28 on the domain services of `factory/maintenance` (`equipment-inspection`, `equipment-installation`, `suspect-procedure`) and `factory/planning` (`work-order-assessment`, `reading-copy`); 12 S24 on blank lines in `equipment.adapter.ts`, `plan-document.schema.ts`, `openspec.adapter.ts`, `process.adapter.ts` and three standardization files; 3 S10 on raw records in `reading-artifact.repository-implementation.ts`, `environment.adapter.ts` and `process.adapter.ts`; 1 S19 in `make-reading-copies.use-case.ts`. Each sits in code this change only renamed, and each holds on main, where the ledger had judged only touched files. They are left for the changes that own those concerns (`domain-rules-catch-corruption`, `plant-owns-its-areas`, `process-owns-its-work-centers`, `audit-without-services`, `adapters-parse-what-they-read`).

## Next step

Implement every phase in order, after the changes before it in the implementation order.
