---
change: plant-owns-its-areas
verdict: verified
digest: 60168af35242f1778338ab26c2498046cb68b6a3257de16f60ddc26caae3a821
---

# Evidence of plant-owns-its-areas

## Scenarios

None.

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| app-domain: write `PlantSchema` with `root`, `lines`, `protectedAreas` and `restrictedAreas` in `factory/change-control/domain/schemas/plant.schema.ts`, replacing its current content | `factory/change-control/domain/schemas/plant.schema.ts` | changed |
| app-domain: write `PlantAggregate` in `factory/change-control/domain/aggregates/plant.aggregate.ts`, moving `authorize`, `needsReleasedWorkOrders`, the path resolution and the refusals from `WriteBoundaryAggregate`, and `manufactureAt` from `PlantEntity` as a private method | `factory/change-control/domain/aggregates/plant.aggregate.ts` | changed |
| app-domain: make private every member of `PlantAggregate` that no other file calls, checked with `grep` over `factory/` and `test/` | `factory`, `test` | changed |
| app-domain: delete `write-boundary.aggregate.ts`, `write-boundary.schema.ts` and `factory/change-control/domain/entities/plant.entity.ts`, moving `PathKind` and `PathResolution` into `plant.schema.ts` | `write-boundary.aggregate.ts`, `write-boundary.schema.ts`, `factory/change-control/domain/entities/plant.entity.ts`, `plant.schema.ts` | changed |
| app-domain: move the cases of `test/unit/change-control/domain/aggregates/write-boundary.aggregate.test.ts` to `plant.aggregate.test.ts` and delete the old file | `test/unit/change-control/domain/aggregates/write-boundary.aggregate.test.ts`, `plant.aggregate.test.ts` | changed |
| infrastructure: rename `write-boundary.repository-interface.ts` to `plant.repository-interface.ts` with `PlantRepositoryInterface.readPlant` | `write-boundary.repository-interface.ts`, `plant.repository-interface.ts` | changed |
| infrastructure: rename `write-boundary.adapter-interface.ts` to `plant.adapter-interface.ts`, with `PlantResponseSchema` and `PlantResponse` | `write-boundary.adapter-interface.ts`, `plant.adapter-interface.ts` | changed |
| adapters: rename `write-boundary.adapter.ts` to `plant.adapter.ts` with `PlantAdapter` | `write-boundary.adapter.ts`, `plant.adapter.ts` | changed |
| infrastructure: rename `write-boundary.repository-implementation.ts` to `plant.repository-implementation.ts` with `PlantRepositoryImplementation` | `write-boundary.repository-implementation.ts`, `plant.repository-implementation.ts` | changed |
| infrastructure: rename the integration test to `test/integration/change-control/plant-repository.test.ts` and the in-memory repository under `test/acceptance/change-control/repositories/` | `test/integration/change-control/plant-repository.test.ts`, `test/acceptance/change-control/repositories` | changed |
| cli-framework: move `writeRequestOfHook` from `factory/change-control/domain/schemas/write-request.schema.ts` to `filesOfHook` in `factory/shared/framework/hook-input.ts`, delete `write-request.schema.ts`, and call it from `ChangeControlController` | `factory/change-control/domain/schemas/write-request.schema.ts`, `factory/shared/framework/hook-input.ts`, `write-request.schema.ts` | changed |
| cli-framework: move `write-request.schema.test.ts` to `test/schemas/hook-input.test.ts` | `write-request.schema.test.ts`, `test/schemas/hook-input.test.ts` | changed |

## Procedures

None.
