---
change: factory-knows-no-schema
verdict: not verified
digest: b83f11863ff4067760c65e5b63b42a539a9e7f09c9dfb81a4f5152b1d8d50363
---

# Evidence of factory-knows-no-schema

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| factory/audit/audit | review-apart-from-verdict · review exits zero and runs after the deterministic tools | the review prints `0` warnings and exits zero | passed |
| factory/audit/audit | review-apart-from-verdict · review exits zero and runs after the deterministic tools | the review prints `3` warnings and exits zero | passed |
| factory/audit/audit | review-needs-configured-key · review refuses to run without the configured key | a `present` key leads to `the model is called and warnings print` | passed |
| factory/audit/audit | review-needs-configured-key · review refuses to run without the configured key | a `absent` key leads to `the variable's name prints and status is 2` | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `2` touched files after `none` are judged | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `2` touched files after `recorded` are judged | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `0` touched files after `recorded` are judged | passed |
| factory/audit/audit | review-scopes-touched-files · review judges only the files touched since its last pass | `0` touched files after `recorded under another rubric` are judged | passed |
| factory/audit/audit | review-narrows-to-lines · review narrows every finding from files to lines | a row found in `one method` is reported as `1` ranges | passed |
| factory/audit/audit | review-narrows-to-lines · review narrows every finding from files to lines | a row found in `two methods` is reported as `2` ranges | passed |
| factory/audit/audit | review-narrows-to-lines · review narrows every finding from files to lines | a row found in `the whole class header` is reported as `1` ranges | passed |
| factory/audit/audit | review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines | probability `0.93` against threshold `0.85` prints `S09 p=0.93 at the file and lines of the span` | passed |
| factory/audit/audit | review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines | probability `0.60` against threshold `0.85` prints `nothing` | passed |
| factory/audit/audit | review-finding-names-row-and-certainty · every review warning names its row, certainty, file and lines | probability `0.85` against threshold `0.85` prints `S05 p=0.85 at the file and lines of the span` | passed |
| factory/audit/audit | review-rows-are-generic · rubric questions name no product | the row `S09` worded as `this domain file names a technology, library or provider` is `accepted` | passed |
| factory/audit/audit | review-rows-are-generic · rubric questions name no product | the row `S09` worded as `this domain file names the payment provider of the product` is `rejected` | passed |
| factory/audit/audit | review-asks-core-and-schema-rows · review asks the rows of the core and the rows of the schema | a product of `clean-cli` is asked the rows `S05, S06` | passed |
| factory/audit/audit | review-asks-core-and-schema-rows · review asks the rows of the core and the rows of the schema | a product of `clean-react` is asked the rows `S05, S06, S01, S02` | passed |
| factory/audit/audit | review-judges-declared-modules · review judges the modules the product declares | modules declared at `factory/*` judge `3` of `3` files | passed |
| factory/audit/audit | review-judges-declared-modules · review judges the modules the product declares | modules declared at `src/*` judge `3` of `3` files | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `3` selected files and `0` rejected rows leave the review `complete` | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `0` selected files and `0` rejected rows leave the review `incomplete: no core file selected` | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `3` selected files and `1` rejected rows leave the review `incomplete: a row was rejected` | passed |
| factory/audit/audit | review-reports-incomplete · a review that judged nothing or skipped a row says so | `3` selected files and `0` rejected rows leave the review `incomplete: the model failed` | passed |
| factory/audit/audit | review-inventories-domain-entities · a bounded context with a domain has an entity | deleting the last entity raises an inventory warning | passed |
| factory/audit/audit | review-proposes-domain-service-owner · an ownership warning proposes a domain object | a domain service refers to its owner in the context | passed |
| factory/audit/audit | review-full-pass · a full review judges every file of the declared modules | with the last pass `recorded` and `0` touched files, `--full` judges `all` files | passed |
| factory/audit/audit | review-full-pass · a full review judges every file of the declared modules | with the last pass `recorded` and `2` touched files, `--full` judges `all` files | passed |
| factory/audit/audit | review-gives-checklist · a warning says where the corruption hides | a warning of a row with a checklist prints it | passed |
| factory/audit/audit | review-reads-row-kinds · the review treats a row by the kind it declares, never by its id | a row `X01` of kind `inventory` is treated as `an inventory of contexts without an entity` | passed |
| factory/audit/audit | review-reads-row-kinds · the review treats a row by the kind it declares, never by its id | a row `X02` of kind `entity-schema` is treated as `a question asked only of entity schemas` | passed |
| factory/audit/audit | review-reads-row-kinds · the review treats a row by the kind it declares, never by its id | a row `X03` of kind `ownership` is treated as `a warning that proposes an owning domain object` | passed |
| factory/audit/audit | review-reads-row-kinds · the review treats a row by the kind it declares, never by its id | a row `X04` of kind `none` is treated as `a plain per-file question` | passed |

## Checks

### app-domain fails

```
▶ fallow (imports, calls, coverage) in zones acceptance, domain, application, unit
  no violations

▶ oxlint (packages and globals) over 216 files

▶ archunit (names and shape)
  inferred-type-ends-in-params · every type the domain infers from a schema (`z.infer`, `z.input`, `z.output`) ends in Params
    factory/shared/domain/schemas/line-types.schema.ts: [inferred-type-ends-in-params] name a type inferred from a schema `XParams` (`export type InvoiceParams = z.infer<typeof InvoiceSchema>`), so a reader knows it comes from a schema; the constructor parameter stays `props`
```

### infrastructure fails

```
▶ fallow (imports, calls, coverage) in zones infrastructure, integration
  factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts: infrastructure → adapters

▶ oxlint (packages and globals) over 55 files

▶ archunit (names and shape)
  no violations
```

### adapters fails

```
▶ fallow (imports, calls, coverage) in zones adapters
  no violations

▶ oxlint (packages and globals) over 26 files

▶ archunit (names and shape)
  adapter-imports-no-domain-schema · adapters import no domain schema: the adapter interface accommodates the resource's shape
    factory/audit/infrastructure/adapters/audit.adapter.ts
    factory/change-control/infrastructure/adapters/plant.adapter.ts
```

## Review

Run: 41 warning(s).
- S24 p=0.89 factory/engineering/domain/entities/process.entity.ts:103-103 — Separate distinct logical steps with a blank line
- S24 p=0.86 factory/engineering/domain/entities/process.entity.ts:164-178 — Separate distinct logical steps with a blank line
- S24 p=0.89 factory/floor/application/use-cases/dispatch-work-order.use-case.ts:11-46 — Separate distinct logical steps with a blank line
- S25 p=0.97 factory/floor/application/use-cases/dispatch-work-order.use-case.ts:11-46 — A branch that decides a business rule lives in the domain
- S25 p=0.94 factory/floor/application/use-cases/start-stage.use-case.ts:11-41 — A branch that decides a business rule lives in the domain
- S24 p=0.99 factory/floor/infrastructure/adapters/stage-start.adapter.ts:23-42 — Separate distinct logical steps with a blank line
- S10 p=0.88 factory/floor/infrastructure/repository-implementations/work-order.repository-implementation.ts:7-40 — Raw external data is typed as an unknown record until the adapter interface validates it
- S25 p=0.92 factory/inspection/application/use-cases/hold-stage.use-case.ts:25-56 — A branch that decides a business rule lives in the domain
- S25 p=0.90 factory/inspection/application/use-cases/hold-stage.use-case.ts:58-61 — A branch that decides a business rule lives in the domain
- S26 p=0.92 factory/inspection/domain/schemas/stage-hold.schema.ts:18-27 — An entity's schema starts with its identifying attribute, documented as its identity
- S24 p=0.94 factory/inspection/framework/controllers/inspection.controller.ts:138-145 — Separate distinct logical steps with a blank line
- S10 p=0.85 factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts:6-6 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.98 factory/inspection/infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts:18-22 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.89 factory/inspection/infrastructure/adapter-interfaces/quality-certificate-file.adapter-interface.ts:4-8 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.98 factory/inspection/infrastructure/adapters/architecture-samples.adapter.ts:298-309 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.87 factory/inspection/infrastructure/adapters/architecture-samples.adapter.ts:413-414 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.93 factory/inspection/infrastructure/adapters/final-inspection.adapter.ts:44-62 — Separate distinct logical steps with a blank line
- S24 p=0.94 factory/inspection/infrastructure/adapters/final-inspection.adapter.ts:94-103 — Separate distinct logical steps with a blank line
- S24 p=0.87 factory/inspection/infrastructure/adapters/gherkin.adapter.ts:16-34 — Separate distinct logical steps with a blank line
- S24 p=0.89 factory/inspection/infrastructure/adapters/gherkin.adapter.ts:129-162 — Separate distinct logical steps with a blank line
- S24 p=0.86 factory/inspection/infrastructure/adapters/gherkin.adapter.ts:200-223 — Separate distinct logical steps with a blank line
- S24 p=0.94 factory/inspection/infrastructure/adapters/rubric-evidence.adapter.ts:150-179 — Separate distinct logical steps with a blank line
- S24 p=0.91 factory/inspection/infrastructure/adapters/stage-hold.adapter.ts:126-130 — Separate distinct logical steps with a blank line
- S18 p=0.89 factory/maintenance/application/repository-interfaces/equipment.repository-interface.ts:13-21 — A use case that only forwards to a repository is still a candidate for an atomic use case, never for an application service
- S19 p=0.87 factory/maintenance/application/use-cases/find-suspect-procedures.use-case.ts:4-17 — The use case hydrates into domain objects what it reads from the repository
- S26 p=0.96 factory/maintenance/domain/schemas/equipment.schema.ts:11-23 — An entity's schema starts with its identifying attribute, documented as its identity
- S26 p=0.91 factory/maintenance/domain/schemas/equipment.schema.ts:25-39 — An entity's schema starts with its identifying attribute, documented as its identity
- S24 p=0.96 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:176-193 — Separate distinct logical steps with a blank line
- S24 p=0.95 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:217-233 — Separate distinct logical steps with a blank line
- S19 p=0.87 factory/planning/application/use-cases/assess-work-order.use-case.ts:27-29 — The use case hydrates into domain objects what it reads from the repository
- S19 p=0.90 factory/planning/application/use-cases/make-reading-copies.use-case.ts:22-43 — The use case hydrates into domain objects what it reads from the repository
- S24 p=0.94 factory/shared/domain/schemas/plan-document.schema.ts:111-147 — Separate distinct logical steps with a blank line
- S10 p=0.96 factory/shared/infrastructure/adapters/environment.adapter.ts:6-29 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.91 factory/shared/infrastructure/adapters/openspec.adapter.ts:72-79 — Separate distinct logical steps with a blank line
- S24 p=0.94 factory/shared/infrastructure/adapters/process.adapter.ts:106-135 — Separate distinct logical steps with a blank line
- S24 p=0.96 factory/shared/infrastructure/adapters/process.adapter.ts:138-146 — Separate distinct logical steps with a blank line
- S10 p=0.90 factory/shared/infrastructure/adapters/process.adapter.ts:148-149 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.98 factory/shared/infrastructure/adapters/process.adapter.ts:151-164 — Separate distinct logical steps with a blank line
- S24 p=0.92 factory/standardization/application/use-cases/standardize-work-order.use-case.ts:6-43 — Separate distinct logical steps with a blank line
- S24 p=0.91 factory/standardization/domain/aggregates/standardization.aggregate.ts:55-74 — Separate distinct logical steps with a blank line
- S24 p=0.90 factory/standardization/domain/aggregates/standardization.aggregate.ts:114-134 — Separate distinct logical steps with a blank line

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| modules: write `forbiddenNames` in `test/schemas/factory-knows-no-schema.test.ts`, reading schema names from `schemas/*/schema.ts`, workstream ids and layer folders from each `workstream.ts`, rubric ids from each `RUBRIC.md`, and harness paths from `layout.json` | `test/schemas/factory-knows-no-schema.test.ts`, `workstream.ts`, `RUBRIC.md`, `layout.json` | unchanged: workstream.ts |
| modules: write the test: parse each `factory/**/*.ts` but `sdk.ts` and `plant.ts` with the TypeScript compiler API, and report each string or template literal equal to a forbidden name | `sdk.ts`, `plant.ts` | unchanged: sdk.ts |
| modules: add the `Kind` column to `schemas/shared/cores/clean-core/review/RUBRIC.md`, with `entity-schema` on S26, `inventory` on S27 and `ownership` on S28 | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| app-domain: write the steps `rubricRowOfKind` and `rowTreatedAs` in `test/acceptance/audit/audit.feature.steps.ts`, and run `pnpm run factory:dev gauge make` | `test/acceptance/audit/audit.feature.steps.ts` | changed |
| app-domain: expose `roles` on the domain layer in `domain.rules.ts`, built from `VOCABULARY` and `ROLE`, as an optional field of the layer type | `domain.rules.ts` | changed |
| infrastructure: declare `coreLayout` and `CoreLayoutResponseSchema` in `audit.adapter-interface.ts` | `audit.adapter-interface.ts` | changed |
| adapters: implement `coreLayout` in `audit.adapter.ts` from the catalog's description of the product's core layers, including the domain layer's `roles` | `audit.adapter.ts` | changed |
| adapters: in `catalog.adapter.ts`, replace the `"clean-cli"` default with the project's default schema read from `openspec/config.yaml` | `catalog.adapter.ts`, `openspec/config.yaml` | unchanged: openspec/config.yaml |
| modules: move `factory/change-control/framework/layout.json` to `schemas/shared/layout.json`, and make `tools/build.ts` copy it into the package's command | `factory/change-control/framework/layout.json`, `schemas/shared/layout.json`, `tools/build.ts` | changed |
| adapters: read the layout from the installed package in change control's plant adapter, and delete `factory/change-control/framework/layout.schema.ts`, keeping its schema in the adapter interface | `factory/change-control/framework/layout.schema.ts` | changed |
| infrastructure: add the two integration cases to `test/integration/audit/audit-repository.test.ts` and `test/integration/change-control/plant-repository.test.ts` | `test/integration/audit/audit-repository.test.ts`, `test/integration/change-control/plant-repository.test.ts` | changed |

## Procedures

None.
