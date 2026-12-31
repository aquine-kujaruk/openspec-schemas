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

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Verify SHALL certify the change through its checkpoint `certificates`: every phase with no pending task, and the zones of each product the change builds that no phase of it builds. It SHALL run nothing that a commit attests as current, SHALL run what none does and attest it in a commit when it passes, and SHALL start no rule and no test in any other way, except the suites a repository keeps for the specs that have no generated test and the command of a checkpoint the project declares. A zone that fails SHALL make the change not verified and SHALL be raised as feedback on its workstream.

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

### Requirement: A change is verified only when every checkpoint is attested and still holds

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Verify SHALL judge a change by its checkpoints: the ones the package ships and the ones the project declares. A checkpoint SHALL hold while a commit in the history of the checkout attests that it passed and what the checkpoint reads is the same as when that commit was written. The change SHALL be reported `verified` only when every checkpoint holds, and `not verified` otherwise, with one line per checkpoint that says its state.

#### Scenario Outline: a built change whose checkpoints are `<checkpoints>` is reported `<verdict>`

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** its checkpoints are `<checkpoints>` <!-- checkpointsAre -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | checkpoints                                                      | verdict      |
  | ---------------------------------------------------------------- | ------------ |
  | all passed on the files as they are                              | verified     |
  | all passed, and a source file of billing changed since           | not verified |
  | all passed but tests-prove-plan, which no commit attests         | not verified |
  | all passed but code-follows-plan, which holds a standing finding | not verified |
  | all passed but a checkpoint of the project, whose command fails  | not verified |
  | all passed but audit, which holds a warning that stands          | not verified |

### Requirement: A checkpoint runs once what it waits for holds, and only when what it reads moved

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

A checkpoint SHALL run only once every checkpoint it waits for holds, and checkpoints that wait for nothing they lack MAY run at once. Verify SHALL run again only a checkpoint with a reading that moved since the commit that attests it, and SHALL leave the others as they are. Only what a checkpoint declares it reads SHALL move it. A reading that is files of the history SHALL be asked of git over its paths, and a reading no commit holds, such as the plan of a change kept in GitHub, SHALL be compared by the id git gives its text, which the commit names.

#### Scenario Outline: verifying after `<edit>` runs `<runs>` and leaves `<kept>` as kept

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** every checkpoint of the package passed on the files as they were <!-- everyCheckpointPassed -->
- **AND** `<edit>` since then <!-- editSince -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the command runs `<runs>` <!-- commandRuns -->
- **AND** it leaves `<kept>` as kept <!-- checkpointsKept -->

##### Examples:

  | edit                                         | runs                             | kept                                                       |
  | -------------------------------------------- | -------------------------------- | ---------------------------------------------------------- |
  | nothing changed                              | nothing                          | every checkpoint                                           |
  | a task of the plan was ticked                | nothing                          | every checkpoint                                           |
  | a test file of billing changed and certified | certificates, scenarios          | tasks                                                      |
  | a source file of billing changed, and its tests fail now | certificates         | tasks                                                      |
  | a step of the walk in the plan changed       | tasks                            | certificates, scenarios, tests-prove-plan                  |
  | a step of the walk changed in a plan git ignores | tasks                        | certificates, scenarios, tests-prove-plan                  |
  | a commit that changes a document outside a product was added | nothing          | every checkpoint                                           |

#### Scenario Outline: with `<held>` holding, the checkpoints that may run now are `<mayRun>`

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** the checkpoints that hold are `<held>` <!-- checkpointsHeld -->
- **WHEN** the change is verified only to check <!-- verifyOnlyToCheck -->
- **THEN** the checkpoints that may run now are `<mayRun>` <!-- checkpointsMayRun -->

##### Examples:

  | held                                 | mayRun                                              |
  | ------------------------------------ | --------------------------------------------------- |
  | none                                 | certificates, tasks                                 |
  | certificates, tasks                  | scenarios, code-follows-plan, walk, audit           |
  | certificates, tasks, scenarios       | tests-prove-plan, code-follows-plan, walk, audit    |
  | every one but walk                   | walk                                                |

### Requirement: The command runs what a command can run and leaves an inspection to its inspectors

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:agent -->

`factory work-order inspect <change> [--check] [--json] [--proved <spec>]` SHALL run the checkpoints a command runs, and SHALL never run an inspection or a walk: it SHALL report one that no commit attests as holding, and that has no answer yet, as `pending`, and SHALL close one whose cells are all answered and whose findings are all judged. It SHALL attest each checkpoint that passes in a commit that holds no file. With `--check` it SHALL run nothing and write nothing.

#### Scenario Outline: a checkpoint of kind `<kind>` whose record is `<record>` is reported `<state>` when verified `<how>`

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** a checkpoint of kind `<kind>` whose record is `<record>` <!-- checkpointOfKindWithRecord -->
- **WHEN** the change is verified `<how>` <!-- changeVerifiedHow -->
- **THEN** that checkpoint is reported `<state>` <!-- checkpointReportedAs -->

##### Examples:

  | kind       | record                                           | how           | state    |
  | ---------- | ------------------------------------------------ | ------------- | -------- |
  | command    | missing, and its command passes                  | to verify     | passed   |
  | command    | missing, and its command fails                   | to verify     | failed   |
  | command    | missing                                          | only to check | pending  |
  | inspection | missing                                          | to verify     | pending  |
  | inspection | answered in every cell, no finding               | to verify     | passed   |
  | inspection | answered in every cell, one finding that stands  | to verify     | failed   |
  | inspection | answered in every cell, one finding not judged   | to verify     | inspecting |
  | inspection | answered in all cells but one                    | to verify     | inspecting |
  | walk       | missing                                          | to verify     | pending  |

### Requirement: The exit status of the command is its verdict

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

`factory work-order inspect` SHALL exit with status 0 only when it reports the change `verified`, with status 1 when it reports it `not verified`, and with status 2 when it could not judge it: the change is missing, or a checkpoint is badly declared. With `--json` it SHALL print the verdict, each checkpoint and each finding as data, and the same status.

#### Scenario Outline: verifying `<situation>` prints `<verdict>` and exits with status `<status>`

- **GIVEN** a project where `<situation>` <!-- projectWhere -->
- **WHEN** the change add-orders is verified <!-- verifyAddOrders -->
- **THEN** the command prints `<verdict>` <!-- commandPrints -->
- **AND** it exits with status `<status>` <!-- commandExitStatus -->

##### Examples:

  | situation                                                  | verdict                    | status |
  | ---------------------------------------------------------- | -------------------------- | ------ |
  | every checkpoint of add-orders holds                       | verified: add-orders       | 0      |
  | one checkpoint of add-orders failed                        | not verified: add-orders   | 1      |
  | one checkpoint of add-orders is pending                    | not verified: add-orders   | 1      |
  | there is no change add-orders                              | no verdict                 | 2      |
  | the project declares a checkpoint that waits for an unknown one | no verdict            | 2      |

### Requirement: A project declares checkpoints of its own

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

A project MAY declare, under `verification.checkpoints` of its configuration, checkpoints that a command of its own runs: each with a name, the command, what it reads, what it waits for, the variables of the environment it needs and the minutes it may take. A checkpoint so declared SHALL pass when its command exits with status 0, SHALL fail with the end of its output otherwise, and SHALL count for the verdict like any other. One whose variable is missing SHALL fail naming the variable, and SHALL NOT run.

#### Scenario Outline: a project checkpoint `<declared>` whose command `<outcome>` is reported `<state>` and the change `<verdict>`

- **GIVEN** a built change whose checkpoints of the package all hold <!-- packageCheckpointsHold -->
- **AND** the project declares the checkpoint `<declared>` <!-- projectDeclaresCheckpoint -->
- **AND** its command `<outcome>` <!-- projectCommandOutcome -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** that checkpoint is reported `<state>` <!-- checkpointReportedAs -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->

##### Examples:

  | declared                                             | outcome                          | state  | verdict      |
  | ---------------------------------------------------- | -------------------------------- | ------ | ------------ |
  | scan, reading the code, waiting for certificates     | exits with status 0              | passed | verified     |
  | scan, reading the code, waiting for certificates     | exits with status 1              | failed | not verified |
  | scan, needing the variable SCAN_TOKEN, which is unset | is not started                  | failed | not verified |
  | scan, with one minute to run                         | is still running after a minute  | failed | not verified |

#### Scenario Outline: a declaration with `<fault>` is refused naming `<named>`

- **GIVEN** a project that declares a checkpoint with `<fault>` <!-- projectDeclaresFaulty -->
- **WHEN** the change add-orders is verified <!-- verifyAddOrders -->
- **THEN** the command refuses it naming `<named>` <!-- commandRefusesNaming -->
- **AND** it exits with status `2` <!-- faultyDeclarationExitStatus -->

##### Examples:

  | fault                                        | named                          |
  | -------------------------------------------- | ------------------------------ |
  | the name certificates, which the package has | the name taken                 |
  | a wait for a checkpoint nobody declares      | the wait unknown               |
  | two checkpoints that wait for each other     | the circle                     |
  | a reading the package does not know          | the reading and the ones known |
  | no command                                   | the command missing            |
  | a name with a space                          | the form of a name             |

### Requirement: A finding of verification is raised on the phase that owns its file

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Verify SHALL raise each finding that stands, and each failure of a checkpoint a command runs, as feedback on the phase of the change whose workstream owns the file it names, one piece of feedback per phase with every finding of that phase. What names no file of a phase SHALL be raised on the change. Verify SHALL change no file of the product.

#### Scenario Outline: a finding that names `<file>` is raised on `<raisedOn>`

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** the checkpoint code-follows-plan holds a standing finding that names `<file>` <!-- standingFindingNames -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** feedback is raised on `<raisedOn>` <!-- feedbackRaisedOn -->

##### Examples:

  | file                                                         | raisedOn           |
  | ------------------------------------------------------------ | ------------------ |
  | src/billing/application/use-cases/pay-invoice.use-case.ts    | app-domain         |
  | src/billing/infrastructure/adapters/ledger.adapter.ts        | adapters           |
  | src/billing/framework/handlers/billing.routes.ts             | backend-framework  |
  | a step of the walk and no file                               | the change         |

### Requirement: Verify keeps its verdict in commits, and its work in the checkout

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Verify SHALL attest each checkpoint that passes in a commit that holds no file, written only by the command, whose trailers name the change, the checkpoint and what it read, and SHALL read the verdict from those commits in any checkout whose history holds them. It SHALL keep the answers and the findings of a checkpoint that has not passed in the factory state of the checkout, outside the repository, so another checkout reports that checkpoint as not attested. It SHALL write the readable evidence to a file under the system's temporary folder, printing its path, SHALL write no file into the project, and SHALL record nothing in the metadata of the change.

#### Scenario Outline: a change whose checkpoints `<where>` is reported `<verdict>` in another checkout of the same commit, and its metadata records `<metadata>`

- **GIVEN** a built change whose checkpoints `<where>` <!-- checkpointsWhere -->
- **WHEN** the change is verified only to check in another checkout of the same commit <!-- verifyInAnotherCheckout -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** its metadata records `<metadata>` <!-- metadataRecords -->

##### Examples:

  | where                                                       | verdict      | metadata |
  | ----------------------------------------------------------- | ------------ | -------- |
  | all passed, each attested by its commit                     | verified     | nothing  |
  | all passed, and the branch was squashed since               | not verified | nothing  |
  | passed but one inspection, answered in half its cells       | not verified | nothing  |

### Requirement: The decision model reviews the rubric at a checkpoint of its own

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Verify SHALL review the rubric with the decision model at the checkpoint `audit`, which the command runs once `certificates` holds, over the files the change changed in each product whose schema has a rubric. Each warning of the review SHALL be kept as a finding that another agent judges, and SHALL stand unless it is refuted. The checkpoint SHALL pass when the review is complete and no warning stands. When the decision model cannot be reached, the checkpoint SHALL fail naming the cause, and the change SHALL be reported `not verified`.

#### Scenario Outline: a review that `<review>` leaves the checkpoint audit `<state>` and the change `<verdict>`, feedback on `<raisedOn>`

- **GIVEN** a built change of a `clean-backend` product with the modules billing and orders, one phase per workstream <!-- builtChangeOfTwoModules -->
- **AND** every other checkpoint of the package holds <!-- otherCheckpointsHold -->
- **AND** the review of the rubric `<review>` <!-- reviewOfRubric -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the checkpoint audit is reported `<state>` <!-- auditReportedAs -->
- **AND** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** feedback is raised on `<raisedOn>` <!-- feedbackRaisedOn -->

##### Examples:

  | review                                                              | state      | verdict      | raisedOn   |
  | ------------------------------------------------------------------- | ---------- | ------------ | ---------- |
  | is complete and raises no warning                                   | passed     | verified     | nothing    |
  | raises a warning on a use case of billing that nobody judged yet    | inspecting | not verified | nothing    |
  | raised a warning on a use case of billing that was refuted          | passed     | verified     | nothing    |
  | raised a warning on a use case of billing that stands               | failed     | not verified | app-domain |
  | could not run because OPEN_CODE_API_KEY is not set                  | failed     | not verified | the change |
  | could not run because the decision model refused the key            | failed     | not verified | the change |
  | has nothing to read because the schema of the product has no rubric | passed     | verified     | nothing    |
