---
name: factory-knows-no-schema
description: Nothing in the factory's modules names this repository's schemas, layers, workstreams, rubric rows or harness layout; they arrive as catalogues and parameters from the installed package, and a test keeps it so.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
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
- Its three phases are one: `stage start` generates every acceptance test of the change at once, and the gate runs them when a phase closes, so the line, the row kinds and the layout can only pass together. @by:agent
- The domain layer declares its file roles (entity, aggregate, value object, service, schema: folder, file suffix, class suffix), and `coreLayout` carries them to the audit. A core that declares no roles gets no role-based review: no inventory finding, the ownership warning keeps its plain title, and no entity schema is singled out. @by:agent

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

### Phase 1: The line is drawn, and the factory keeps it

**Seams**

```ts
// test/schemas/factory-knows-no-schema.test.ts
const forbiddenNames: () => Set<string>; // schemas, workstreams, layer folders, rubric ids, harness paths, read from schemas/
```

**Tests**

- `test/schemas/factory-knows-no-schema.test.ts` (new) lists every offending literal with its file and line. It is expected to fail until phase 3.

- [x] modules: write `forbiddenNames` in `test/schemas/factory-knows-no-schema.test.ts`, reading schema names from each schema file, workstream ids and layer folders from each workstream file, rubric ids from each rubric, and harness paths from the layout file
- [x] modules: write the test: parse each `factory/**/*.ts` but the SDK and plant seams with the TypeScript compiler API, and report each string or template literal equal to a forbidden name
- [x] modules: run `pnpm run test -- test/schemas/factory-knows-no-schema.test.ts` and record the offending literals under Feedback as the list the later tasks clear

#### Rubric rows declare their kind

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

- [x] modules: add the `Kind` column to `schemas/shared/cores/clean-core/review/RUBRIC.md`, with `entity-schema` on S26, `inventory` on S27 and `ownership` on S28
- [x] app-domain: read `Kind` into `RubricRowValueObject.kind` and its schema
- [x] app-domain: in `RubricEntity`, replace the comparisons with `"S27"` and `"S28"` by the row's kind
- [x] app-domain: in `AuditUseCase` and `AuditScopeValueObject`, replace the comparisons with `"S26"` by the `entity-schema` kind
- [x] app-domain: write the steps `rubricRowOfKind` and `rowTreatedAs` in `test/acceptance/audit/audit.feature.steps.ts`, and run `pnpm run factory:dev gauge make`

#### Folders, defaults and layout come from the package

**Seams**

```ts
// factory/audit/infrastructure/adapter-interfaces/audit.adapter-interface.ts
coreLayout(root: string): CoreLayoutResponse; // { domainFolder: string; coreFolders: string[]; roles: Partial<Record<CoreRole, { folder: string; suffix: string; classSuffix?: string }>> }
type CoreRole = "entity" | "aggregate" | "value-object" | "service" | "schema";
// schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts — the domain Layer declares them
roles: Record<CoreRole, { folder: string; suffix: string; classSuffix?: string }>; // built from VOCABULARY and ROLE
// factory/change-control/infrastructure/adapter-interfaces/plant.adapter-interface.ts
readLayout(): Promise<LayoutResponse>;        // from the installed package's layout.json
```

**Tests**

- `test/integration/audit/audit-repository.test.ts`: `coreLayout` returns the folders and suffix of a fixture core.
- `test/integration/change-control/plant-repository.test.ts`: the layout is read from a fixture package's `layout.json`.
- `test/schemas/factory-knows-no-schema.test.ts` passes.

- [x] app-domain: expose `roles` on the domain layer in `domain.rules.ts`, built from `VOCABULARY` and `ROLE`, as an optional field of the layer type
- [x] infrastructure: declare `coreLayout` and `CoreLayoutResponseSchema` in `audit.adapter-interface.ts`
- [x] adapters: implement `coreLayout` in `audit.adapter.ts` from the catalog's description of the product's core layers, including the domain layer's `roles`
- [x] app-domain: replace the folder literals in `AuditUseCase`/`AuditScopeValueObject` and the folder and suffix patterns in `RubricEntity` and `AuditRoundEntity` with the values of `coreLayout`
- [x] adapters: in `catalog.adapter.ts`, replace the `"clean-cli"` default with the project's default schema read from the OpenSpec config
- [x] modules: move `factory/change-control/framework/layout.json` to `schemas/shared/layout.json`, and make `tools/build.ts` copy it into the package's command
- [x] adapters: read the layout from the installed package in change control's plant adapter, and delete `factory/change-control/framework/layout.schema.ts`, keeping its schema in the adapter interface
- [x] infrastructure: add the two integration cases to `test/integration/audit/audit-repository.test.ts` and `test/integration/change-control/plant-repository.test.ts`
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: Validation task-names-target: the Phase 3 task adding the two integration cases named no target; it now names both test files. The layout task names layout.schema.ts, which controllers-only-translate left.
- **the implement phase**: Stage start generates every acceptance test of the change at once, and the completion gate runs them at the close of each phase: the review-reads-row-kinds cases need Phase 2's steps, and factory-knows-no-schema.test.ts needs Phase 3. The three phases join into one, keeping their tasks in order, closed by `pnpm run check`.
- **the implement phase**: The signed coreLayout (domainFolder, entitySuffix, coreFolders) cannot describe what RubricEntity and AuditRoundEntity match: the folder and suffix of entities, aggregates, value objects, services and schemas. The domain layer already declares them (VOCABULARY and ROLE in domain.rules.ts); the layer now exposes them as roles, and coreLayout carries them.

- **the implement phase**: The initial catalogue sweep found these literals:
  - `factory/audit/application/use-cases/audit.use-case.ts:53 "domain"`
  - `factory/audit/application/use-cases/audit.use-case.ts:57 "domain"`
  - `factory/audit/application/use-cases/audit.use-case.ts:57 "application"`
  - `factory/audit/application/use-cases/audit.use-case.ts:57 "infrastructure"`
  - `factory/audit/application/use-cases/audit.use-case.ts:57 "framework"`
  - `factory/audit/domain/entities/audit-round.entity.ts:109 "S26"`
  - `factory/audit/domain/entities/rubric.entity.ts:56 "S27"`
  - `factory/audit/domain/entities/rubric.entity.ts:89 "S28"`
  - `factory/audit/domain/entities/rubric.entity.ts:116 "S28"`
  - `factory/audit/domain/value-objects/audit-scope.value-object.ts:15 "domain"`
  - `factory/audit/domain/value-objects/audit-scope.value-object.ts:19 "domain"`
  - `factory/audit/domain/value-objects/audit-scope.value-object.ts:22 "S26"`
  - `factory/engineering/infrastructure/adapter-interfaces/plant.adapter-interface.ts:42 "modules"`
  - `factory/engineering/infrastructure/adapters/catalog.adapter.ts:40 "schemas"`
  - `factory/engineering/infrastructure/adapters/catalog.adapter.ts:844 "clean-cli"`
  - `factory/inspection/framework/controllers/inspection.controller.ts:345 "schemas"`
  - `factory/inspection/infrastructure/adapters/drawing-projection.adapter.ts:25 "openspec/specs"`
  - `factory/inspection/infrastructure/adapters/drawing-projection.adapter.ts:29 "openspec/schemas"`
  - `factory/inspection/infrastructure/adapters/drawing-projection.adapter.ts:31 "openspec/schemas"`
  - `factory/inspection/infrastructure/adapters/drawing-projection.adapter.ts:32 "openspec/schemas"`
  - `factory/inspection/infrastructure/adapters/gherkin.adapter.ts:84 "node_modules"`
  - `factory/inspection/infrastructure/adapters/gherkin.adapter.ts:89 "openspec/specs"`
  - `factory/inspection/infrastructure/adapters/gherkin.adapter.ts:166 "openspec/schemas"`
  - `factory/inspection/infrastructure/adapters/gherkin.adapter.ts:208 "openspec/specs"`
  - `factory/inspection/infrastructure/adapters/gherkin.adapter.ts:218 "openspec/specs"`
  - `factory/inspection/infrastructure/adapters/lint.adapter.ts:472 "node_modules"`
  - `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts:68 ".claude/skills"`
  - `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts:70 ".claude/settings.json"`
  - `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts:73 ".agents/skills"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:21 "openspec/schemas"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:23 "openspec/specs"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:23 "openspec/adr"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:23 "openspec/runbooks"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:101 "node_modules"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:194 "node_modules"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:248 "node_modules"`
  - `factory/maintenance/infrastructure/adapters/equipment.adapter.ts:281 "node_modules"`
  - `factory/shared/domain/schemas/configuration.schema.ts:65 "modules"`
  - `factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts:44 "openspec/adr"`
  - `factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts:45 "openspec/runbooks"`
- **the verify phase**: Three tasks named files they only read (`workstream.ts`, `sdk.ts`, `openspec/config.yaml`); they now name them without backticks as sources, not targets. The checks of app-domain, infrastructure and adapters fail on the new line-types schema's type name, an adapter interface importing an adapter, and the audit and plant adapters importing domain schemas.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
