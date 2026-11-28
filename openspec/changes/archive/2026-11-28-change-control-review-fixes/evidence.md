---
change: change-control-review-fixes
verdict: verified
digest: e32576211b79200c855372f3211e289e84e9a7f8ac4c11b964780f8b78e87efe
---

# Evidence of change-control-review-fixes

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| architecture/adapters | infrastructure-vocabulary · adapter files are named by their suffix | `wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/adapters | adapter-imports-no-domain-schema · adapters import no domain schema | `imports-domain-schema` breaks adapter-imports-no-domain-schema | passed |
| architecture/adapters | infrastructure-imports-only-core · adapters import only infrastructure, application and domain | `imports-entry` breaks infrastructure-imports-only-core | passed |
| architecture/adapters | no-framework-import · adapters import no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/adapters | infrastructure-names-the-role · adapters are named by their role | `class-named-helper` breaks infrastructure-names-the-role | passed |
| architecture/adapters | infrastructure-names-the-role · adapters are named by their role | `file-named-util` breaks infrastructure-names-the-role | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-raw-error` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-own-exception-class` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-without-cause` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-shared-exception` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/adapters | adapter-wraps-external-system · adapters wrap something outside the code | `adapter-forwards-callback` breaks adapter-wraps-external-system | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-without-adapter` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-exports-class` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-implements-interface · resource adapters implement an adapter interface | `adapter-without-interface` breaks adapter-implements-interface | passed |
| architecture/adapters | adapter-implements-interface · resource adapters implement an adapter interface | `implements-other-module-interface` breaks adapter-implements-interface | passed |
| architecture/application | application-vocabulary · application is a closed vocabulary | `folder-outside-vocabulary` breaks application-vocabulary | passed |
| architecture/application | application-vocabulary · application is a closed vocabulary | `wrong-suffix` breaks application-vocabulary | passed |
| architecture/application | application-vocabulary · application is a closed vocabulary | `services-folder` breaks application-vocabulary | passed |
| architecture/application | use-case-is-class-with-execute · application use cases are classes with execute() | `no-use-case-class` breaks use-case-is-class-with-execute | passed |
| architecture/application | repository-contract-is-interface · application repository contracts are exported interfaces | `no-interface` breaks repository-contract-is-interface | passed |
| architecture/application | repository-contract-is-interface · application repository contracts are exported interfaces | `prefixed-with-i` breaks repository-contract-is-interface | passed |
| architecture/application | application-imports-only-domain · application imports only domain | `imports-infrastructure` breaks application-imports-only-domain | passed |
| architecture/application | no-framework-import · application imports no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/application | no-environment · application never touches the environment | `calls-environment` breaks no-environment | passed |
| architecture/application | repository-method-naming · application repository methods say verb plus noun | `fetch-verb` breaks repository-method-naming | passed |
| architecture/application | repository-method-naming · application repository methods say verb plus noun | `bare-verb` breaks repository-method-naming | passed |
| architecture/application | repository-method-naming · application repository methods say verb plus noun | `get-returns-null` breaks repository-method-naming | passed |
| architecture/application | repository-method-naming · application repository methods say verb plus noun | `find-never-null` breaks repository-method-naming | passed |
| architecture/application | use-case-depends-on-contracts · application use cases depend only on repository interfaces and use cases | `depends-on-implementation` breaks use-case-depends-on-contracts | passed |
| architecture/application | use-case-depends-on-contracts · application use cases depend only on repository interfaces and use cases | `depends-on-adapter` breaks use-case-depends-on-contracts | passed |
| architecture/application | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/application | required-part-throws-in-domain · a missing required part fails in the domain | `use-case-throws-on-missing` breaks required-part-throws-in-domain | passed |
| architecture/application | use-case-branches-on-no-closed-set · a use case leaves closed-set policy to the domain | `use-case-branches-on-enum` breaks use-case-branches-on-no-closed-set | passed |
| architecture/application | Recorded rubric judgements | rubric S13 / vague-operation is yes | passed |
| architecture/application | Recorded rubric judgements | rubric S13 / reference is no | passed |
| architecture/application | Recorded rubric judgements | rubric S15 / field-copy is yes | passed |
| architecture/application | Recorded rubric judgements | rubric S15 / reference is no | passed |
| architecture/application | Recorded rubric judgements | rubric S18 / unrelated-methods is yes | passed |
| architecture/application | Recorded rubric judgements | rubric S18 / reference is no | passed |
| architecture/application | Recorded rubric judgements | rubric S19 / raw-props is yes | passed |
| architecture/application | Recorded rubric judgements | rubric S19 / reference is no | passed |
| architecture/application | Recorded rubric judgements | rubric S25 / discount-in-use-case is yes | passed |
| architecture/application | Recorded rubric judgements | rubric S25 / reference is no | passed |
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
| architecture/framework | framework-vocabulary · framework is a closed vocabulary | `folder-outside-vocabulary` breaks framework-vocabulary | passed |
| architecture/framework | framework-vocabulary · framework is a closed vocabulary | `wrong-suffix` breaks framework-vocabulary | passed |
| architecture/framework | framework-vocabulary · framework is a closed vocabulary | `controller-inside-ui` breaks framework-vocabulary | passed |
| architecture/framework | query-bridges-use-case · framework queries and mutations bridge a use case | `news-an-adapter` breaks query-bridges-use-case | passed |
| architecture/framework | query-bridges-use-case · framework queries and mutations bridge a use case | `no-use-case` breaks query-bridges-use-case | passed |
| architecture/framework | query-bridges-use-case · framework queries and mutations bridge a use case | `imports-repository-instance` breaks query-bridges-use-case | passed |
| architecture/framework | one-hook-per-file · framework hooks live one per file, named after the hook | `two-hooks-in-one-file` breaks one-hook-per-file | passed |
| architecture/framework | one-hook-per-file · framework hooks live one per file, named after the hook | `file-name-differs-from-hook` breaks one-hook-per-file | passed |
| architecture/framework | use-case-bridged-once · framework bridges every use case exactly once | `use-case-without-bridge` breaks use-case-bridged-once | passed |
| architecture/framework | use-case-bridged-once · framework bridges every use case exactly once | `use-case-with-two-bridges` breaks use-case-bridged-once | passed |
| architecture/framework | controller-exports-no-types · framework controllers and hooks export no types | `controller-exports-a-type` breaks controller-exports-no-types | passed |
| architecture/framework | query-keys-from-factory · framework query keys come from a factory | `literal-query-key` breaks query-keys-from-factory | passed |
| architecture/framework | view-model-imports-only-domain · framework view-models import only domain | `imports-application` breaks view-model-imports-only-domain | passed |
| architecture/framework | no-framework-import · framework view-models import no React | `view-model-imports-react` breaks no-framework-import | passed |
| architecture/framework | store-imports-domain-and-view-models · framework stores import only domain and view-models | `imports-react-query` breaks store-imports-domain-and-view-models | passed |
| architecture/framework | store-imports-domain-and-view-models · framework stores import only domain and view-models | `imports-infrastructure` breaks store-imports-domain-and-view-models | passed |
| architecture/framework | no-environment · framework queries, mutations, view-models and stores never touch the environment | `store-calls-environment` breaks no-environment | passed |
| architecture/framework | no-environment · framework queries, mutations, view-models and stores never touch the environment | `controller-calls-environment` breaks no-environment | passed |
| architecture/framework | controller-reaches-core-through-queries · framework controllers reach the core only through queries, mutations and stores | `imports-infrastructure` breaks controller-reaches-core-through-queries | passed |
| architecture/framework | controller-reaches-core-through-queries · framework controllers reach the core only through queries, mutations and stores | `imports-ui` breaks controller-reaches-core-through-queries | passed |
| architecture/framework | controller-reaches-core-through-queries · framework controllers reach the core only through queries, mutations and stores | `reads-cache-itself` breaks controller-reaches-core-through-queries | passed |
| architecture/framework | no-hooks · hooks live only in the framework | `core-exports-a-hook` breaks no-hooks | passed |
| architecture/framework | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/framework | Recorded rubric judgements | rubric S01 / business-condition is yes | passed |
| architecture/framework | Recorded rubric judgements | rubric S01 / reference is no | passed |
| architecture/framework | Recorded rubric judgements | rubric S02 / cached-record-copy is yes | passed |
| architecture/framework | Recorded rubric judgements | rubric S02 / reference is no | passed |
| architecture/framework | Recorded rubric judgements | rubric S03 / excess-view-state is yes | passed |
| architecture/framework | Recorded rubric judgements | rubric S03 / reference is no | passed |
| architecture/framework | Recorded rubric judgements | rubric S04 / copied-range is yes | passed |
| architecture/framework | Recorded rubric judgements | rubric S04 / reference is no | passed |
| architecture/framework | Recorded rubric judgements | rubric S21 / raw-query-result is yes | passed |
| architecture/framework | Recorded rubric judgements | rubric S21 / reference is no | passed |
| architecture/framework | Recorded rubric judgements | rubric S22 / rebuilt-money-format is yes | passed |
| architecture/framework | Recorded rubric judgements | rubric S22 / reference is no | passed |
| architecture/infrastructure | infrastructure-vocabulary · infrastructure folders form a closed vocabulary | `folder-outside-vocabulary` breaks infrastructure-vocabulary | passed |
| architecture/infrastructure | infrastructure-vocabulary · infrastructure folders form a closed vocabulary | `wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/infrastructure | infrastructure-vocabulary · infrastructure folders form a closed vocabulary | `emergent-wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/infrastructure | repository-implements-interface · infrastructure repositories implement their interface | `no-implements` breaks repository-implements-interface | passed |
| architecture/infrastructure | repository-implements-interface · infrastructure repositories implement their interface | `extends-base-without-interface` breaks repository-implements-interface | passed |
| architecture/infrastructure | repository-implements-interface · infrastructure repositories implement their interface | `named-by-technology` breaks repository-implements-interface | passed |
| architecture/infrastructure | infrastructure-imports-only-core · infrastructure imports only application and domain | `imports-entry` breaks infrastructure-imports-only-core | passed |
| architecture/infrastructure | infrastructure-imports-only-core · infrastructure imports only application and domain | `imports-adapter` breaks infrastructure-imports-only-core | passed |
| architecture/infrastructure | no-framework-import · infrastructure files import no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/infrastructure | only-adapters-touch-environment · infrastructure adapters alone talk to the environment | `uses-platform-global` breaks only-adapters-touch-environment | passed |
| architecture/infrastructure | repository-never-news-adapter · infrastructure repositories construct no adapter | `news-adapter-in-default` breaks repository-never-news-adapter | passed |
| architecture/infrastructure | repository-never-news-adapter · infrastructure repositories construct no adapter | `news-adapter-in-method` breaks repository-never-news-adapter | passed |
| architecture/infrastructure | infrastructure-names-the-role · infrastructure names every object by its role | `class-named-helper` breaks infrastructure-names-the-role | passed |
| architecture/infrastructure | infrastructure-names-the-role · infrastructure names every object by its role | `file-named-util` breaks infrastructure-names-the-role | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-raw-error` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-own-exception-class` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-without-cause` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions | `throws-shared-exception` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/infrastructure | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/infrastructure | repository-returns-records · infrastructure repositories return records, not domain objects | `repository-builds-entity` breaks repository-returns-records | passed |
| architecture/infrastructure | repository-returns-records · infrastructure repositories return records, not domain objects | `repository-imports-entity` breaks repository-returns-records | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `typed-by-adapter-class` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `imports-adapter-file` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface | `imports-adapter-with-extension` breaks repository-depends-on-adapter-interface | passed |
| architecture/infrastructure | repository-parses-only-ports · an adapter parses what it returns | `repository-parses-adapter-output` breaks repository-parses-only-ports | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S05 / domain-return is yes | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S05 / reference is no | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S10 / unparsed-record is yes | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S10 / reference is no | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S14 / three-resource-clients is yes | passed |
| architecture/infrastructure | Recorded rubric judgements | rubric S14 / reference is no | passed |
| architecture/integration | integration-test-targets-repository-implementation · integration tests target an existing repository implementation | `test-without-implementation` breaks integration-test-targets-repository-implementation | passed |
| architecture/integration | integration-test-targets-repository-implementation · integration tests target an existing repository implementation | `test-outside-module-folder` breaks integration-test-targets-repository-implementation | passed |
| architecture/integration | integration-test-targets-repository-implementation · integration tests target an existing repository implementation | `test-without-repository-suffix` breaks integration-test-targets-repository-implementation | passed |
| architecture/integration | A reference module satisfies the integration rules | `reference` breaks no rule | passed |
| architecture/modules | modules-are-isolated · modules do not import one another | `imports-another-module` breaks modules-are-isolated | passed |
| architecture/modules | shared-imports-no-module · shared imports nothing from a module | `shared-imports-module` breaks shared-imports-no-module | passed |
| architecture/modules | no-import-cycles · modules form no import cycles | `import-cycle` breaks no-import-cycles | passed |
| architecture/modules | every-file-in-a-zone · every file of src belongs to a zone | `file-outside-every-zone` breaks every-file-in-a-zone | passed |
| architecture/modules | no-tests-in-src · src holds no test | `test-inside-src` breaks no-tests-in-src | passed |
| architecture/modules | schema-package-only-at-boundaries · the schema package is imported only where shapes are declared | `schema-package-in-entity` breaks schema-package-only-at-boundaries | passed |
| architecture/modules | schema-package-only-at-boundaries · the schema package is imported only where shapes are declared | `schema-package-in-use-case` breaks schema-package-only-at-boundaries | passed |
| architecture/modules | schema-package-only-at-boundaries · the schema package is imported only where shapes are declared | `schema-package-in-repository` breaks schema-package-only-at-boundaries | passed |
| architecture/modules | no-any-in-core · the core declares no any | `any-in-entity` breaks no-any-in-core | passed |
| architecture/modules | no-any-in-core · the core declares no any | `any-in-repository` breaks no-any-in-core | passed |
| architecture/modules | no-any-in-core · the core declares no any | `record-any-in-use-case` breaks no-any-in-core | passed |
| architecture/modules | no-raw-error-in-core · domain and application throw only domain exceptions | `raw-error-in-entity` breaks no-raw-error-in-core | passed |
| architecture/modules | no-raw-error-in-core · domain and application throw only domain exceptions | `raw-error-in-use-case` breaks no-raw-error-in-core | passed |
| architecture/modules | no-harness-escapes · product code never switches the harness off | `lint-rule-disabled` breaks no-harness-escapes | passed |
| architecture/modules | no-harness-escapes · product code never switches the harness off | `type-error-suppressed` breaks no-harness-escapes | passed |
| architecture/modules | no-harness-escapes · product code never switches the harness off | `type-error-expected` breaks no-harness-escapes | passed |
| architecture/modules | no-harness-escapes · product code never switches the harness off | `cast-through-unknown` breaks no-harness-escapes | passed |
| architecture/modules | A reference module satisfies every cross-module rule | `reference` breaks no rule | passed |
| architecture/modules | A module check reports findings on the selected module | the check for `shared` reports `neither the rule violation nor the unused file` | passed |
| architecture/modules | A module check reports findings on the selected module | the check for `production` reports `only the rule violation` | passed |
| architecture/modules | A module check reports findings on the selected module | the check for `whole line` reports `the rule violation and the unused file` | passed |
| architecture/modules | code-breathes · statements are separated by blank lines | `return-glued` breaks code-breathes | passed |
| architecture/modules | code-breathes · statements are separated by blank lines | `multiline-glued` breaks code-breathes | passed |
| architecture/modules | code-breathes · statements are separated by blank lines | `multiline-block-glued` breaks code-breathes | passed |
| architecture/modules | code-breathes · statements are separated by blank lines | `members-glued` breaks code-breathes | passed |
| architecture/modules | Recorded rubric judgements | rubric S08 / cross-module-import is yes | passed |
| architecture/modules | Recorded rubric judgements | rubric S08 / reference is no | passed |
| factory/quality/inspect-work-order | Evidence matches every scenario to what proves it | `3` of `3` scenario(s) passing makes the change `verified` | passed |
| factory/quality/inspect-work-order | Evidence matches every scenario to what proves it | `2` of `3` scenario(s) passing makes the change `not verified` | passed |
| factory/quality/inspect-work-order | Evidence matches every scenario to what proves it | `0` of `0` scenario(s) passing makes the change `verified` | passed |
| factory/quality/inspect-work-order | A failing check is feedback, never a fix | `infrastructure` failing its check raises feedback and changes `0` product file(s) | passed |
| factory/quality/inspect-work-order | A failing check is feedback, never a fix | `modules` failing its check raises feedback and changes `0` product file(s) | passed |
| factory/quality/inspect-work-order | The rubric review runs only where its key is configured | with the review key `configured` the review is `run` and the change is `verified` | passed |
| factory/quality/inspect-work-order | The rubric review runs only where its key is configured | with the review key `absent` the review is `skipped` and the change is `verified` | passed |
| factory/quality/inspect-work-order | The rubric review runs only where its key is configured | with the review key `configured` the review is `incomplete` and the change is `not verified` | passed |
| factory/quality/inspect-work-order | A review warning is recorded and fails nothing | `2` review warning(s) leave the change `verified` | passed |
| factory/quality/inspect-work-order | A review warning is recorded and fails nothing | `0` review warning(s) leave the change `verified` | passed |
| factory/quality/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure tagged for `local` is recorded as `executed` | passed |
| factory/quality/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure tagged for `sandbox` is recorded as `executed` | passed |
| factory/quality/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure tagged for `prod` is recorded as `reviewed only` | passed |
| factory/quality/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure in `sandbox` probed `declined` with outcome `none` is recorded as `declined` and the change is `verified` | passed |
| factory/quality/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure in `sandbox` probed `declined` with outcome `passed` is recorded as `executed` and the change is `verified` | passed |
| factory/quality/inspect-work-order | A procedure is exercised only in the environments where that is safe | a procedure in `sandbox` probed `2026-11-16` with outcome `none` is recorded as `not executed` and the change is `not verified` | passed |
| factory/quality/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `a project`, the scenarios of `orders/get-order` are read from `test/acceptance/orders/get-order.feature.test.ts` | passed |
| factory/quality/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `the command's repository`, the scenarios of `architecture/domain` are read from `schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts` | passed |
| factory/quality/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `the command's repository`, the scenarios of `factory/quality/inspect-work-order` are read from `test/acceptance/quality/inspect-work-order.feature.test.ts` | passed |
| factory/quality/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `a project`, the scenarios of `factory/quality/audit` are read from `test/acceptance/quality/audit.feature.test.ts` | passed |
| factory/quality/inspect-work-order | A scenario is matched to the test generated from its spec, where generation writes it | verifying in `a project`, the scenarios of `api/orders/get-order` are read from `test/acceptance/orders/get-order.feature.test.ts` | passed |
| factory/quality/inspect-work-order | A spec no test is generated from is proved by the person's word | in `the command's repository`, `flow/plan` with `0` generated test(s) and the person's word `none` is `unproved` | passed |
| factory/quality/inspect-work-order | A spec no test is generated from is proved by the person's word | in `the command's repository`, `flow/plan` with `0` generated test(s) and the person's word `proved` is `proved by the person's word` | passed |
| factory/quality/inspect-work-order | A spec no test is generated from is proved by the person's word | in `a project`, `orders/get-order` with `0` generated test(s) and the person's word `proved` is `unproved` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `nothing fails` makes the change `verified`, feedback on `nothing` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `no-unused-files names src/orders/framework/ui/orders-list/old-row.component.tsx` makes the change `not verified`, feedback on `react` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `duplication-below-threshold names src/orders/domain/entities/order.entity.ts` makes the change `not verified`, feedback on `app-domain` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | on a `web` product, `the end-to-end test cancel-order fails` makes the change `not verified`, feedback on `the change` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | on a `node` product, `no-unused-files names src/orders/infrastructure/adapter-interfaces/order.adapter-interface.ts` makes the change `not verified`, feedback on `infrastructure` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | on a `node` product, `nothing fails, and it has no end-to-end tests` makes the change `verified`, feedback on `nothing` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | the end-to-end test `cancel-order` `passes` is recorded `passed` | passed |
| factory/quality/inspect-work-order | Verify proves the product works as a whole | the end-to-end test `cancel-order` `fails` is recorded `failed` | passed |
| factory/quality/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `nothing` needs `0` acceptance tests | passed |
| factory/quality/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `an addition` needs `1` acceptance tests | passed |
| factory/quality/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `a change` needs `1` acceptance tests | passed |
| factory/quality/inspect-work-order | A delta that only removes requirements needs no acceptance test | a removal with `a rename` needs `1` acceptance tests | passed |
| factory/quality/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion passing produces passed | passed |
| factory/quality/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion failed produces failed | passed |
| factory/quality/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion skipped produces failed | passed |
| factory/quality/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion absent produces missing | passed |
| factory/quality/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion other requirement produces missing | passed |
| factory/quality/inspect-work-order | Repository suites prove each changed scenario by name | Repository assertion other title produces missing | passed |
| implementer |  |  | passed, by the person's word |

## Checks

Every check passes.

## Review

Run: 58 warning(s).
- S24 p=0.88 factory/engineering/domain/aggregates/process.aggregate.ts:71-72 — Separate distinct logical steps with a blank line
- S24 p=0.92 factory/engineering/domain/aggregates/process.aggregate.ts:95-97 — Separate distinct logical steps with a blank line
- S24 p=0.98 factory/engineering/domain/aggregates/process.aggregate.ts:161-175 — Separate distinct logical steps with a blank line
- S19 p=0.87 factory/maintenance/application/use-cases/find-suspect-procedures.use-case.ts:4-17 — The use case hydrates into domain objects what it reads from the repository
- S10 p=0.95 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:17-21 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.90 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:23-23 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.95 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:32-40 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.92 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:42-48 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.99 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:125-142 — Separate distinct logical steps with a blank line
- S24 p=0.86 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:143-150 — Separate distinct logical steps with a blank line
- S10 p=0.91 factory/maintenance/infrastructure/adapters/equipment.adapter.ts:186-207 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.87 factory/maintenance/infrastructure/repository-implementations/equipment.repository-implementation.ts:17-19 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.94 factory/maintenance/infrastructure/repository-implementations/equipment.repository-implementation.ts:37-39 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.92 factory/maintenance/infrastructure/repository-implementations/equipment.repository-implementation.ts:41-47 — Raw external data is typed as an unknown record until the adapter interface validates it
- S18 p=0.91 factory/production/application/repository-interfaces/dispatch.repository-interface.ts:1-6 — A use case that only forwards to a repository is still a candidate for an atomic use case, never for an application service
- S19 p=0.90 factory/production/application/use-cases/assess-work-order.use-case.ts:15-39 — The use case hydrates into domain objects what it reads from the repository
- S19 p=0.88 factory/production/application/use-cases/assess-work-order.use-case.ts:41-53 — The use case hydrates into domain objects what it reads from the repository
- S24 p=0.94 factory/production/application/use-cases/close-work-order.use-case.ts:17-35 — Separate distinct logical steps with a blank line
- S19 p=0.89 factory/production/application/use-cases/close-work-order.use-case.ts:37-64 — The use case hydrates into domain objects what it reads from the repository
- S24 p=0.92 factory/production/application/use-cases/close-work-order.use-case.ts:37-64 — Separate distinct logical steps with a blank line
- S24 p=0.99 factory/production/application/use-cases/dispatch-work-order.use-case.ts:10-46 — Separate distinct logical steps with a blank line
- S19 p=0.91 factory/production/application/use-cases/project-drawings.use-case.ts:5-38 — The use case hydrates into domain objects what it reads from the repository
- S25 p=0.86 factory/production/application/use-cases/project-drawings.use-case.ts:5-38 — A branch that decides a business rule lives in the domain
- S25 p=0.91 factory/production/application/use-cases/validate-work-order.use-case.ts:4-27 — A branch that decides a business rule lives in the domain
- S24 p=0.88 factory/production/domain/schemas/plan-document.schema.ts:111-147 — Separate distinct logical steps with a blank line
- S24 p=0.88 factory/production/domain/services/standing-records.service.ts:42-75 — Separate distinct logical steps with a blank line
- S24 p=0.88 factory/production/domain/services/standing-records.service.ts:139-177 — Separate distinct logical steps with a blank line
- S24 p=0.85 factory/production/framework/controllers/production.controller.ts:67-105 — Separate distinct logical steps with a blank line
- S24 p=0.87 factory/production/framework/controllers/production.controller.ts:107-123 — Separate distinct logical steps with a blank line
- S10 p=0.96 factory/production/infrastructure/adapter-interfaces/standing-record.adapter-interface.ts:4-6 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.95 factory/production/infrastructure/adapter-interfaces/work-order-assessment.adapter-interface.ts:3-7 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.98 factory/production/infrastructure/adapters/andon-signal.adapter.ts:14-36 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.89 factory/production/infrastructure/adapters/dispatch.adapter.ts:5-25 — Separate distinct logical steps with a blank line
- S24 p=0.98 factory/production/infrastructure/adapters/stage-start.adapter.ts:5-42 — Separate distinct logical steps with a blank line
- S18 p=0.93 factory/quality/application/repository-interfaces/final-inspection.repository-interface.ts:5-18 — A use case that only forwards to a repository is still a candidate for an atomic use case, never for an application service
- S24 p=0.98 factory/quality/application/use-cases/hold-stage.use-case.ts:12-51 — Separate distinct logical steps with a blank line
- S25 p=0.95 factory/quality/application/use-cases/hold-stage.use-case.ts:12-51 — A branch that decides a business rule lives in the domain
- S24 p=0.87 factory/quality/application/use-cases/hold-stage.use-case.ts:53-71 — Separate distinct logical steps with a blank line
- S24 p=0.97 factory/quality/application/use-cases/inspect-work-order.use-case.ts:19-43 — Separate distinct logical steps with a blank line
- S24 p=0.93 factory/quality/application/use-cases/inspect-work-order.use-case.ts:45-70 — Separate distinct logical steps with a blank line
- S10 p=0.91 factory/quality/infrastructure/adapter-interfaces/drawing.adapter-interface.ts:3-3 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.91 factory/quality/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts:7-7 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.99 factory/quality/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts:17-17 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.98 factory/quality/infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts:14-18 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.87 factory/quality/infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts:26-26 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.98 factory/quality/infrastructure/adapters/drawing.adapter.ts:34-67 — Separate distinct logical steps with a blank line
- S24 p=0.97 factory/quality/infrastructure/adapters/file-rubric-history.adapter.ts:32-61 — Separate distinct logical steps with a blank line
- S10 p=0.93 factory/quality/infrastructure/adapters/gauge-run.adapter.ts:36-40 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.98 factory/quality/infrastructure/adapters/gauge-run.adapter.ts:44-51 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.97 factory/quality/infrastructure/adapters/gauge-run.adapter.ts:54-91 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.94 factory/quality/infrastructure/adapters/sample-inspection.adapter.ts:38-49 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.91 factory/quality/infrastructure/adapters/sample-inspection.adapter.ts:153-154 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.90 factory/quality/infrastructure/adapters/sample-inspection.adapter.ts:156-215 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.92 factory/quality/infrastructure/repository-implementations/audit.repository-implementation.ts:41-47 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.89 factory/quality/infrastructure/repository-implementations/final-inspection.repository-implementation.ts:14-22 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.96 factory/quality/infrastructure/repository-implementations/final-inspection.repository-implementation.ts:24-37 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.95 factory/shared/infrastructure/adapters/paths.adapter.ts:142-143 — Raw external data is typed as an unknown record until the adapter interface validates it
- S10 p=0.88 factory/shared/infrastructure/adapters/runtime.adapter.ts:1-11 — Raw external data is typed as an unknown record until the adapter interface validates it

## Procedures

| Procedure | Environment | Treatment | Outcome |
| --- | --- | --- | --- |
| maintain-architecture-rules | local | executed | passed |
