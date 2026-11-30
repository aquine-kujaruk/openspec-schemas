---
change: process-owns-its-work-centers
verdict: verified
digest: 146eb8e930ea48a38a18259140da84c431e0519f02630f16d245d61f9af9140f
---

# Evidence of process-owns-its-work-centers

## Scenarios

None.

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| app-domain: add `id`, documented as identity, as the first field of `ProcessSchema` and of the process record schema in `process.schema.ts` | `process.schema.ts` | changed |
| app-domain: write `WorkCenterValueObject` with `waitsOn` in `factory/engineering/domain/value-objects/work-center.value-object.ts`, validated by the existing work-center schema | `factory/engineering/domain/value-objects/work-center.value-object.ts` | changed |
| app-domain: delete `factory/engineering/domain/entities/work-center.entity.ts` | `factory/engineering/domain/entities/work-center.entity.ts` | changed |
| app-domain: write `ProcessEntity` in `factory/engineering/domain/entities/process.entity.ts`, moving `from`, `ofTopology`, `cycle`, `executionOrder`, `prerequisites`, `mayRunTogether` and the private `workCenter` from `ProcessAggregate` | `factory/engineering/domain/entities/process.entity.ts` | changed |
| app-domain: delete `factory/engineering/domain/aggregates/process.aggregate.ts` and its folder | `factory/engineering/domain/aggregates/process.aggregate.ts` | changed |
| app-domain: update `list-processes.use-case.ts` to hydrate `ProcessEntity` (the line preparation never reads a process) | `list-processes.use-case.ts` | changed |
| infrastructure: set `id` from the catalog name in `catalog.adapter.ts` and declare it in `ProcessResponseSchema`, then update `plant.adapter-interface.ts`'s reference to `ProcessAggregate` | `catalog.adapter.ts`, `plant.adapter-interface.ts` | changed |
| app-domain: move the cases of `test/unit/engineering/domain/aggregates/process.aggregate.test.ts` to `test/unit/engineering/domain/entities/process.entity.test.ts`, delete the old file, and write `work-center.value-object.test.ts` | `test/unit/engineering/domain/aggregates/process.aggregate.test.ts`, `test/unit/engineering/domain/entities/process.entity.test.ts`, `work-center.value-object.test.ts` | changed |
| infrastructure: update `test/integration/engineering/process-repository.test.ts` for `id` | `test/integration/engineering/process-repository.test.ts` | changed |

## Procedures

None.
