---
change: audit-without-services
verdict: verified
digest: e8ca0fd1dded3ced0d1ee8a6edf8c3f62f3405ac5f7547b7b57dba7fce856da3
---

# Evidence of audit-without-services

## Scenarios

None.

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| app-domain: write `RubricRowSchema` and `RubricRowParams` in `factory/audit/domain/schemas/rubric-row.schema.ts` | `factory/audit/domain/schemas/rubric-row.schema.ts` | changed |
| app-domain: write `RubricRowValueObject` with `appliesTo` in `factory/audit/domain/value-objects/rubric-row.value-object.ts` | `factory/audit/domain/value-objects/rubric-row.value-object.ts` | changed |
| app-domain: write `RubricSchema` (identity `id` first, documented) in `factory/audit/domain/schemas/rubric.schema.ts` | `factory/audit/domain/schemas/rubric.schema.ts` | changed |
| app-domain: write `RubricEntity` in `factory/audit/domain/entities/rubric.entity.ts`, moving `parseRubric`, `checkGeneric`, `loadRubric` and `loadDocuments` into `fromDocuments` and its private methods | `factory/audit/domain/entities/rubric.entity.ts` | changed |
| app-domain: delete `factory/audit/domain/services/audit-rubric.service.ts` | `factory/audit/domain/services/audit-rubric.service.ts` | changed |
| app-domain: move `test/unit/audit/domain/services/audit-rubric.service.test.ts` to `test/unit/audit/domain/entities/rubric.entity.test.ts`, and write `rubric-row.value-object.test.ts` | `test/unit/audit/domain/services/audit-rubric.service.test.ts`, `test/unit/audit/domain/entities/rubric.entity.test.ts`, `rubric-row.value-object.test.ts` | changed |
| app-domain: write `AuditScopeSchema` and `AuditScopeValueObject` in `factory/audit/domain/schemas/audit-scope.schema.ts` and `factory/audit/domain/value-objects/audit-scope.value-object.ts`, moving the domain-file and core-count selection out of `AuditUseCase` | `factory/audit/domain/schemas/audit-scope.schema.ts`, `factory/audit/domain/value-objects/audit-scope.value-object.ts` | changed |
| app-domain: write `AuditRoundSchema` (identity `id` first, documented) in `factory/audit/domain/schemas/audit-round.schema.ts` | `factory/audit/domain/schemas/audit-round.schema.ts` | changed |
| app-domain: write `AuditRoundEntity` in `factory/audit/domain/entities/audit-round.entity.ts`, moving the batching, question building, candidate narrowing and threshold of `AuditFunnelService.inspect` into `open`, `nextQuestions`, `record` and `findings` | `factory/audit/domain/entities/audit-round.entity.ts` | changed |
| app-domain: delete `factory/audit/domain/services/audit-funnel.service.ts` and the empty `services` folder | `factory/audit/domain/services/audit-funnel.service.ts` | changed |
| app-domain: move `test/unit/audit/domain/services/audit-funnel.service.test.ts` to `test/unit/audit/domain/entities/audit-round.entity.test.ts`, and write `audit-scope.value-object.test.ts` | `test/unit/audit/domain/services/audit-funnel.service.test.ts`, `test/unit/audit/domain/entities/audit-round.entity.test.ts`, `audit-scope.value-object.test.ts` | changed |

## Procedures

None.
