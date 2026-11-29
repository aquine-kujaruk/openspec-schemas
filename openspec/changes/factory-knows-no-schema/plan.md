---
name: factory-knows-no-schema
description: Nothing in the factory's modules names this repository's schemas, layers, workstreams, rubric rows or harness layout; they arrive as catalogues and parameters from the installed package, and a test keeps it so.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
---

# The factory knows no schema

## Goal

The factory's modules, every layer of them, are generic. Everything that belongs to Edgar's way of building comes in as a catalogue or a parameter read from the installed package: the schemas, their layers and folders, their workstreams, the rubric's rows and the harness layout. Someone else can install the factory with their own schema and their own layers and nothing breaks. A test keeps the line: no string literal in `factory/` names a schema, a workstream, a layer folder or a rubric row of `schemas/`. The rule is a standing decision, set in stone.

## Findings

- The person said: "in all the modules (these are modules of the factory) there can never be, neither in the application nor in the domain, nor even in the infrastructure and the framework, anything that couples it to my implementation of the factory… everything that is my factory, with my rules, with what the layers are, belongs at the level of my schema… if not, I release it publicly and it starts failing for everyone. This has to be set in stone." They also said "my schema is leaking here; anyone can come with the schema and the layers they like". Source: capture 20261129-120647, 04:16–04:29 and 28:44–29:46.
- `AuditUseCase` compares row ids with `"S26"` twice and lists the folders `["domain"]` and `["domain", "application", "infrastructure", "framework"]`. `AuditRubricService` compares with `"S27"` and `"S28"`, and finds entities with `/domain/` and `/^entities\/.+\.entity\.ts$/`. Source: `factory/audit/application/use-cases/audit.use-case.ts` lines 57–75, `factory/audit/domain/services/audit-rubric.service.ts` lines 40–84, 2026-11-29.
- `CatalogAdapter` defaults a product's schema to `"clean-cli"`. Source: `factory/engineering/infrastructure/adapters/catalog.adapter.ts` line 799, 2026-11-29.
- The harness layout (`openspec/specs`, `openspec/adr`, `.claude/skills`, `.codex`, …) lives in `factory/change-control/framework/layout.json`, inside a factory module, although it describes the specification tool and the agents the package installs. Source: that file; `layout.ts` line 25, 2026-11-29.
- A sweep for layer, role and schema names used as strings (not imports) under `factory/` finds them only in the audit use case, the catalog adapter and, as an HTTP header, the decision-model adapter. Source: grep over `factory/**/*.ts` excluding imports, 2026-11-29.
- `audit-without-services` moves the rubric logic into `RubricEntity`, so this change edits that entity and comes after it. Source: its plan, 2026-11-29.

## Decisions

- A row's special treatment becomes a declared kind (`entity-schema`, `inventory`, `ownership`) in a new `Kind` column of the rubric. Keeping the ids configurable in `factory.config.ts` was discarded: the rubric already belongs to the schema. @by:agent
- The domain folder and the entity suffix come from the core's layout of folders and roles, read through the catalog, which already knows each layer's folder. @by:agent
- With no schema named, a product takes the project's default schema from `openspec/config.yaml`, which doctor already requires. A hard-coded default was discarded. @by:agent
- The harness layout moves to `schemas/shared/layout.json`. The build copies it into the package, and change control reads it from the installed package through its adapter. @by:agent
- `test/schemas/factory-knows-no-schema.test.ts` builds the forbidden names from `schemas/`: schema names, workstream ids, layer folders and rubric ids. It fails on any string literal in `factory/**/*.ts` equal to one of them, `factory/sdk.ts` and `factory/plant.ts` excepted because they are the declared seams. @by:agent

## Open questions

## Architecture decisions

### Decision: factory-knows-no-schema · The factory's modules are generic over every schema

@adds @area:product @topic:genericity @applies:domain,application,infrastructure,framework @enforced:factory-knows-no-schema-test,review-reads-row-kinds @by:person

No file of the factory's modules SHALL name a schema, a layer folder, a workstream, a rubric row or a harness path of the package it ships with. They SHALL arrive as catalogues and parameters read from the installed package or the project's configuration.

**Why** The factory is meant to be released for anyone's schemas. Code that names Edgar's would fail every other user (capture 20261129-120647).

**Alternatives** Ship the factory and the schemas as one coupled product: discarded, because the person wants the factory public and the schemas their own.

**Consequences** A new behaviour tied to a schema needs a kind or a parameter the schema declares, not an `if` in the factory.

## Procedures

## Screens

## Phases

### Phase 1: The line is drawn and tested

**Seams**

```ts
// test/schemas/factory-knows-no-schema.test.ts
const forbiddenNames: () => Set<string>; // schemas, workstreams, layer folders, rubric ids, harness paths, read from schemas/
```

**Tests**

- `test/schemas/factory-knows-no-schema.test.ts` (new) lists every offending literal with its file and line. It is expected to fail until phase 3.

- [ ] modules: write `forbiddenNames` in `test/schemas/factory-knows-no-schema.test.ts`, reading schema names from `schemas/*/schema.ts`, workstream ids and layer folders from each `workstream.ts`, rubric ids from each `RUBRIC.md`, and harness paths from `layout.json`
- [ ] modules: write the test: parse each `factory/**/*.ts` but `sdk.ts` and `plant.ts` with the TypeScript compiler API, and report each string or template literal equal to a forbidden name
- [ ] modules: run `pnpm run test -- test/schemas/factory-knows-no-schema.test.ts` and record the offending literals under Feedback as the list phases 2 and 3 clear
- [ ] modules: verify the phase: `pnpm run typecheck`

### Phase 2: Rubric rows declare their kind

**Seams**

```ts
// factory/audit/domain/value-objects/rubric-row.value-object.ts
readonly kind?: "entity-schema" | "inventory" | "ownership";
// factory/audit/domain/entities/rubric.entity.ts
inventoryRow(): RubricRowValueObject | undefined; // by kind
ownershipRows(): RubricRowValueObject[];          // by kind
```

**Tests**

- `test/acceptance/audit/audit.feature.test.ts`, regenerated, runs `review-reads-row-kinds` with rows `X01`–`X04`.
- `test/unit/audit/domain/entities/rubric.entity.test.ts`: a row with kind `inventory` and any id is the inventory row.

- [ ] modules: add the `Kind` column to `schemas/shared/cores/clean-core/review/RUBRIC.md`, with `entity-schema` on S26, `inventory` on S27 and `ownership` on S28
- [ ] app-domain: read `Kind` into `RubricRowValueObject.kind` and its schema
- [ ] app-domain: in `RubricEntity`, replace the comparisons with `"S27"` and `"S28"` by the row's kind
- [ ] app-domain: in `AuditUseCase` and `AuditScopeValueObject`, replace the comparisons with `"S26"` by the `entity-schema` kind
- [ ] app-domain: write the steps `rubricRowOfKind` and `rowTreatedAs` in `test/acceptance/audit/audit.feature.steps.ts`, and run `pnpm run factory:dev gauge make`
- [ ] app-domain: verify the phase: `pnpm run test -- test/unit/audit test/acceptance/audit`

### Phase 3: Folders, defaults and layout come from the package

**Seams**

```ts
// factory/audit/infrastructure/adapter-interfaces/audit.adapter-interface.ts
coreLayout(root: string): CoreLayoutResponse; // { domainFolder: string; entitySuffix: string; coreFolders: string[] }
// factory/change-control/infrastructure/adapter-interfaces/plant.adapter-interface.ts
readLayout(): Promise<LayoutResponse>;        // from the installed package's layout.json
```

**Tests**

- `test/integration/audit/audit-repository.test.ts`: `coreLayout` returns the folders and suffix of a fixture core.
- `test/integration/change-control/plant-repository.test.ts`: the layout is read from a fixture package's `layout.json`.
- `test/schemas/factory-knows-no-schema.test.ts` passes.

- [ ] infrastructure: declare `coreLayout` and `CoreLayoutResponseSchema` in `audit.adapter-interface.ts`
- [ ] adapters: implement `coreLayout` in `audit.adapter.ts` from the catalog's description of the product's core layers
- [ ] app-domain: replace the folder literals in `AuditUseCase`/`AuditScopeValueObject` and the `/domain/` and `entities/…\.entity\.ts` patterns in `RubricEntity.missingEntities` with the values of `coreLayout`
- [ ] adapters: in `catalog.adapter.ts`, replace the `"clean-cli"` default with the project's default schema read from `openspec/config.yaml`
- [ ] modules: move `factory/change-control/framework/layout.json` to `schemas/shared/layout.json`, and make `tools/build.ts` copy it into the package's command
- [ ] adapters: read the layout from the installed package in change control's plant adapter, and delete `factory/change-control/framework/layout.ts` (or the `layout.schema.ts` that `controllers-only-translate` leaves), keeping its schema in the adapter interface
- [ ] infrastructure: add the two integration cases under **Tests**
- [ ] modules: verify the phase: `pnpm run check`

## Feedback

- `factory-runs-on-its-last-release`, 2026-11-29: Edgar approved this plan on 2026-11-29. `approved_at` is held back until release 1.0.1 is installed, because release 1.0.0 generates tests from every ready change and its completion gate held the first change to this change's scenarios. Restore `approved_at: 2026-11-29` when this change starts.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
