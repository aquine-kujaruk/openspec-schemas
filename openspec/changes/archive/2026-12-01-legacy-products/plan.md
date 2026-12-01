---
name: legacy-products
description: A project can keep its old app running as a legacy product while it rebuilds it beside it with a new schema, and the planner asks the person how such a migration goes.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: clean-cli
---

# Legacy products

## Goal

A project that moves an app to a schema that breaks much of it can migrate it the Strangler Fig way: the old app is renamed `<app>-legacy` and marked `legacy: true` in `factory.config.ts`, keeps running, and is neither checked nor allowed to grow, while the new app is built beside it with the new schema, context by context. Setup notes each legacy product while it stands, `docs/upgrading.md` holds the procedure, and the planner asks the person how to migrate and, at the end, whether the legacy app is deleted or kept.

## Findings

- A product entry without a schema is refused: `projectProducts` throws "the product <name> in factory.config.ts needs both a root and a schema". Source: `factory/engineering/infrastructure/adapters/catalog.adapter.ts`, 2026-12-01.
- `projectProducts` passes every other product's root to `resolveProduct` as `others`, which become `allowUnmatched` patterns and `elsewhere`; that is how a product's zones leave the other folders alone. Source: `catalog.adapter.ts` (`resolveProduct`, `projectProducts`), 2026-12-01.
- `factory line check` in a project with several products loops over `host.products()` in the CLI router, prints `■ product <name>` per product and ends with `failing products: …` or `every product passes`. Source: `runCli` in `factory/shared/framework/router/cli.ts`, `createHost` in `factory/main.ts`, 2026-12-01.
- The write guard resolves a path to the line (product) whose folder holds it, and `WorkOrderEntity.admits(line)` opens a line only to a change whose `x-product` names it. Lines are built from `projectProducts` in the change-control controller's `configuration`. Source: `factory/change-control/domain/aggregates/plant.aggregate.ts`, `factory/change-control/domain/entities/work-order.entity.ts`, `factory/change-control/framework/controllers/change-control.controller.ts`, 2026-12-01.
- The write hook runs only for `Edit|Write|MultiEdit|NotebookEdit`; deleting files through the shell never reaches the guard. Source: `.claude/settings.json`, 2026-12-01.
- `factory.config.ts` is harness ("plant configuration", "the person edits it"): an agent can neither mark a product legacy nor remove its entry. Source: `schemas/shared/layout.json`, 2026-12-01.
- Validation's product rule compares the change's schema with the entry's `schema` from the raw `products` of `factory.config.ts`. Source: `productFindings` in `factory/planning/domain/services/work-order-assessment.service.ts`, `loadValidationProcess` in `catalog.adapter.ts`, 2026-12-01.
- `factory/` must never name a schema (decision `factory-knows-no-schema`), so a legacy change cannot be pinned to `spec-plan` by name; the work-order process already knows whether a schema builds product code from its workstreams. Source: `openspec/adr/product/genericity.md`, `WorkOrderProcess.workstreams`, 2026-12-01.
- Setup's notes are strings built by `EquipmentInspectionService.notes` from an `EquipmentNotesParams` reading the equipment adapter assembles. Source: `factory/maintenance/domain/services/equipment-inspection.service.ts`, `factory/maintenance/domain/schemas/equipment-reading.schema.ts`, 2026-12-01.
- The question policy text the planner follows is `schemas/spec-plan/questions/ask-on-commitment.md`; no repository suite names its requirement yet. Source: `grep` over `test/` and `schemas/`, 2026-12-01.
- Evidence per delta spec: `factory/change-control/authorize-write` and `factory/maintenance/maintain-equipment` by their generated acceptance tests under `test/acceptance/`; `flow/plan-validation` by its generated test in `schemas/spec-plan/validators/standard/`; `implementer` and `flow/plan` by repository suites that name each requirement (`test/schemas/products.test.ts`, `test/schemas/flow/plan.test.ts`). None needs the person's attestation. Source: `openspec/specs/factory/inspection/inspect-work-order/spec.md`, 2026-12-01.

## Decisions

- A legacy product is an entry `"<app>-legacy": { root: "apps/<app>-legacy", legacy: true }` with no schema; a schema written beside `legacy: true` is ignored. @by:person
- `factory line check`, `gauge make`, `gauge run`, `prepare` and `review` skip a legacy product; `line check` names it as unchecked. @by:person
- The write guard opens a legacy product's folder only to a change that names it and whose schema builds no product code (a fix to what breaks, planned like any change); recognising a "fix" from the edit itself was discarded, since the guard sees a path, never an intent. Deletion is the person's, or a shell command's, and needs no rule: the guard never sees it. @by:person
- Validation requires a change of a legacy product to be made with a schema that builds no product code, judged from the schema's workstreams; naming `spec-plan` in `factory/` was discarded (decision `factory-knows-no-schema`). @by:agent
- Setup notes each legacy product while it stands, without failing. @by:person
- The Strangler Fig procedure lives in `docs/upgrading.md`, for the projects that install the package; it is not a runbook of this repository, which has no legacy product. @by:agent
- The planner asks the person, when a change moves a product to a schema that breaks much of it, whether to adapt in place or rebuild beside a legacy product, and at the end whether to delete or keep the legacy product (it may serve production). @by:person
- Order: this change goes after `modules-are-bounded-contexts` and before `clean-backend-transports`, which retires `clean-cli` and so needs legacy products first. @by:person
- Pull request: merged directly once archived, with verify's evidence; the person does not review it first. @by:person

## Open questions

## Architecture decisions

### Decision: legacy-product-is-frozen · A legacy product runs unchecked and only shrinks

@adds @area:product @topic:products @applies:toolkit,schemas @enforced:write-guard,validate,line-check,doctor @by:person

A product marked `legacy: true` in `factory.config.ts` SHALL be declared by its folder alone. The command SHALL run no check, generation or test over it and SHALL keep it outside every other product's zones. Its folder SHALL open only to a change that names it and whose schema builds no product code, and setup SHALL note it for as long as it stands.

**Why** Moving an app to a schema that breaks much of it is cheaper as a rebuild beside the running app than as an adaptation in place; the old app must keep running without the new rules failing it, and without growing while it is replaced.

**Alternatives** Taking the old app out of `factory.config.ts` was discarded: the guard would stop watching it and an agent could grow it unnoticed. Keeping it as a product of its old schema was discarded: a retired schema no longer resolves, and its check would fail until the migration ends.

**Consequences** A migration is visible in `factory.config.ts` and in every setup report until the person deletes the legacy product or decides to keep it.

### Decision: migrations-are-asked · How a product migrates is the person's decision

@adds @area:product @topic:flow @applies:phases,schemas @enforced:question-policy @by:person

When a change moves a product to a schema, or a schema version, that breaks much of its code, the plan SHALL ask the person whether to adapt the product in place or to rebuild it beside a legacy product, and, when the migration ends, whether the legacy product is deleted or kept.

**Why** A rewrite is high risk: it decides what runs in production while it lasts, and only the person knows whether the old app must stay.

**Alternatives** Letting the planner pick by the number of broken files was discarded: the count does not say whether the old app serves production.

**Consequences** An `adapt-to-rules-<version>` or schema-migration plan carries these two questions before its approval.

## Procedures

## Screens

## Phases

### Phase 1: A project declares a legacy product and the checks pass over it

**Proves** implementer, flow/plan-validation

Today every entry of `products` needs a root and a schema. The configuration type gains a legacy entry that needs only its root. Start with the type, since the catalog, the guard and validation build against it:

```ts
// factory/shared/domain/schemas/configuration.schema.ts
export type LegacyProductEntry = { root: string; legacy: true };
export type ProductEntry = (Overrides & { root: string; schema: string; legacy?: false }) | LegacyProductEntry;
export const isLegacy = (entry: ProductEntry): entry is LegacyProductEntry => entry.legacy === true;

// factory/engineering/infrastructure/adapters/catalog.adapter.ts, in createProductCatalog's return
legacyProducts(project: string): Promise<Array<{ name: string; root: string }>>;
```

- [x] app-domain: add `LegacyProductEntry`, the union `ProductEntry` and `isLegacy` to `factory/shared/domain/schemas/configuration.schema.ts`, so a legacy entry type-checks without a schema

The catalog reads the declared entries once. A legacy entry is left out of the products it returns, but its root still joins `others`, so no product's zones reach into it. The refusal "needs both a root and a schema" stays for an entry that is neither legacy nor schematised, and it now names `legacy: true` as the third way. These two tasks go in series, the first before the second:

- [x] adapters: make `projectProducts` in `factory/engineering/infrastructure/adapters/catalog.adapter.ts` skip legacy entries, keep their roots in `others`, and name `legacy: true` in the refusal of an entry with no schema
- [x] adapters: add `legacyProducts` to `createProductCatalog` in `factory/engineering/infrastructure/adapters/catalog.adapter.ts`, returning each legacy entry's name and root, and export it with the catalog

The CLI router decides which products a check runs over. It gains the legacy list from its host and says, before the loop, `■ product <name>: legacy, unchecked (delete it when its migration ends, or keep it on purpose)` for each one; the loop and its `failing products` line stay over the checked products only. The host interface and its adapter change first, then the router; the two host tasks may go in parallel:

- [x] adapters: add `legacyProducts: () => Promise<Array<{ name: string }>>` to `CliHost` in `factory/shared/infrastructure/adapter-interfaces/terminal.adapter-interface.ts`
- [x] adapters: make `createHost` in `factory/shared/infrastructure/adapters/terminal.adapter.ts` take a reader of legacy products and expose it as `legacyProducts`
- [x] modules: pass `(await loadPlant()).products.legacyProducts(PROJECT_ROOT)` to `createHost` in `factory/main.ts`
- [x] cli-framework: make `runCli` in `factory/shared/framework/router/cli.ts` print each legacy product as unchecked before running a product command, and leave the loop over the checked products unchanged

Validation judges a change that names a legacy product: it is ready only when its schema builds no product code, which `assess-work-order` already knows from the schema's workstreams. The service takes that fact as a parameter, the use case passes it:

```ts
// factory/planning/domain/services/work-order-assessment.service.ts
productFindings(change: ChangeParams, products: Record<string, { schema?: string; legacy?: boolean }>, builds: boolean): FindingParams[];
```

- [x] app-domain: make `productFindings` in `factory/planning/domain/services/work-order-assessment.service.ts` report `names-a-product` when the named product is legacy and `builds` is true, saying "the product <name> is legacy: change it with a schema that builds no product code"
- [x] app-domain: widen `products` in `WorkOrderProcess` of `factory/planning/application/repository-interfaces/work-order-assessment.repository-interface.ts` to `Record<string, { schema?: string; legacy?: boolean }>`
- [x] app-domain: pass `process.workstreams.length > 0` as `builds` from `assess-work-order.use-case.ts` in `factory/planning/application/use-cases/`
- [x] app-domain: add rows for a legacy product to the unit tests of `productFindings` in `test/unit/planning/`, one ready with a schema with no workstreams and one not ready with workstreams

The delta spec `flow/plan-validation` adds two rows whose products read `api-legacy marked legacy`; its step adapter learns that form. Regenerate after editing the steps:

- [x] make `projectDeclaresProducts` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts` read `<name> marked legacy` as a legacy entry
- [x] run `pnpm run factory:dev gauge make` and confirm the two legacy rows in `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts`

The `implementer` delta adds the requirement "A legacy product is declared by its folder alone and no check runs over it". Its proof is a repository suite that names it, beside the existing products suites. It builds a monorepo with `api` and `api-legacy` (a broken file inside `api-legacy`), runs `factory line check`, and checks the exit status, the `legacy, unchecked` line and the `failing products` line; and it resolves the two declarations of the second outline. These two tasks may go in parallel:

- [x] add `describe("Rule: A legacy product is declared by its folder alone and no check runs over it")` with both outlines' rows to `test/schemas/implementer/products-check.ts`
- [x] add a case "a legacy entry needs only its root" to `test/schemas/products.test.ts`, and update "a product without a root or a schema is refused by name" to expect `legacy: true` in the message
- [x] modules: verify the phase: `pnpm run check`

### Phase 2: The write guard keeps a legacy product frozen

**Proves** factory/change-control/authorize-write

The guard builds its lines from `projectProducts`, which no longer holds legacy products, so the controller adds one line per legacy product, whose roots are its whole folder. `WorkOrderEntity.admits` already opens a line only to the change that names it; what changes is that a legacy line also refuses a change that builds product code, and its refusal says the product is legacy.

```ts
// factory/change-control/domain/schemas/line.schema.ts
export const LineSchema = z.object({ folder: z.string().min(1), name: z.string(), roots: z.array(z.string()), acceptance: z.string(), legacy: z.boolean().default(false) });
```

Write the schema first, then the entity and the aggregate in series:

- [x] app-domain: add `legacy` to `LineSchema` in `factory/change-control/domain/schemas/line.schema.ts`
- [x] app-domain: add `readonly legacy` to `LineEntity` in `factory/change-control/domain/entities/line.entity.ts`
- [x] app-domain: make `admits` in `factory/change-control/domain/entities/work-order.entity.ts` refuse a legacy line to an order that builds product code
- [x] app-domain: make `refusalFor` in `factory/change-control/domain/aggregates/plant.aggregate.ts` say "<path> belongs to <name>, which is legacy: only a change that names it and builds no product code opens it; its migration ends by deleting it" for a legacy line
- [x] app-domain: add the legacy rows to `test/unit/change-control/domain/aggregates/plant.aggregate.test.ts`

The controller reads the legacy products beside the others and turns each into a line `{ name, folder: root, roots: [root], acceptance: "", legacy: true }`:

- [x] cli-framework: make `configuration` in `factory/change-control/framework/controllers/change-control.controller.ts` add one legacy line per `legacyProducts(root)` entry

The delta spec's step `projectDeclaresProducts` learns `<name> at <folder> marked legacy`, and a new step `refusalNames` checks the refusal's words. Then regenerate:

- [x] app-domain: make `projectDeclaresProducts` in `test/acceptance/change-control/authorize-write.feature.steps.ts` read `<name> at <folder> marked legacy` as a legacy line
- [x] app-domain: add the step `refusalNames` to `test/acceptance/change-control/authorize-write.feature.steps.ts`, checking the refusal holds the given words
- [x] app-domain: update the in-memory plant in `test/acceptance/change-control/repositories/in-memory-plant.repository.ts` to carry legacy lines
- [x] run `pnpm run factory:dev gauge make` and confirm the new outlines in `test/acceptance/change-control/authorize-write.feature.test.ts`
- [x] modules: run `pnpm run factory:dev line check` and fix what it reports in the files this phase changed
- [x] modules: verify the phase: `pnpm run check`

### Phase 3: Setup notes a legacy product, the docs teach the migration and the planner asks it

**Proves** factory/maintenance/maintain-equipment, flow/plan

Setup's reading gains the legacy products; the inspection service turns each into a note. The adapter reads them through the products catalog it already holds. The schema first, then the service and the adapter, which may go in parallel:

- [x] app-domain: add `legacyProducts: z.array(z.string())` to `EquipmentNotesSchema` in `factory/maintenance/domain/schemas/equipment-reading.schema.ts`
- [x] app-domain: make `notes` in `factory/maintenance/domain/services/equipment-inspection.service.ts` push "the product <name> is legacy: no check runs over it; delete it from factory.config.ts and its folder when its migration ends, or keep it on purpose while it serves production" per legacy product
- [x] adapters: make the notes reading in `factory/maintenance/infrastructure/adapters/equipment.adapter.ts` set `legacyProducts` to the names of the `legacy: true` entries of `readProjectConfig(root).products`
- [x] app-domain: add the step `setupNotes` to `test/acceptance/maintenance/maintain-equipment.feature.steps.ts`, checking the report's notes hold the given words, or none about a legacy product
- [x] app-domain: add the step `projectDeclaresProducts` to `test/acceptance/maintenance/maintain-equipment.feature.steps.ts`, writing a temporary project configuration whose `marked legacy` products carry `legacy: true`
- [x] run `pnpm run factory:dev gauge make` and confirm the new outline in `test/acceptance/maintenance/maintain-equipment.feature.test.ts`

The planner learns the two questions in the question policy. Add one bullet under "Ask, as an item under Open questions, when the decision is:": **A migration that breaks much of a product.** Adapt it in place, or rebuild it beside a legacy product (`docs/upgrading.md`); and when it ends, delete the legacy product or keep it because it serves production. The plan skill's step 1 already offers `adapt-to-rules-<version>`; it now says that when the outdated lines break much of a product, that plan asks the migration question. These two may go in parallel:

- [x] add the bullet "A migration that breaks much of a product" to `schemas/spec-plan/questions/ask-on-commitment.md`
- [x] make step 1 of `schemas/shared/phases/plan/SKILL.md` say that an `adapt-to-rules-<version>` plan breaking much of a product asks the person how to migrate it
- [x] add `describe("Rule: The schema's question policy decides what reaches the person")` to `test/schemas/flow/plan.test.ts`, checking the policy text holds the migration bullet and its two questions

The procedure for the projects that install the package, in `docs/upgrading.md` under a new heading "Migrating an app the Strangler Fig way": 1) rename the app's folder to `<app>-legacy` and, in `factory.config.ts` (the person's file), set its entry to `{ root: "apps/<app>-legacy", legacy: true }`; 2) declare the new app at `apps/<app>` with the new schema; 3) plan changes of the new app context by context, copying tests and code from the legacy app and adapting them; 4) validate the new app runs and passes `factory line check`; 5) delete the legacy folder and its entry, or keep it on purpose while it serves production. A fix to the legacy app is a change that names it, made with a schema that builds no product code. `docs/products.md` mentions `legacy: true` beside the product fields. These two may go in parallel:

- [x] write the section "Migrating an app the Strangler Fig way" in `docs/upgrading.md`
- [x] describe `legacy: true` in `docs/products.md`
- [x] modules: run `pnpm run factory:dev line check` and fix what it reports in the files this phase changed
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- **the verify phase**: The task writes a temporary project configuration from the acceptance step. Clarify that fixture in the task so only the step adapter is listed as an implementation target.

## Next step

Implement every phase in order, after `modules-are-bounded-contexts` and before `clean-backend-transports`.
