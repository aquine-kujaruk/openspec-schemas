---
name: plant-owns-its-areas
description: Change control models the plant with its lines, protected areas and restricted areas, instead of an artificial write boundary, and the hook parsing leaves the domain.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# The plant owns its areas

## Goal

In change control, the plant decides whether a write is allowed. `PlantAggregate` holds the plant's root, its lines, its protected areas and its restricted areas, and answers `authorize(paths, startedWorkOrders)`. `WriteBoundaryAggregate`, its schema and the change-control `PlantEntity` it wrapped disappear. Turning a hook's JSON into file paths leaves the domain for the CLI framework. Every member of the plant that no other file calls is private. Behaviour does not change: the `authorize-write` spec holds as it is.

## Findings

- The person rejected "write boundary": "in real factories I don't think there is anything like a write boundary… a factory expert would not understand it". Their intuition was that it is all a plant, an entity that by definition has its attributes and its protected areas, so the plant alone should be instantiated. Either the aggregate is an artificial object made to keep the plant clean, or the plant does not hold enough. Source: capture 20261129-120647, 19:41–21:54, frames 1771 and 2117.
- `WriteBoundaryAggregate` holds `plant: PlantEntity` and `protectedAreas: ProtectedAreaValueObject[]`. `PlantEntity` holds `root` and `lines: LineEntity[]` and answers `manufactureAt(path)`. The aggregate's `authorize`, `resolve` and refusals only combine the two. Source: `factory/change-control/domain/aggregates/write-boundary.aggregate.ts`, `factory/change-control/domain/entities/plant.entity.ts`, 2026-11-29.
- `writeRequestOfHook` lives in `domain/schemas/write-request.schema.ts` but reads Claude Code's hook JSON (`tool_input.file_path`, `notebook_path`, `command` patches). Its only caller is `change-control.composition.ts`. The person said it does not make sense there. Source: frame 2278 (capture, 23:04); `grep writeRequestOfHook`, 2026-11-29.
- The person asked that a member never called from outside be private. Source: capture, 18:56–19:04.
- `guard-opens-rules-to-changes` adds restricted areas to the same aggregate, and `controllers-only-translate` deletes `change-control.composition.ts`, so this change comes after both. Source: those plans, 2026-11-29.

## Decisions

- Hook parsing moves to `factory/shared/framework/hook-input.ts` as `filesOfHook(input)`, beside the other hook reading. Keeping it as a domain value object was discarded: it parses a transport, not the plant. @by:agent
- `WriteBoundaryRepositoryInterface` becomes `PlantRepositoryInterface` with `readPlant(): Promise<PlantResponse>`. The adapter and repository are renamed to `PlantAdapter` and `PlantRepositoryImplementation` in change control. @by:agent
- The plant is `PlantAggregate`, the root of its lines and areas, as S11 asks of an object composing several entities and value objects. `PlantEntity` holding them all was discarded. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The plant decides writes

**Seams**

```ts
// factory/change-control/domain/schemas/plant.schema.ts
export const PlantSchema: z.ZodObject<{ root; lines; protectedAreas; restrictedAreas }>;
export type PlantParams = z.infer<typeof PlantSchema>;
// factory/change-control/domain/aggregates/plant.aggregate.ts
export class PlantAggregate {
  readonly root: string; readonly lines: LineEntity[];
  readonly protectedAreas: ProtectedAreaValueObject[]; readonly restrictedAreas: RestrictedAreaValueObject[];
  constructor(props: PlantParams);
  static from(response: PlantResponse): PlantAggregate;
  needsReleasedWorkOrders(paths: string[]): boolean;
  authorize(paths: string[], started: ReleasedWorkOrderParams[]): AuthorizationValueObject;
}
```

**Tests**

- `test/unit/change-control/domain/aggregates/plant.aggregate.test.ts` takes over every case of `write-boundary.aggregate.test.ts`, renamed, and the file it replaces is deleted.
- `test/acceptance/change-control/authorize-write.feature.test.ts` passes unchanged.

- [x] app-domain: write `PlantSchema` with `root`, `lines`, `protectedAreas` and `restrictedAreas` in `factory/change-control/domain/schemas/plant.schema.ts`, replacing its current content
- [x] app-domain: write `PlantAggregate` in `factory/change-control/domain/aggregates/plant.aggregate.ts`, moving `authorize`, `needsReleasedWorkOrders`, the path resolution and the refusals from `WriteBoundaryAggregate`, and `manufactureAt` from `PlantEntity` as a private method
- [x] app-domain: make private every member of `PlantAggregate` that no other file calls, checked with `grep` over `factory/` and `test/`
- [x] app-domain: delete `write-boundary.aggregate.ts`, `write-boundary.schema.ts` and `factory/change-control/domain/entities/plant.entity.ts`, moving `PathKind` and `PathResolution` into `plant.schema.ts`
- [x] app-domain: make `AuthorizeWriteUseCase` hydrate `PlantAggregate.from(response)` and ask it to authorize
- [x] app-domain: move the cases of `test/unit/change-control/domain/aggregates/write-boundary.aggregate.test.ts` to `plant.aggregate.test.ts` and delete the old file
- [x] app-domain: verify the phase: `pnpm run test -- test/unit/change-control test/acceptance/change-control`

### Phase 2: The plant is read as a plant, and the hook leaves the domain

**Seams**

```ts
// factory/change-control/application/repository-interfaces/plant.repository-interface.ts
export interface PlantRepositoryInterface { readPlant(): Promise<PlantResponse>; projectPath(file: string): string | null; }
// factory/shared/framework/hook-input.ts
export const filesOfHook: (input: unknown) => string[];
```

**Tests**

- `test/integration/change-control/plant-repository.test.ts` (renamed from `write-boundary-repository.test.ts`) passes with the new names.
- `test/schemas/hook-input.test.ts` (moved from `test/unit/change-control/domain/schemas/write-request.schema.test.ts`) keeps every case of `writeRequestOfHook` for `filesOfHook`.

- [x] infrastructure: rename `write-boundary.repository-interface.ts` to `plant.repository-interface.ts` with `PlantRepositoryInterface.readPlant`
- [x] infrastructure: rename `write-boundary.adapter-interface.ts` to `plant.adapter-interface.ts`, with `PlantResponseSchema` and `PlantResponse`
- [x] adapters: rename `write-boundary.adapter.ts` to `plant.adapter.ts` with `PlantAdapter`
- [x] infrastructure: rename `write-boundary.repository-implementation.ts` to `plant.repository-implementation.ts` with `PlantRepositoryImplementation`
- [x] infrastructure: rename the integration test to `test/integration/change-control/plant-repository.test.ts` and the in-memory repository under `test/acceptance/change-control/repositories/`
- [x] cli-framework: move `writeRequestOfHook` from `factory/change-control/domain/schemas/write-request.schema.ts` to `filesOfHook` in `factory/shared/framework/hook-input.ts`, delete `write-request.schema.ts`, and call it from `ChangeControlController`
- [x] cli-framework: move `write-request.schema.test.ts` to `test/schemas/hook-input.test.ts`
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- **the verify phase**: The hook-input test lives in `test/schemas/hook-input.test.ts`: `factory/shared/framework` is not core, so a unit test under `test/unit/shared/framework/` breaks unit-test-targets-core-file. The task now names where it is.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
