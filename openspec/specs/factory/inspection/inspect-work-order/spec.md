# factory/inspection/inspect-work-order Specification

## Purpose
Verifying a change: the checks and tests the schema's validator names are run on what was built, every scenario of the change is matched to what proves it, and the result is written as evidence. Verifying judges and records; it never fixes.

## Requirements

### Requirement: Evidence matches every scenario to what proves it

`@by:agent`

The verify phase SHALL write evidence that matches each scenario of the change to the test that proves it, and SHALL report the change as verified only when every scenario is matched to a passing test and every check passes. A change with no scenario SHALL be verified on its checks alone.

#### Scenario Outline: `<passing>` of `<scenarios>` scenario(s) passing makes the change `<verdict>`

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** `<passing>` of them pass their acceptance test <!-- scenariosPassing -->
- **AND** every check of its workstreams passes <!-- everyCheckPasses -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence matches `<passing>` scenario(s) to a passing test <!-- evidenceMatchesScenarios -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | scenarios | passing | verdict      |
  | --------- | ------- | ------------ |
  | 3         | 3       | verified     |
  | 3         | 2       | not verified |
  | 0         | 0       | verified     |

### Requirement: A failing check is feedback, never a fix

`@by:agent`

When a check or a test fails, the verify phase SHALL raise feedback naming the workstream it belongs to and SHALL change no file of the product.

#### Scenario Outline: `<workstream>` failing its check raises feedback and changes `<changedFiles>` product file(s)

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** the workstream `<workstream>` fails its check <!-- workstreamFailsCheck -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** feedback is raised naming the workstream `<workstream>` <!-- feedbackNamesWorkstream -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** `<changedFiles>` file(s) of the product changed <!-- productFilesChanged -->

##### Examples:

  | scenarios | workstream     | verdict      | changedFiles |
  | --------- | -------------- | ------------ | ------------ |
  | 3         | infrastructure | not verified | 0            |
  | 3         | modules        | not verified | 0            |

### Requirement: The rubric review runs only where its key is configured

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

The verify phase SHALL run the rubric review of each product whose schema has a rubric, with the key the project configures for its decision model. The evidence SHALL say what happened. While that key is absent the review does not run: the evidence SHALL record it as incomplete, naming the variable, and the change SHALL be reported not verified. When the review reports itself incomplete, for a key the model refused, an allowance used up or any other cause, the evidence SHALL record it as incomplete with its causes and the change SHALL be reported not verified until a complete review runs.

#### Scenario Outline: with the review key `<key>` the review is `<review>` and the change is `<verdict>`

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** `<passing>` of them pass their acceptance test <!-- scenariosPassing -->
- **AND** every check of its workstreams passes <!-- everyCheckPasses -->
- **AND** the project's review key is `<key>` <!-- reviewKeyIs -->
- **AND** the review run is `<run>` <!-- reviewRunIs -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence records the review as `<review>` <!-- evidenceRecordsReviewAs -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | scenarios | passing | key        | run        | review     | verdict      |
  | --------- | ------- | ---------- | ---------- | ---------- | ------------ |
  | 3         | 3       | configured | complete   | run        | verified     |
  | 3         | 3       | absent     | not run    | incomplete | not verified |
  | 3         | 3       | configured | incomplete | incomplete | not verified |
  | 3         | 3       | refused    | incomplete | incomplete | not verified |

### Requirement: A review warning is recorded and fails nothing

`@by:agent`

Each warning the rubric review raises SHALL be listed in the evidence with its row and its certainty. A warning SHALL NOT make the change not verified.

#### Scenario Outline: `<warnings>` review warning(s) leave the change `<verdict>`

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** `<passing>` of them pass their acceptance test <!-- scenariosPassing -->
- **AND** every check of its workstreams passes <!-- everyCheckPasses -->
- **AND** the project's review key is `<key>` <!-- reviewKeyIs -->
- **AND** the review raises `<warnings>` warning(s) <!-- reviewRaisesWarnings -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence lists `<warnings>` review warning(s) <!-- evidenceListsWarnings -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | scenarios | passing | key        | warnings | verdict  |
  | --------- | ------- | ---------- | -------- | -------- |
  | 3         | 3       | configured | 2        | verified |
  | 3         | 3       | configured | 0        | verified |

### Requirement: A procedure is exercised only in the environments where that is safe

`@by:agent`

For each procedure the change's plan carries, the verify phase SHALL execute it in the `local` and `sandbox` environments it is tagged with and record the outcome of its verification step. It SHALL NOT execute a procedure in `prod`; there the evidence SHALL record the procedure as reviewed only. A procedure the person declined while planning, and for which no outcome is given, SHALL be recorded as declined and SHALL NOT make the change not verified; given an outcome, it SHALL be recorded as executed like any other.

#### Scenario Outline: a procedure tagged for `<env>` is recorded as `<treatment>`

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** its plan carries a procedure tagged for the environment `<env>` <!-- planProcedureTaggedFor -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence records the procedure in `<env>` as `<treatment>` <!-- evidenceRecordsProcedureAs -->

##### Examples:

  | scenarios | env     | treatment     |
  | --------- | ------- | ------------- |
  | 0         | local   | executed      |
  | 0         | sandbox | executed      |
  | 0         | prod    | reviewed only |

#### Scenario Outline: a procedure in `<env>` probed `<probed>` with outcome `<outcome>` is recorded as `<treatment>` and the change is `<verdict>`

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** its plan carries a procedure in `<env>` probed `<probed>` <!-- planProcedureProbedAs -->
- **AND** the procedure's outcome is `<outcome>` <!-- procedureOutcomeIs -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence records the procedure in `<env>` as `<treatment>` <!-- evidenceRecordsProcedureAs -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | scenarios | env     | probed     | outcome | treatment    | verdict      |
  | --------- | ------- | ---------- | ------- | ------------ | ------------ |
  | 0         | sandbox | declined   | none    | declined     | verified     |
  | 0         | sandbox | declined   | passed  | executed     | verified     |
  | 0         | sandbox | 2026-11-16 | none    | not executed | not verified |

### Requirement: A scenario is matched to the test generated from its spec, where generation writes it

`@by:agent`

Verification SHALL read the scenarios of each delta spec from the test generation writes for that spec: under the configured acceptance root of the line that owns the spec, by module and use case even with a custom spec prefix, and next to the spec's step adapter for a spec of the repository the command is developed in that no line declares.

#### Scenario Outline: verifying in `<where>`, the scenarios of `<spec>` are read from `<test>`

- **GIVEN** a change of `<where>` with a delta spec `<spec>` <!-- changeOfWithDeltaSpec -->
- **AND** the step adapter of `<spec>` is held in `<adapterFolder>` <!-- stepAdapterHeldIn -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** its scenarios are read from the test `<test>` <!-- scenariosReadFromTest -->

##### Examples:

  | where                    | spec             | adapterFolder          | test                                             |
  | ------------------------ | ---------------- | ---------------------- | ------------------------------------------------ |
  | a project                | orders/get-order | test/acceptance/orders | test/acceptance/orders/get-order.feature.test.ts |
  | the command's repository | architecture/domain | schemas/shared/cores/clean-core/workstreams/app-domain | schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts |
  | the command's repository | factory/quality/inspect-work-order | test/acceptance/quality | test/acceptance/quality/inspect-work-order.feature.test.ts |
  | a project                | factory/quality/audit | test/acceptance/quality | test/acceptance/quality/audit.feature.test.ts |
  | a project                | api/orders/get-order | test/acceptance/orders | test/acceptance/orders/get-order.feature.test.ts |

### Requirement: A spec no test is generated from is proved by the person's word

`@by:agent`

In the repository the command is developed in, generation writes no test for a spec that has no step adapter. Verification SHALL report such a delta spec as unproved and the change as not verified, unless the person states that the spec is proved; the evidence SHALL then record that spec as proved by the person's word. In a project the person's word SHALL prove nothing: a spec without a generated test stays unproved.

#### Scenario Outline: in `<where>`, `<spec>` with `<tests>` generated test(s) and the person's word `<word>` is `<proof>`

- **GIVEN** a change of `<where>` with a delta spec `<spec>` <!-- changeOfWithDeltaSpec -->
- **AND** generation writes `<tests>` test(s) for `<spec>` <!-- generationWritesTests -->
- **AND** the person's word on `<spec>` is `<word>` <!-- personsWordOn -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence records `<spec>` as `<proof>` <!-- evidenceRecordsSpecAs -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | where                    | spec             | tests | word   | proof                       | verdict      |
  | ------------------------ | ---------------- | ----- | ------ | --------------------------- | ------------ |
  | the command's repository | flow/plan        | 0     | none   | unproved                    | not verified |
  | the command's repository | flow/plan        | 0     | proved | proved by the person's word | verified     |
  | a project                | orders/get-order | 0     | proved | unproved                    | not verified |

### Requirement: Verify proves the product works as a whole

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

Verify SHALL demand that, besides every zone, the whole-product checks and the end-to-end tests of each product the change builds be attested, whatever its platform and whether or not its plan lists screens. It SHALL run only the ones that are not current, and SHALL record each end-to-end test in the evidence with its result, read from the commit that attests it when that is current. A failing whole-product check or end-to-end test SHALL make the change not verified and SHALL be raised as feedback on the workstream that owns the file it names, or on the change when it names none. A product that holds no end-to-end test SHALL record none. Verify SHALL change no file of the product.

#### Scenario Outline: on a `<platform>` product, `<failure>` makes the change `<verdict>`, feedback on `<raisedOn>`

- **GIVEN** a built change of a `<platform>` product <!-- builtChangeOfPlatform -->
- **AND** `<failure>` <!-- wholeProductFailure -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** feedback is raised on `<raisedOn>` <!-- feedbackRaisedOn -->

##### Examples:

  | platform | failure                                                                              | verdict      | raisedOn          |
  | -------- | ------------------------------------------------------------------------------------ | ------------ | ----------------- |
  | web      | nothing fails                                                                        | verified     | nothing           |
  | web      | no-unused-files names src/orders/framework/ui/orders-list/old-row.component.tsx      | not verified | react-framework   |
  | web      | duplication-below-threshold names src/orders/domain/entities/order.entity.ts         | not verified | app-domain        |
  | web      | the end-to-end test cancel-order fails                                               | not verified | the change        |
  | node     | no-unused-files names src/orders/infrastructure/adapter-interfaces/order.adapter-interface.ts                     | not verified | infrastructure    |
  | node     | nothing fails, and it has no end-to-end tests                                        | verified     | nothing           |
  | node     | the end-to-end test create-order fails                                               | not verified | the change        |

#### Scenario Outline: the end-to-end test `<test>` `<result>` is recorded `<recorded>`

- **GIVEN** a built change of a `<platform>` product <!-- builtChangeOfPlatform -->
- **AND** the end-to-end test `<test>` `<result>` <!-- e2eTestResult -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence records `<test>` as `<recorded>` <!-- evidenceRecordsE2e -->

##### Examples:

  | platform | test         | result | recorded |
  | -------- | ------------ | ------ | -------- |
  | web      | cancel-order | passes | passed   |
  | web      | cancel-order | fails  | failed   |
  | node     | create-order | passes | passed   |
  | node     | create-order | fails  | failed   |

### Requirement: A delta that only removes requirements needs no acceptance test

`@by:person`

Verification SHALL exclude delta specs that only remove requirements from acceptance evidence. A delta with a removal and another operation SHALL still require proof. The rest of the change's checks and evidence SHALL still determine its verdict.

#### Scenario Outline: a removal with `<remaining>` needs `<tests>` acceptance tests

- **GIVEN** a built change removes a requirement with `<remaining>` in the same delta <!-- removalLeaves -->
- **AND** the remaining acceptance test is `<status>` <!-- remainingAcceptanceIs -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** it requests `<tests>` acceptance test files <!-- acceptanceFilesRequested -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | remaining    | status  | tests | verdict      |
  | nothing      | missing | 0     | verified     |
  | an addition  | missing | 1     | not verified |
  | a change     | passing | 1     | verified     |
  | a rename     | missing | 1     | not verified |

### Requirement: Repository suites prove each changed scenario by name

`@by:person`

For a repository capability with no generated adapter, verify SHALL execute its checked-in `test/schemas/<spec>.test.ts` when present. It SHALL match every concrete scenario of an added or modified requirement against a passing Vitest assertion with the same requirement and title. It SHALL identify each missing or failing scenario in the evidence and leave the change unverified. A passing test under another requirement SHALL NOT substitute for a missing scenario.

#### Scenario Outline: Repository assertion <assertion> produces <proof>

- **GIVEN** a repository suite with a named scenario and an assertion that is `<assertion>` <!-- namedSuiteAssertion -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the evidence for the named scenario is `<proof>` <!-- namedScenarioProof -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | assertion | proof | verdict |
  | --- | --- | --- |
  | passing | passed | verified |
  | failed | failed | not verified |
  | skipped | failed | not verified |
  | absent | missing | not verified |
  | other requirement | missing | not verified |
  | other title | missing | not verified |

### Requirement: Verify leaves its evidence outside the change

`@by:person` [`@origin:2026-12-01-artifacts-are-declared`](https://github.com/aquine-kujaruk/openspec-schemas/issues/272)

The verify phase SHALL record a passing verdict as the digest of the verified code in the change's metadata (`x-verified`), SHALL remove it when the change is not verified, and SHALL write the readable evidence to a file under the system's temporary folder, printing its path, so that it goes into the pull request. It SHALL write no file into the change's folder.

#### Scenario Outline: verifying a change `<verdict>` records `<metadata>` and writes `<files>` file(s) into the change

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** `<passing>` of them pass their acceptance test <!-- scenariosPassing -->
- **AND** every check of its workstreams passes <!-- everyCheckPasses -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** its metadata records `<metadata>` <!-- metadataRecords -->
- **AND** verify wrote `<files>` file(s) into the change's folder <!-- filesWrittenIntoChange -->

##### Examples:

  | scenarios | passing | verdict      | metadata               | files |
  | --------- | ------- | ------------ | ---------------------- | ----- |
  | 3         | 3       | verified     | the digest of the code | 0     |
  | 3         | 2       | not verified | no verification        | 0     |

### Requirement: Verify proves each ticked task by what it changes

`@by:agent` [`@origin:2026-12-05-verify-proves-what-a-task-changes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/327)

Verify SHALL read every ticked task of the plan and the file paths it names in backticks. A backticked name is a file path when it holds no space or placeholder and ends in a known extension, or names a folder ending in `/`. A bare extension (`.html`) or a folder that neither the base, the branch nor the diff holds is a word, not a path. A ticked task SHALL be proved when at least one path it names differs on the branch from the base the change was opened from. It SHALL also be proved when every path it names is one the branch cannot show as changed:

- a path git ignores;
- a path outside the repository;
- a path that is gone when the task says it deletes or removes it.

A ticked task tagged `@unchanged` SHALL be proved without any path changing. Any other ticked task SHALL make the change not verified. It SHALL be raised as feedback on the workstream the task names, or on the change when it names none. The evidence SHALL list each ticked task with the paths it checked.

#### Scenario Outline: a ticked task `<task>` whose paths are `<state>` makes the change `<verdict>`

- **GIVEN** a built change whose plan has the ticked task `<task>` <!-- tickedTask -->
- **AND** on the branch, the paths it names are `<state>` <!-- namedPathsState -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | task                                                                         | state                              | verdict      |
  | ---------------------------------------------------------------------------- | ---------------------------------- | ------------ |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`               | changed                            | verified     |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`               | unchanged                          | not verified |
  | write `MoneyValueObject` in `src/orders/money.value-object.ts`               | absent                             | not verified |
  | write `src/mcp/router.ts` following `src/api/router.ts`                      | the first changed, the second not  | verified     |
  | write `src/mcp/router.ts` following `src/api/router.ts`                      | both unchanged                     | not verified |
  | delete `src/desk/system-map.stub.ts`, which nothing reads                    | gone, never in the base            | verified     |
  | delete `src/desk/system-map.stub.ts`, which nothing reads                    | still present                      | not verified |
  | confirm `.vercel/output/config.json` holds the redirect                      | ignored by git                     | verified     |
  | add the plugin to `~/.claude/settings.json`                                  | outside the repository             | verified     |
  | check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged | unchanged                          | verified     |
  | follow `S29/spelled-names`                                                   | absent                             | verified     |
  | write the page under `spikes/`                                               | absent                             | verified     |

### Requirement: A change of several products is verified by each product and by its crossing

`@by:person` [`@origin:2026-12-25-crossings-of-any-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/427)

Verify SHALL run, for every product a change names, the checks, the tests, the whole-product checks and the end-to-end tests of that product with its own schema, and SHALL raise what fails on the product and the workstream it belongs to, also when two products have files, modules and use cases of the same name. The walks of the crossing SHALL be required besides them: while one of them was not carried out, or when it failed, the change SHALL NOT be verified, whatever the others did.

#### Scenario Outline: in a change of `<products>` where `<failure>` fails, the change is `<verdict>`, feedback on `<raisedOn>`

- **GIVEN** a built change of the products `<products>` <!-- builtChangeOfProducts -->
- **AND** the walk of its crossing `<walk>` <!-- crossingWalk -->
- **AND** `<failure>` fails <!-- productPartFails -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** feedback is raised on `<raisedOn>` <!-- feedbackRaisedOn -->

##### Examples:

  | products                  | walk                | failure                                  | verdict      | raisedOn         |
  | ------------------------- | ------------------- | ---------------------------------------- | ------------ | ---------------- |
  | api, web                  | passed              | nothing                                  | verified     | nothing          |
  | api, web                  | was not carried out | nothing                                  | not verified | local-walk       |
  | api, web                  | failed              | nothing                                  | not verified | local-walk       |
  | api, web                  | passed              | the check of api/app-domain              | not verified | api/app-domain   |
  | api, web                  | passed              | the check of web/app-domain              | not verified | web/app-domain   |
  | api, web                  | passed              | a scenario of web                        | not verified | web/app-domain   |
  | web, admin                | passed              | a scenario of admin                      | not verified | admin/app-domain |
  | web, admin                | passed              | the whole check of web, on a file both have | not verified | web/app-domain |
  | web, admin                | passed              | the whole check of admin, on a file both have | not verified | admin/app-domain |
  | web, admin                | passed              | the generated tests of admin             | not verified | admin/app-domain |
  | api, web, admin, notifier | passed              | nothing                                  | verified     | nothing          |
  | api, web, admin, notifier | passed              | the check of notifier/app-domain         | not verified | notifier/app-domain |

#### Scenario Outline: a change whose walks are `<walks>` is `<verdict>`, feedback on `<raisedOn>`

- **GIVEN** a built change of the products `<products>` <!-- builtChangeOfProducts -->
- **AND** its walks ended `<walks>` <!-- crossingWalks -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** feedback is raised on `<raisedOn>` <!-- feedbackRaisedOn -->

##### Examples:

  | products        | walks                                    | verdict      | raisedOn   |
  | --------------- | ---------------------------------------- | ------------ | ---------- |
  | api, web, admin | walk-web passed, walk-admin passed       | verified     | nothing    |
  | api, web, admin | walk-web passed, walk-admin not executed | not verified | walk-admin |
  | api, web, admin | walk-web failed, walk-admin passed       | not verified | walk-web   |

### Requirement: Verify runs nothing a commit that still holds covers

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

Verify SHALL certify the change: every phase with no pending task, and the zones of each product the change builds that no phase of it builds. It SHALL run nothing that a commit attests as current, SHALL run what none does and attest it in a commit when it passes, and SHALL start no rule and no test in any other way, except the suites a repository keeps for the specs that have no generated test. A zone that fails SHALL make the change not verified and SHALL be raised as feedback on its workstream.

#### Scenario Outline: verifying a built change whose zones are `<attested>` runs `<runs>` and reports it `<verdict>`, feedback on `<raisedOn>`

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** its zones are `<attested>` <!-- changeZonesAre -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** verify runs `<runs>` <!-- verifyRuns -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** feedback is raised on `<raisedOn>` <!-- feedbackRaisedOn -->

##### Examples:

  | attested                                                             | runs                                                             | verdict      | raisedOn       |
  | -------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------ | -------------- |
  | all current                                                          | nothing                                                          | verified     | nothing        |
  | stale for infrastructure of billing, whose tests pass                | the rules of infrastructure and the integration tests of billing | verified     | nothing        |
  | stale for infrastructure of billing, where an integration test fails | the rules of infrastructure and the integration tests of billing | not verified | infrastructure |
  | attested by no commit for the whole-product checks, which pass       | the whole-product checks                                         | verified     | nothing        |

### Requirement: A scenario is proved by the commit that ran its test

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

Verify SHALL match each scenario of the change to the acceptance test that the commit attesting its zone lists as passed, and SHALL NOT run the acceptance tests of the change apart. A scenario whose test no such commit lists SHALL be missing.

#### Scenario Outline: a scenario whose test is `<listed>` by a commit whose zone is `<state>` is `<proof>`, and its acceptance test runs `<times>` time(s)

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** the test of one of its scenarios is `<listed>` by a commit whose zone is `<state>` <!-- scenarioTestListed -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** that scenario is `<proof>` <!-- scenarioProofIs -->
- **AND** its acceptance test runs `<times>` time(s) <!-- acceptanceTestRuns -->

##### Examples:

  | listed           | state   | proof   | times |
  | ---------------- | ------- | ------- | ----- |
  | listed as passed | current | passed  | 0     |
  | not listed       | current | missing | 0     |
  | listed as passed | stale   | passed  | 1     |
