---
change: factory-knows-no-schema
verdict: verified
digest: 5be4a4111a9ee88ffe84f92abc06f12bbd0758d494bd9f701bcefe001d05b6b7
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

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| modules: write `forbiddenNames` in `test/schemas/factory-knows-no-schema.test.ts`, reading schema names from each schema file, workstream ids and layer folders from each workstream file, rubric ids from each rubric, and harness paths from the layout file | `test/schemas/factory-knows-no-schema.test.ts` | changed |
| modules: add the `Kind` column to `schemas/shared/cores/clean-core/review/RUBRIC.md`, with `entity-schema` on S26, `inventory` on S27 and `ownership` on S28 | `schemas/shared/cores/clean-core/review/RUBRIC.md` | changed |
| app-domain: write the steps `rubricRowOfKind` and `rowTreatedAs` in `test/acceptance/audit/audit.feature.steps.ts`, and run `pnpm run factory:dev gauge make` | `test/acceptance/audit/audit.feature.steps.ts` | changed |
| app-domain: expose `roles` on the domain layer in `domain.rules.ts`, built from `VOCABULARY` and `ROLE`, as an optional field of the layer type | `domain.rules.ts` | changed |
| infrastructure: declare `coreLayout` and `CoreLayoutResponseSchema` in `audit.adapter-interface.ts` | `audit.adapter-interface.ts` | changed |
| adapters: implement `coreLayout` in `audit.adapter.ts` from the catalog's description of the product's core layers, including the domain layer's `roles` | `audit.adapter.ts` | changed |
| adapters: in `catalog.adapter.ts`, replace the `"clean-cli"` default with the project's default schema read from the OpenSpec config | `catalog.adapter.ts` | changed |
| modules: move `factory/change-control/framework/layout.json` to `schemas/shared/layout.json`, and make `tools/build.ts` copy it into the package's command | `factory/change-control/framework/layout.json`, `schemas/shared/layout.json`, `tools/build.ts` | changed |
| adapters: read the layout from the installed package in change control's plant adapter, and delete `factory/change-control/framework/layout.schema.ts`, keeping its schema in the adapter interface | `factory/change-control/framework/layout.schema.ts` | changed |
| infrastructure: add the two integration cases to `test/integration/audit/audit-repository.test.ts` and `test/integration/change-control/plant-repository.test.ts` | `test/integration/audit/audit-repository.test.ts`, `test/integration/change-control/plant-repository.test.ts` | changed |

## Procedures

None.
