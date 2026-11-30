---
name: process-owns-its-work-centers
description: Engineering models a process as an entity with its own identity whose work centers are value objects it holds, instead of an aggregate over a work-center entity.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# The process owns its work centers

## Goal

A process is an entity, `ProcessEntity`, with an identity as its first field, so that one day each user's processes can be stored and tracked. Its work centers are `WorkCenterValueObject`s that exist only inside it, the way an invoice's lines live inside the invoice. `ProcessAggregate` and `WorkCenterEntity` disappear. The static helpers that take a list of workstreams instead of a process become instance methods. Behaviour does not change.

## Findings

- The person asked what real object joins a process and its work center. They noted a work center cannot exist without a process and only needs the process's id, so "this aggregate would become an entity". They added that a process would need an id if each user could store processes with their own phases, and that thinking of how it would be stored in DynamoDB, with one item per access pattern, helps identify entities. Source: capture 20261129-120647, 32:32–37:36, frames 3228, 3561 and 3711.
- They pointed to PMBiller's biller module as the model. There `Invoice` is the only entity (it has `id`), and its header and lines are value objects (`InvoiceHeader`, `InvoiceLine`) built inside it. There is no aggregate. Source: `~/Documents/dev/work/suscripciones-elpais-subscriptions-pmbiller/modules/biller/app/src/domain/`, 2026-11-29.
- `ProcessAggregate` holds `name`, `base`, `description`, `pilot` and `workCenters: WorkCenterEntity[]`. `WorkCenterEntity` holds `id`, `parts` and `waitsFor` and has no method. The process has no identity field other than `name`. Source: `factory/engineering/domain/aggregates/process.aggregate.ts`, `factory/engineering/domain/entities/work-center.entity.ts`, 2026-11-29.
- `ProcessAggregate` has five public statics taking `ws: Workstream[]` (`upstream`, `runOrder`, `mayRunTogether`, `ownerOf`, `withUpstream`) besides its instance methods `cycle`, `executionOrder`, `prerequisites` and `mayRunTogether`. Source: same file, 2026-11-29.
- S26 asks that an entity's schema start with its identifying attribute, with a comment documenting the identity. Source: `RUBRIC.md`, 2026-11-29.
- Eight files name `ProcessAggregate` or `WorkCenterEntity`. Source: grep, 2026-11-29.

## Decisions

- Work centers become value objects: they have no life outside their process, and they are compared by what they hold. @by:agent
- The five statics over `Workstream[]` become instance methods of a process built with `ProcessEntity.ofWorkstreams`. Keeping the statics was discarded: they are the process's own logic taking its parts as an argument. @by:agent
- S27 ("a context with a domain has no entity") stays satisfied, because `ProcessEntity` is the context's entity. @by:agent
- The process carries a separate `id`, first in its schema, set to the name for the schemas the package ships, so a stored process can be renamed without losing its identity. Using the name as identity was discarded. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The process is an entity holding value objects

**Seams**

```ts
// factory/engineering/domain/schemas/process.schema.ts
export const ProcessSchema: z.ZodObject<{ id /* identity: the process's name in the catalog that ships it */; name; base; description; pilot; workCenters: z.ZodArray<z.ZodCustom<WorkCenterValueObject>> }>;
// factory/engineering/domain/value-objects/work-center.value-object.ts
export class WorkCenterValueObject { readonly id: string; readonly parts: PartValueObject[]; readonly waitsFor: string[]; constructor(props: WorkCenterParams); waitsOn(other: string): boolean; }
// factory/engineering/domain/entities/process.entity.ts
export class ProcessEntity {
  static from(response: ProcessResponse): ProcessEntity;
  static ofTopology(name: string, topology: Topology): ProcessEntity;
  static ofWorkstreams(workstreams: Workstream[]): ProcessEntity;
  upstreamOf(workCenter: string): string[]; runOrder(): string[]; ownerOf(layer: string): Workstream | undefined; withUpstream(workCenter: string): Workstream[];
  cycle(): string[] | undefined; executionOrder(): WorkCenterValueObject[]; prerequisites(workCenter: string): WorkCenterValueObject[]; mayRunTogether(left: string, right: string): boolean;
}
```

**Tests**

- `test/unit/engineering/domain/entities/process.entity.test.ts` takes over every case of `process.aggregate.test.ts`, including those of the former statics now called on a process, and the old file is deleted.
- `test/unit/engineering/domain/value-objects/work-center.value-object.test.ts` (new): `waitsOn` is true for an id in `waitsFor` and false otherwise.

- [x] app-domain: add `id`, documented as identity, as the first field of `ProcessSchema` and of the process record schema in `process.schema.ts`
- [x] app-domain: write `WorkCenterValueObject` with `waitsOn` in `factory/engineering/domain/value-objects/work-center.value-object.ts`, validated by the existing work-center schema
- [x] app-domain: delete `factory/engineering/domain/entities/work-center.entity.ts`
- [x] app-domain: write `ProcessEntity` in `factory/engineering/domain/entities/process.entity.ts`, moving `from`, `ofTopology`, `cycle`, `executionOrder`, `prerequisites`, `mayRunTogether` and the private `workCenter` from `ProcessAggregate`
- [x] app-domain: turn `ProcessAggregate.ofWorkstreams` into the public `ProcessEntity.ofWorkstreams`, and `upstream`, `runOrder`, `ownerOf` and `withUpstream` into instance methods
- [x] app-domain: delete `factory/engineering/domain/aggregates/process.aggregate.ts` and its folder
- [x] app-domain: update `list-processes.use-case.ts` to hydrate `ProcessEntity` (the line preparation never reads a process)
- [x] infrastructure: set `id` from the catalog name in `catalog.adapter.ts` and declare it in `ProcessResponseSchema`, then update `plant.adapter-interface.ts`'s reference to `ProcessAggregate`
- [x] modules: update every caller of the five former statics (`grep -rn 'ProcessAggregate\.' factory schemas test`) to build a process with `ProcessEntity.ofWorkstreams` and call the instance method
- [x] app-domain: move the cases of `test/unit/engineering/domain/aggregates/process.aggregate.test.ts` to `test/unit/engineering/domain/entities/process.entity.test.ts`, delete the old file, and write `work-center.value-object.test.ts`
- [x] infrastructure: update `test/integration/engineering/process-repository.test.ts` for `id`
- [x] app-domain: check the model against a key-value store, as the person asked: write under Feedback the item `ProcessEntity` would be stored as (key `id`, work centers, parts and standards embedded), and confirm with `grep -rn 'WorkCenterValueObject' factory` that no use case reads a work center without its process
- [x] modules: verify the phase: `pnpm run check`

## Feedback

A key-value store can hold the process in one item, keyed by `id`. Each work center embeds its parts and standards.

```json
{
  "id": "clean-cli",
  "name": "clean-cli",
  "base": "clean-core",
  "description": "Backend line",
  "workCenters": [
    {
      "id": "app-domain",
      "waitsFor": [],
      "parts": [
        {
          "name": "domain",
          "standards": [{ "id": "validate-props", "title": "Validate props" }]
        }
      ]
    }
  ]
}
```

References to `WorkCenterValueObject` in product code are confined to the process model, its schema and the value object's declaration. Use cases read work centers through the process.
- **the verify phase**: `work-center.schema.ts` already described the value object's fields, and `prepare-line.use-case.ts` never reads a process, so neither changed. The tasks now name only what they changed.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
