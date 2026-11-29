---
name: guard-opens-rules-to-changes
description: A project can restrict parts of its tree that are not a product's code, so that only a change in implementation writes them; this repository restricts its schemas, packages and tools.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# The guard opens the rules only to a change

## Goal

A project can name restricted areas in `factory.config.ts`. A restricted area is writable while some change is in implementation, of any schema, and refused otherwise. This repository restricts `schemas/`, `packages/`, `tools/`, `install.sh` and `.github/`, so no agent rewrites a rule, a package or the release outside a change. Restricting does not open the harness.

## Findings

- The write guard sorts a path as harness (a protected area), product (a line's root) or outside. Outside is always allowed. Source: `WriteBoundaryAggregate.resolve`, `factory/change-control/domain/aggregates/write-boundary.aggregate.ts`, 2026-11-29.
- `factory.config.ts` ignores `schemas/**`, `packages/**`, `tools/**`, `openspec/**`, `docs/**`, `dist/**`, `test/schemas/**` and `.github/**`, and declares one line `factory/*`. So the rules, the packages and the release workflow are outside and writable with no change. Source: `factory.config.ts`, 2026-11-29.
- A protected area added by a project is refused even during `implement` (requirement "A project protects more of its tree and unprotects none"), so it cannot hold code that changes go on editing. Source: `openspec/specs/factory/change-control/authorize-write/spec.md`, 2026-11-29.
- Product code opens only to a change whose schema has workstreams. A `spec-plan` change, which is how rule changes have been planned, opens no product path. Source: the same spec, requirement "Product code opens only to a change whose schema builds it", 2026-11-29.
- `factory.config.ts` is part of the harness ("the person edits it"), so an agent cannot add the restricted areas to this repository's configuration. Source: `factory/change-control/framework/layout.json`, 2026-11-29.
- In the session, the person asked why the agent "is able to skip so many things, or rewrites the rules to skip them", and asked for a security layer for it. Source: capture 20261129-120647, 00:24–00:38.

## Decisions

- The new kind is called a restricted area, after the plant's areas you enter only with an active work order. `guardedAreas` was discarded: every part of the guard guards something. @by:agent
- A restricted area opens to a change of any schema, because rule changes are planned with `spec-plan`. Treating `schemas/` as product code of the `factory` line was discarded: it would force every rule change into `clean-cli`. @by:person
- When a path is both harness and restricted, the harness wins. The order of `resolve` stays harness, then restricted, then product. @by:agent
- The guard reads the work orders for a restricted path as it does for a product path, and never for harness or outside paths. @by:agent
- On this repository, the restriction takes effect one release after this change, when `factory-runs-on-its-last-release` installs it. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The guard knows restricted areas

**Seams**

```ts
// factory/shared/domain/schemas/configuration.schema.ts
export type RestrictedAreaAddition = { name: string; paths: string[]; guidance: string };
export type ProjectConfig = Overrides & { /* … */ restrictedAreas?: RestrictedAreaAddition[] };

// factory/change-control/domain/schemas/restricted-area.schema.ts
export const RestrictedAreaSchema: z.ZodObject<{ name: z.ZodString; paths: z.ZodArray<z.ZodString>; guidance: z.ZodString }>;
export type RestrictedAreaProps = z.infer<typeof RestrictedAreaSchema>;

// factory/change-control/domain/value-objects/restricted-area.value-object.ts
export class RestrictedAreaValueObject {
  readonly name: string; readonly paths: string[]; readonly guidance: string;
  constructor(props: RestrictedAreaProps);
  covers(path: string): boolean;
}

// factory/change-control/domain/schemas/write-boundary.schema.ts
export const PathKind: { Harness: "harness"; Restricted: "restricted"; Outside: "outside"; Product: "product" };
// WriteBoundary gains restrictedAreas: RestrictedAreaProps[]
```

**Tests**

- `test/unit/change-control/domain/value-objects/restricted-area.value-object.test.ts` (new): `covers` matches a path under each listed path and nothing else.
- `test/unit/change-control/domain/aggregates/write-boundary.aggregate.test.ts`: four new cases. A restricted path is refused with 0 started orders, allowed with one `spec-plan` order and allowed with one `clean-cli` order. A path in both a protected and a restricted area is refused as harness.
- `test/acceptance/change-control/authorize-write.feature.test.ts`, regenerated from the delta spec. It runs the two new outlines and the modified "reads no work order" outline.

- [x] app-domain: write `RestrictedAreaSchema` and `RestrictedAreaProps` in `factory/change-control/domain/schemas/restricted-area.schema.ts`
- [x] app-domain: write `RestrictedAreaValueObject` with `covers(path)` in `factory/change-control/domain/value-objects/restricted-area.value-object.ts`, matching paths as `ProtectedAreaValueObject.covers` does
- [x] app-domain: add `Restricted` to `PathKind` and to `PathResolutionSchema` (carrying the area), and `restrictedAreas` to `WriteBoundarySchema` and `WriteBoundaryAggregateSchema`, in `write-boundary.schema.ts`
- [x] app-domain: in `WriteBoundaryAggregate.from`, build each `RestrictedAreaValueObject` from the record
- [x] app-domain: in `WriteBoundaryAggregate.resolve`, return `Restricted` for a path a restricted area covers, after the harness check and before the line lookup
- [x] app-domain: make `needsReleasedWorkOrders` return true for a `Restricted` path as well as a `Product` one
- [x] app-domain: in `refusalOf`, refuse a `Restricted` path only when no order is started, with the reason `<path> belongs to <area> and no change is in implementation: start with the \`plan\` phase. <guidance>`
- [x] app-domain: write `restricted-area.value-object.test.ts` and the four aggregate cases under **Tests**
- [x] app-domain: verify the phase: `pnpm run test -- test/unit/change-control`

### Phase 2: The configuration reaches the guard

**Seams**

```ts
// factory/change-control/infrastructure/adapter-interfaces/write-boundary.adapter-interface.ts
// the boundary record the adapter returns gains restrictedAreas: RestrictedAreaAddition[]
```

**Tests**

- `test/integration/change-control/write-boundary-repository.test.ts`: a configuration with `restrictedAreas` yields a boundary record holding them, and one without yields `[]`.
- `test/schemas/config.test.ts`: `defineFactory` keeps `restrictedAreas` as written.

- [x] app-domain: add `RestrictedAreaAddition` and `restrictedAreas?` to `ProjectConfig` in `factory/shared/domain/schemas/configuration.schema.ts`, and exclude it from the merged defaults the way `protectedAreas` is
- [x] infrastructure: add `restrictedAreas` to the record of `write-boundary.adapter-interface.ts`, and parse it in `write-boundary.repository-implementation.ts`
- [x] cli-framework: in `change-control.composition.ts`, pass `config?.restrictedAreas ?? []` into the configuration the controller reads, beside `protectedAreas`
- [x] app-domain: write the steps `projectRestrictsArea`, `changesInImplementationWithSchema` and `refusalNamesArea` in `test/acceptance/change-control/authorize-write.feature.steps.ts`
- [x] app-domain: regenerate the gauge with `pnpm run factory:dev gauge make` (or `pnpm exec factory gauge make` if `factory-runs-on-its-last-release` is not yet merged) and confirm the three outlines run
- [x] infrastructure: add the two integration cases and the `config.test.ts` case under **Tests**
- [x] modules: verify the phase: `pnpm run check`

### Phase 3: This repository restricts its rules

**Seams**

```ts
// factory.config.ts — written by the person
restrictedAreas: [
  { name: "rules", paths: ["schemas"], guidance: "a rule changes through a change: plan it first" },
  { name: "packages", paths: ["packages"], guidance: "a package changes through a change: plan it first" },
  { name: "build tools", paths: ["tools", "install.sh"], guidance: "the build changes through a change: plan it first" },
  { name: "release", paths: [".github"], guidance: "the release changes through a change: plan it first" },
],
```

**Tests**

- `test/schemas/config.test.ts`: this repository's `factory.config.ts` declares those four restricted areas.

- [x] modules: ask Edgar to add the `restrictedAreas` above to `factory.config.ts`, and wait for that edit, because the guard refuses the file to agents
- [x] modules: add the check of this repository's four restricted areas to `test/schemas/config.test.ts`
- [x] modules: with the working tree's guard (`pnpm run factory:dev write authorize` fed a hook input for `schemas/clean-cli/schema.ts`), confirm it refuses with no change in implementation and allows while this change is in implementation; record both outputs under Feedback
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- Phase 3 hook probe for `schemas/clean-cli/schema.ts` using `pnpm run factory:dev write authorize`:
  - Without a change in implementation, in a temporary project with the same configuration, exit 2:

    ```text
    schemas/clean-cli/schema.ts belongs to rules and no change is in implementation: start with the `plan` phase. a rule changes through a change: plan it first
    ```

  - With `guard-opens-rules-to-changes` in implementation, exit 0 with no guard message.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
