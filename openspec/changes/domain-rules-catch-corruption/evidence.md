---
change: domain-rules-catch-corruption
verdict: not verified
digest: 84c104d40a653ba315ad74ad6feaa8ffbb4a698b65e37c1f6cd46d3c8eae787f
---

# Evidence of domain-rules-catch-corruption

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| architecture/domain | domain-vocabulary · domain is a closed vocabulary | `folder-outside-vocabulary` breaks domain-vocabulary | passed |
| architecture/domain | domain-vocabulary · domain is a closed vocabulary | `wrong-suffix` breaks domain-vocabulary | passed |
| architecture/domain | domain-vocabulary · domain is a closed vocabulary | `rules-folder` breaks domain-vocabulary | passed |
| architecture/domain | entity-validates-with-schema · domain entities, aggregates and value objects validate with their schema | `no-schema` breaks entity-validates-with-schema | passed |
| architecture/domain | entity-validates-with-schema · domain entities, aggregates and value objects validate with their schema | `parses-directly` breaks entity-validates-with-schema | passed |
| architecture/domain | entity-validates-with-schema · domain entities, aggregates and value objects validate with their schema | `validates-elsewhere` breaks entity-validates-with-schema | passed |
| architecture/domain | domain-imports-only-domain · domain imports no other layer | `imports-infrastructure` breaks domain-imports-only-domain | passed |
| architecture/domain | no-framework-import · domain imports no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/domain | no-environment · domain never touches the environment | `calls-environment` breaks no-environment | passed |
| architecture/domain | aggregate-composes-domain-objects · domain aggregates compose entities or value objects | `composes-nothing` breaks aggregate-composes-domain-objects | passed |
| architecture/domain | aggregate-composes-domain-objects · domain aggregates compose entities or value objects | `imports-but-holds-none` breaks aggregate-composes-domain-objects | passed |
| architecture/domain | exception-extends-domain-exception · domain exceptions extend the common base | `extends-error` breaks exception-extends-domain-exception | passed |
| architecture/domain | exception-extends-domain-exception · domain exceptions extend the common base | `extends-nothing` breaks exception-extends-domain-exception | passed |
| architecture/domain | exception-extends-domain-exception · domain exceptions extend the common base | `redeclares-base` breaks exception-extends-domain-exception | passed |
| architecture/domain | exception-extends-domain-exception · domain exceptions extend the common base | `two-module-bases` breaks exception-extends-domain-exception | passed |
| architecture/domain | closed-set-lives-in-schema · domain closed sets are enums declared in schemas | `enum-in-entity` breaks closed-set-lives-in-schema | passed |
| architecture/domain | closed-set-lives-in-schema · domain closed sets are enums declared in schemas | `enum-in-use-case` breaks closed-set-lives-in-schema | passed |
| architecture/domain | closed-set-lives-in-schema · domain closed sets are enums declared in schemas | `enum-in-repository` breaks closed-set-lives-in-schema | passed |
| architecture/domain | no-magic-closed-set-strings · domain compares closed sets through their enum | `compares-status-literal` breaks no-magic-closed-set-strings | passed |
| architecture/domain | no-magic-closed-set-strings · domain compares closed sets through their enum | `switches-on-type-literal` breaks no-magic-closed-set-strings | passed |
| architecture/domain | domain-service-named-by-policy · domain services are named by the policy they implement | `named-helper` breaks domain-service-named-by-policy | passed |
| architecture/domain | domain-service-named-by-policy · domain services are named by the policy they implement | `exports-no-class` breaks domain-service-named-by-policy | passed |
| architecture/domain | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/domain | class-name-carries-role · domain classes carry their role in their exported name | `entity-without-role` breaks class-name-carries-role | passed |
| architecture/domain | class-name-carries-role · domain classes carry their role in their exported name | `aggregate-without-role` breaks class-name-carries-role | passed |
| architecture/domain | class-name-carries-role · domain classes carry their role in their exported name | `value-object-without-role` breaks class-name-carries-role | passed |
| architecture/domain | schema-validates-at-runtime · domain schemas declare a runtime schema | `type-only-schema` breaks schema-validates-at-runtime | passed |
| architecture/domain | schema-validates-at-runtime · domain schemas declare a runtime schema | `interface-schema` breaks schema-validates-at-runtime | passed |
| architecture/domain | value-object-holds-several-values · value objects hold a coherent set of values | `single-value-wrapper` breaks value-object-holds-several-values | passed |
| architecture/domain | domain-helpers-are-private · a domain file declares only its class | `helper-function-in-aggregate` breaks domain-helpers-are-private | passed |
| architecture/domain | domain-helpers-are-private · a domain file declares only its class | `type-exported-from-entity` breaks domain-helpers-are-private | passed |
| architecture/domain | closed-set-validated-by-schema · a closed set of the schemas is validated by its enum | `closed-set-without-enum-schema` breaks closed-set-validated-by-schema | passed |
| architecture/domain | inferred-type-ends-in-params · a type inferred from a schema ends in Params | `inferred-type-props` breaks inferred-type-ends-in-params | passed |
| architecture/domain | inferred-type-ends-in-params · a type inferred from a schema ends in Params | `inferred-type-bare-name` breaks inferred-type-ends-in-params | passed |
| architecture/domain | constructor-takes-only-props · a domain object is built from its props alone | `constructor-takes-a-function` breaks constructor-takes-only-props | passed |
| architecture/domain | constructor-takes-only-props · a domain object is built from its props alone | `constructor-takes-two-props` breaks constructor-takes-only-props | passed |
| architecture/domain | schema-file-describes-an-object · a domain schema file describes an object, not a primitive | `id-schema-file` breaks schema-file-describes-an-object | passed |
| architecture/domain | schema-file-describes-an-object · a domain schema file describes an object, not a primitive | `name-schema-file` breaks schema-file-describes-an-object | passed |
| architecture/domain | Recorded rubric judgements | rubric S06 / literal-currency is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S06 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S09 / provider-name is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S09 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S11 / aggregate-of-one is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S11 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S12 / misplaced-method is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S12 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S16 / constructor-mode is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S16 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S17 / wrapper-id is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S17 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S20 / restated-method is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S20 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S20 / external-constraint is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S24 / prepare-and-execute is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S24 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S31 / artificial-container is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S31 / thing-of-the-work is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S30 / state-named-as-noun is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S30 / members-read-as-acts is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S26 / undocumented-identity is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S26 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S27 / process-without-owner is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S27 / reference is no | passed |
| architecture/domain | Recorded rubric judgements | rubric S28 / unowned-process is yes | passed |
| architecture/domain | Recorded rubric judgements | rubric S28 / reference is no | passed |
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

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| app-domain: write `constructor-takes-only-props` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts`, so a constructor of an entity, aggregate or value object that takes anything besides `props` is a finding | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts` | changed |
| app-domain: write the case `constructor-takes-a-function` under `## constructor-takes-only-props` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` | changed |
| app-domain: write the case `constructor-takes-two-props` under `## constructor-takes-only-props` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` | changed |
| app-domain: write `schema-file-describes-an-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts`, so a `domain/schemas` file whose exported schemas are all `z.string`, `z.number` or `z.boolean` chains is a finding | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.rules.ts`, `domain/schemas` | unchanged: domain/schemas |
| app-domain: write the case `id-schema-file` under `## schema-file-describes-an-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` | changed |
| app-domain: write the case `name-schema-file` under `## schema-file-describes-an-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, whose `expect` block says the rule flags it | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` | changed |
| app-domain: regenerate `schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the four new cases | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts` | changed |
| app-domain: refresh `schemas/shared/cores/clean-core/workstreams/app-domain/domain.scores.json` with `pnpm run factory:dev expect domain` | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.scores.json` | changed |
| app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` one sentence teaching `constructor-takes-only-props` | `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` | changed |
| app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` one sentence teaching `schema-file-describes-an-object` | `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` | changed |
| app-domain: change the constructor of `AuditLedgerEntity` in `factory/audit/domain/entities/audit-ledger.entity.ts` to take only `props` | `factory/audit/domain/entities/audit-ledger.entity.ts` | changed |
| app-domain: add `generateHash(hashContent)` to `AuditLedgerEntity` in `factory/audit/domain/entities/audit-ledger.entity.ts`, returning what `hashContent` returns for the ledger's content | `factory/audit/domain/entities/audit-ledger.entity.ts` | changed |
| app-domain: in `factory/audit/application/use-cases/audit.use-case.ts`, pass the hash function to `generateHash` instead of to the constructor of `AuditLedgerEntity` | `factory/audit/application/use-cases/audit.use-case.ts` | changed |
| app-domain: add the `generateHash` case to `test/unit/audit/domain/entities/audit-ledger.entity.test.ts` | `test/unit/audit/domain/entities/audit-ledger.entity.test.ts` | changed |
| app-domain: write `id: z.string().min(1)` in `StandardSchema` in `factory/engineering/domain/schemas/standard.schema.ts`, in place of the imported id schema | `factory/engineering/domain/schemas/standard.schema.ts` | changed |
| app-domain: type the standard id as `string` in `factory/engineering/domain/schemas/sample.schema.ts` | `factory/engineering/domain/schemas/sample.schema.ts` | changed |
| app-domain: type `StandardValueObject.id` as `string` in `factory/engineering/domain/value-objects/standard.value-object.ts` | `factory/engineering/domain/value-objects/standard.value-object.ts` | changed |
| app-domain: type the standard id of `SampleValueObject` as `string` in `factory/engineering/domain/value-objects/sample.value-object.ts` | `factory/engineering/domain/value-objects/sample.value-object.ts` | changed |
| app-domain: delete `factory/engineering/domain/schemas/standard-id.schema.ts`; afterwards `pnpm run typecheck` passes | `factory/engineering/domain/schemas/standard-id.schema.ts` | changed |
| app-domain: write the work center id field in `factory/engineering/domain/schemas/work-center.schema.ts`, in place of the imported id schema | `factory/engineering/domain/schemas/work-center.schema.ts` | changed |
| app-domain: type the work center id as `string` in `factory/engineering/domain/schemas/process.schema.ts` | `factory/engineering/domain/schemas/process.schema.ts` | changed |
| app-domain: type the work center id as `string` in `factory/engineering/domain/entities/work-center.entity.ts` | `factory/engineering/domain/entities/work-center.entity.ts` | changed |
| app-domain: type the work center id as `string` in `factory/engineering/domain/aggregates/process.aggregate.ts` | `factory/engineering/domain/aggregates/process.aggregate.ts` | changed |
| app-domain: delete `factory/engineering/domain/schemas/work-center-id.schema.ts`; afterwards `pnpm run typecheck` passes | `factory/engineering/domain/schemas/work-center-id.schema.ts` | changed |
| app-domain: in `factory/shared/domain/schemas/line.schema.ts`, replace each use of `LineNameSchema` with `z.string()` and drop its import | `factory/shared/domain/schemas/line.schema.ts` | changed |
| app-domain: in `factory/shared/domain/schemas/plant.schema.ts`, replace each use of `LineNameSchema` with `z.string()` and drop its import | `factory/shared/domain/schemas/plant.schema.ts` | changed |
| app-domain: in `factory/floor/domain/schemas/work-order.schema.ts`, replace each use of `LineNameSchema` with `z.string()` and drop its import | `factory/floor/domain/schemas/work-order.schema.ts` | changed |
| app-domain: in `factory/shared/domain/entities/line.entity.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/shared/domain/entities/line.entity.ts` | changed |
| app-domain: in `factory/shared/domain/entities/plant.entity.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/shared/domain/entities/plant.entity.ts` | changed |
| app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/floor/domain/aggregates/work-order.aggregate.ts` | changed |
| app-domain: in `factory/engineering/application/use-cases/prepare-line.use-case.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/engineering/application/use-cases/prepare-line.use-case.ts` | changed |
| app-domain: in `factory/inspection/application/use-cases/run-quality-control.use-case.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/inspection/application/use-cases/run-quality-control.use-case.ts` | changed |
| app-domain: in `factory/inspection/application/repository-interfaces/inspection.repository-interface.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/inspection/application/repository-interfaces/inspection.repository-interface.ts` | changed |
| infrastructure: in `factory/inspection/infrastructure/repository-implementations/inspection.repository-implementation.ts`, replace each use of `LineNameParams` with `string` and drop its import | `factory/inspection/infrastructure/repository-implementations/inspection.repository-implementation.ts` | changed |
| app-domain: delete `factory/shared/domain/schemas/line-name.schema.ts`; afterwards `pnpm run typecheck` passes | `factory/shared/domain/schemas/line-name.schema.ts` | changed |
| app-domain: in `factory/shared/domain/schemas/line.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import | `factory/shared/domain/schemas/line.schema.ts` | changed |
| app-domain: in `factory/shared/domain/schemas/plant.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import | `factory/shared/domain/schemas/plant.schema.ts` | changed |
| app-domain: in `factory/floor/domain/schemas/work-order.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import | `factory/floor/domain/schemas/work-order.schema.ts` | changed |
| app-domain: in `factory/engineering/domain/schemas/process.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import | `factory/engineering/domain/schemas/process.schema.ts` | changed |
| app-domain: in `factory/maintenance/domain/schemas/equipment.schema.ts`, replace each use of `ProcessNameSchema` with `z.string().min(1)` and drop its import | `factory/maintenance/domain/schemas/equipment.schema.ts` | changed |
| app-domain: in `factory/shared/domain/entities/line.entity.ts`, replace each use of `ProcessNameParams` with `string` and drop its import | `factory/shared/domain/entities/line.entity.ts` | changed |
| app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `ProcessNameParams` with `string` and drop its import | `factory/floor/domain/aggregates/work-order.aggregate.ts` | changed |
| app-domain: in `factory/engineering/domain/aggregates/process.aggregate.ts`, replace each use of `ProcessNameParams` with `string` and drop its import | `factory/engineering/domain/aggregates/process.aggregate.ts` | changed |
| app-domain: in `factory/maintenance/domain/entities/equipment.entity.ts`, replace each use of `ProcessNameParams` with `string` and drop its import | `factory/maintenance/domain/entities/equipment.entity.ts` | changed |
| app-domain: in `factory/engineering/application/repository-interfaces/process.repository-interface.ts`, replace each use of `ProcessNameParams` with `string` and drop its import | `factory/engineering/application/repository-interfaces/process.repository-interface.ts` | changed |
| infrastructure: in `factory/engineering/infrastructure/repository-implementations/process.repository-implementation.ts`, replace each use of `ProcessNameParams` with `string` and drop its import | `factory/engineering/infrastructure/repository-implementations/process.repository-implementation.ts` | changed |
| app-domain: delete `factory/shared/domain/schemas/process-name.schema.ts`; afterwards `pnpm run typecheck` passes | `factory/shared/domain/schemas/process-name.schema.ts` | changed |
| app-domain: in `factory/floor/domain/schemas/work-order.schema.ts`, replace each use of `WorkOrderNameSchema` with `z.string().min(1)` and drop its import | `factory/floor/domain/schemas/work-order.schema.ts` | changed |
| app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `WorkOrderNameParams` with `string` and drop its import | `factory/floor/domain/aggregates/work-order.aggregate.ts` | changed |
| app-domain: in `factory/floor/application/repository-interfaces/work-order.repository-interface.ts`, replace each use of `WorkOrderNameParams` with `string` and drop its import | `factory/floor/application/repository-interfaces/work-order.repository-interface.ts` | changed |
| infrastructure: in `factory/floor/infrastructure/repository-implementations/work-order.repository-implementation.ts`, replace each use of `WorkOrderNameParams` with `string` and drop its import | `factory/floor/infrastructure/repository-implementations/work-order.repository-implementation.ts` | changed |
| app-domain: delete `factory/shared/domain/schemas/work-order-name.schema.ts`; afterwards `pnpm run typecheck` passes | `factory/shared/domain/schemas/work-order-name.schema.ts` | changed |
| app-domain: in `factory/floor/domain/schemas/plan.schema.ts`, replace each use of `DaySchema` with `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)` and drop its import | `factory/floor/domain/schemas/plan.schema.ts` | changed |
| app-domain: in `factory/floor/domain/entities/plan.entity.ts`, replace each use of `DayParams` with `string` and drop its import | `factory/floor/domain/entities/plan.entity.ts` | changed |
| app-domain: in `factory/floor/domain/aggregates/work-order.aggregate.ts`, replace each use of `DayParams` with `string` and drop its import | `factory/floor/domain/aggregates/work-order.aggregate.ts` | changed |
| app-domain: delete `factory/floor/domain/schemas/day.schema.ts`; afterwards `pnpm run typecheck` passes | `factory/floor/domain/schemas/day.schema.ts` | changed |
| modules: add the column `Where it hides` to the rubric table in `schemas/shared/cores/clean-core/review/RUBRIC.md` | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S11: "an aggregate holding one entity; a name ending in boundary, context, manager or info; a builder method that assembles parts no caller reads" | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S12: "a service method computing from another object's fields; a service with no state; a service named after an action" | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S25: "if/else or switch over a field of a domain object; a literal compared in the use case; more than one return value built in the use case" | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| modules: write in `schemas/shared/cores/clean-core/review/RUBRIC.md` the `Where it hides` cell of row S28: "a service whose only caller is one use case; a service taking one entity and returning a new value from it" | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| modules: add row S31 to `schemas/shared/cores/clean-core/review/RUBRIC.md`: "Is this entity or aggregate a container made for the code, which someone who works in the process this code models would not recognise, by its name and what it holds, as a thing of their work?", layers `domain/entities, domain/aggregates`, with its `Where it hides` cell | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| modules: add row S32 to `schemas/shared/cores/clean-core/review/RUBRIC.md`: "Does this use case call a domain service, or branch around its result, for logic an entity or value object of its context could own?", layers `application/use-cases`, with its `Where it hides` cell | `schemas/shared/cores/clean-core/review/RUBRIC.md`, `application/use-cases` | unchanged: application/use-cases |
| app-domain: write the case `S31 · artificial-container` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, expecting `yes` | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` | changed |
| app-domain: write the case `S31 · thing-of-the-work` in `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md`, expecting `no` | `schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md` | changed |
| app-domain: write the case `S32 · service-instead-of-object` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`, expecting `yes` | `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md` | changed |
| app-domain: write the case `S32 · object-owns-the-rule` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`, expecting `no` | `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md` | changed |
| app-domain: record in `domain.scores.json` the score of the case S31 · artificial-container, measured with `pnpm run factory:dev expect domain --case S31/artificial-container --changed`, at 95 % or more | `domain.scores.json` | changed |
| app-domain: record in `domain.scores.json` the score of the case S31 · thing-of-the-work, measured with `pnpm run factory:dev expect domain --case S31/thing-of-the-work --changed`, at 95 % or more | `domain.scores.json` | changed |
| app-domain: record in `application.scores.json` the score of the case S32 · service-instead-of-object, measured with `pnpm run factory:dev expect application --case S32/service-instead-of-object --changed`, at 95 % or more | `application.scores.json` | changed |
| app-domain: record in `application.scores.json` the score of the case S32 · object-owns-the-rule, measured with `pnpm run factory:dev expect application --case S32/object-owns-the-rule --changed`, at 95 % or more | `application.scores.json` | changed |
| app-domain: add `checklist?: string[]` to the rubric row schema in `factory/audit/domain/schemas/audit-material.schema.ts` | `factory/audit/domain/schemas/audit-material.schema.ts` | changed |
| app-domain: read the `Where it hides` column into `checklist` in `AuditRubricService.parseRubric` in `factory/audit/domain/services/audit-rubric.service.ts` | `factory/audit/domain/services/audit-rubric.service.ts` | changed |
| app-domain: append the row's checklist after its question, as "Look for: …", in the instructions `AuditFunnelService` sends in `factory/audit/domain/services/audit-funnel.service.ts` | `factory/audit/domain/services/audit-funnel.service.ts` | changed |
| app-domain: print the row's checklist under each of its warnings in `AuditFindingValueObject.format` in `factory/audit/domain/value-objects/audit-finding.value-object.ts` | `factory/audit/domain/value-objects/audit-finding.value-object.ts` | changed |
| app-domain: make `AuditUseCase.execute` in `factory/audit/application/use-cases/audit.use-case.ts` judge every core file when `full` is true, whatever the recorded pass | `factory/audit/application/use-cases/audit.use-case.ts` | changed |
| cli-framework: give `AuditController.review` in `factory/audit/framework/controllers/audit.controller.ts` the option `full` and pass it to the use case | `factory/audit/framework/controllers/audit.controller.ts` | changed |
| cli-framework: add the `--full` flag to the audit route in `factory/audit/framework/handlers/audit.routes.ts`, passed to `AuditController.review` | `factory/audit/framework/handlers/audit.routes.ts` | changed |
| app-domain: write the steps `fullReviewRuns`, `rowWithChecklistFlags` and `warningPrintsChecklist` in `test/acceptance/audit/audit.feature.steps.ts` | `test/acceptance/audit/audit.feature.steps.ts` | changed |
| app-domain: regenerate `test/acceptance/audit/audit.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the outlines of `review-full-pass` and `review-gives-checklist` | `test/acceptance/audit/audit.feature.test.ts` | changed |
| app-domain: add to `test/unit/audit/domain/services/audit-rubric.service.test.ts` the case where `parseRubric` reads the `Where it hides` column into `checklist` | `test/unit/audit/domain/services/audit-rubric.service.test.ts` | changed |
| app-domain: add to `test/unit/audit/domain/services/audit-rubric.service.test.ts` the case where a table without the column yields no checklist | `test/unit/audit/domain/services/audit-rubric.service.test.ts` | changed |

## Procedures

None.
