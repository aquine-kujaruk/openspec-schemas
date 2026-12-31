# flow/implement Specification

## Purpose

Implementing a change: every pending phase of a ready change is built in one run, in order, each one's seams first and then the schema's workstreams, and whatever the plan does not settle goes back as feedback instead of being decided while building.

## Requirements

### Requirement: Only a ready change is implemented

The implement phase SHALL start only a change that validation reports as ready. For any other it SHALL build nothing and SHALL say what validation found.

#### Scenario Outline: starting a `<readiness>` change builds `<phasesBuilt>` phase(s)

- **GIVEN** a change that validation reports `<readiness>` <!-- changeValidationReports -->
- **AND** `<pending>` phase(s) of its plan have unchecked tasks <!-- phasesWithUncheckedTasks -->
- **WHEN** the implementation of the change is started <!-- startImplementation -->
- **THEN** `<phasesBuilt>` phase(s) are built <!-- phasesBuilt -->
- **AND** `<pendingAfter>` phase(s) have unchecked tasks afterwards <!-- phasesPendingAfter -->

##### Examples:

  | readiness | pending | phasesBuilt | pendingAfter |
  | --------- | ------- | ----------- | ------------ |
  | not ready | 2       | 0           | 2            |

### Requirement: Every pending phase is built in one run, in order

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

Once the person has started the implementation of a ready change, a run of the implement phase SHALL build every phase of the plan that has unchecked tasks, in the plan's order, without asking the person between phases. Phases of different workstreams that share only signatures already written MAY be built at the same time, each by a helper. It SHALL check off each task as it is done, SHALL close each phase with its verification task before it starts the next one in the plan's order, and SHALL then start that one itself. The last phase, which joins the others, SHALL start only once every other is closed. It SHALL stop before the last phase only when feedback is raised, when a check keeps failing and the agent cannot fix it, or when something only the person can give is missing. Once no task is left, the run SHALL go on to verify the change.

#### Scenario Outline: a run on a change with `<pending>` pending phase(s) leaves `<pendingAfter>`

- **GIVEN** a change that validation reports `<readiness>` <!-- changeValidationReports -->
- **AND** `<pending>` phase(s) of its plan have unchecked tasks <!-- phasesWithUncheckedTasks -->
- **WHEN** the implementation of the change is started <!-- startImplementation -->
- **THEN** `<phasesBuilt>` phase(s) are built <!-- phasesBuilt -->
- **AND** `<pendingAfter>` phase(s) have unchecked tasks afterwards <!-- phasesPendingAfter -->

##### Examples:

  | readiness | pending | phasesBuilt | pendingAfter |
  | --------- | ------- | ----------- | ------------ |
  | ready     | 3       | 3           | 0            |
  | ready     | 2       | 2           | 0            |
  | ready     | 1       | 1           | 0            |
  | ready     | 0       | 0           | 0            |

#### Scenario Outline: a run whose phase `<stoppedAt>` of `<pending>` meets `<obstacle>` builds `<phasesBuilt>` phase(s)

- **GIVEN** a change that validation reports `<readiness>` <!-- changeValidationReports -->
- **AND** `<pending>` phase(s) of its plan have unchecked tasks <!-- phasesWithUncheckedTasks -->
- **AND** its phase `<stoppedAt>` meets `<obstacle>` <!-- phaseMeets -->
- **WHEN** the implementation of the change is started <!-- startImplementation -->
- **THEN** `<phasesBuilt>` phase(s) are built <!-- phasesBuilt -->
- **AND** the person was asked `<asked>` time(s) <!-- personAskedTimes -->

##### Examples:

  | readiness | pending | stoppedAt | obstacle                                  | phasesBuilt | asked |
  | --------- | ------- | --------- | ----------------------------------------- | ----------- | ----- |
  | ready     | 3       | none      | nothing                                   | 3           | 0     |
  | ready     | 3       | 2         | a decision the plan does not settle       | 1           | 1     |
  | ready     | 3       | 3         | a key only the person can add             | 2           | 1     |
  | ready     | 2       | 1         | a check the agent cannot make pass        | 0           | 1     |

#### Scenario Outline: once `<pendingAfter>` phase(s) are left, the run `<verifies>`

- **GIVEN** a change that validation reports `<readiness>` <!-- changeValidationReports -->
- **AND** `<pending>` phase(s) of its plan have unchecked tasks <!-- phasesWithUncheckedTasks -->
- **WHEN** the implementation of the change is started <!-- startImplementation -->
- **THEN** `<pendingAfter>` phase(s) have unchecked tasks afterwards <!-- phasesPendingAfter -->
- **AND** the run `<verifies>` <!-- runVerifies -->

##### Examples:

  | readiness | pending | pendingAfter | verifies                    |
  | --------- | ------- | ------------ | --------------------------- |
  | ready     | 2       | 0            | verifies the change         |

### Requirement: The seams of a phase exist before any workstream starts

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

The implement phase SHALL write every seam the phases of the plan declare before the first workstream starts, so that each workstream builds against signatures that are already fixed.

#### Scenario Outline: a phase declaring `<seams>` seam(s) has them when its first workstream starts

- **GIVEN** a change that validation reports `<readiness>` <!-- changeValidationReports -->
- **AND** the phases of its plan declare `<seams>` seam(s) <!-- phasesDeclareSeams -->
- **WHEN** the implementation of the change is started <!-- startImplementation -->
- **THEN** `<seams>` seam(s) exist in the product when the first workstream starts <!-- seamsExistAtFirstWorkstream -->

##### Examples:

  | readiness | seams |
  | --------- | ----- |
  | ready     | 3     |
  | ready     | 0     |

### Requirement: What the plan does not settle goes back as feedback

When a workstream cannot go on without a decision the plan does not settle and the agent cannot take, the implement phase SHALL stop that phase, SHALL raise feedback naming the change, the workstream and the task, and SHALL leave the change's plan and delta specs as they were. Workstreams already finished SHALL stay as they are.

#### Scenario Outline: `<workstream>` blocked on `<unsettled>` unsettled decision(s) raises feedback

- **GIVEN** a change that validation reports `<readiness>` <!-- changeValidationReports -->
- **AND** the next phase leaves `<unsettled>` decision(s) unsettled for the workstream `<workstream>` <!-- phaseLeavesUnsettledFor -->
- **WHEN** the implementation of the change is started <!-- startImplementation -->
- **THEN** feedback is raised naming the workstream `<workstream>` <!-- feedbackNamesWorkstream -->
- **AND** `<artifactsChanged>` artifact(s) of the change were changed by the implement phase <!-- artifactsChangedByImplement -->

##### Examples:

  | readiness | unsettled | workstream     | artifactsChanged |
  | --------- | --------- | -------------- | ---------------- |
  | ready     | 1         | infrastructure | 0                |
  | ready     | 2         | app-domain     | 0                |

### Requirement: The spike workstream builds the approved screens and writes their end-to-end tests

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

In a change whose schema declares a spike workstream, the phase of that workstream SHALL wait for the phases of the core of its product and SHALL start, once they are closed, with the screens that phase holds, or with those under `## Screens` in a plan written before phases held their blocks: it SHALL build each one from its approved spike, against stub controllers that return the spike's literal data, and SHALL write the end-to-end test of every journey the screen lists, under the end-to-end root of the screen's module, `src/<module>/test/e2e/` at the defaults, with the actions in natural language and deterministic checks on what the screen shows, passing against the stubs. When a journey writes, the stub controller behind its screen SHALL keep that literal data in its own local state and apply the write to it, with no store and no query cache, so that the screen shows the result. Then, in that same phase and without a wait between, over the use cases and adapters the real controllers compose, it SHALL replace the body of each stub controller with the real one, keeping its shape, and the same tests SHALL keep passing with the real controllers, use cases and in-memory adapters behind the screens. There it SHALL also write, for every page the change adds or changes, one end-to-end test per operation the page calls, at `src/<module>/test/e2e/<page>.failures.e2e.ts`, that switches that operation to fail before the page loads and checks the failure state the screen lists. Each module SHALL be one family of views over the same data, and the shell, the router and the notices SHALL live in `shared`. A helper the journeys of several modules share SHALL be a fixture in the end-to-end root of `shared`, `src/shared/test/e2e/<name>.fixture.ts`. The first web change of a product SHALL write the end-to-end configuration from the product's local-run procedure.

#### Scenario Outline: the journey `<journey>` is `<state>` once `<workstream>` is built

- **GIVEN** a web change whose screen lists the journey `<journey>` <!-- screenListsJourney -->
- **WHEN** the implementation has built `<workstream>` <!-- implementationBuilt -->
- **THEN** the end-to-end test of `<journey>` is `<state>` <!-- e2eTestState -->

##### Examples:

  | journey                | workstream                                            | state                                   |
  | ---------------------- | ----------------------------------------------------- | --------------------------------------- |
  | cancel a pending order | react-framework, its screens against stubs            | passing against the stub controllers    |
  | cancel a pending order | react-framework, its real controllers after the core  | passing against the in-memory adapters  |

#### Scenario Outline: the stub behind `<action>` paints `<after>` once the action is done

- **GIVEN** a screen built from its spike that paints `<before>` and offers `<action>` <!-- builtScreenOffersAction -->
- **WHEN** the end-to-end test performs `<action>` against the stub controllers <!-- e2eTestPerformsAction -->
- **THEN** the screen paints `<after>` <!-- screenPaints -->
- **AND** the stub controller keeps the written value in its own local state, with no store and no query cache <!-- stubKeepsWriteLocally -->

##### Examples:

  | before  | action           | after     |
  | ------- | ---------------- | --------- |
  | Pending | pay invoice 2    | Paid      |
  | Pending | cancel order O-1 | Cancelled |

#### Scenario Outline: the page `<page>` failing on `<operation>` shows `<state>`

- **GIVEN** a screen whose page `<page>` lists the failure state `<state>` for `<operation>` <!-- screenListsFailureState -->
- **WHEN** the end-to-end test switches `<operation>` to fail before the page loads <!-- e2eTestSwitchesFailure -->
- **THEN** the page shows `<state>` over the in-memory adapters <!-- pageShowsFailureState -->

##### Examples:

  | page        | operation     | state                                               |
  | ----------- | ------------- | --------------------------------------------------- |
  | orders-list | listOrders    | the orders section says it could not load, with Retry |
  | orders-list | cancelOrder   | the order stays Pending and a notice says why        |

#### Scenario Outline: the react-framework skill places `<file>` at `<place>`

- **GIVEN** the react-framework skill the package installs <!-- reactFrameworkSkill -->
- **WHEN** the agent reads where `<file>` goes <!-- agentReadsPlaceOf -->
- **THEN** it says `<place>` <!-- skillPlaces -->

##### Examples:

  | file                                          | place                                            |
  | --------------------------------------------- | ------------------------------------------------ |
  | the end-to-end test of a journey              | src/<module>/test/e2e/<journey>.e2e.ts           |
  | the failure tests of a page                   | src/<module>/test/e2e/<page>.failures.e2e.ts     |
  | a helper the journeys of several modules share | src/shared/test/e2e/<name>.fixture.ts            |

### Requirement: The implementer declares what a phase waits on before it yields

`@by:agent` [`@origin:2026-12-05-implement-declares-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/318)

The implement skill SHALL tell the agent to run `pnpm exec factory stage wait <change> --on helper` before it ends a turn while a helper builds the phase, and `pnpm exec factory stage wait <change> --on person` before it ends a turn whose next task only the person can take, after asking the person for it. It SHALL say that the gate still reports a failing check during the wait, and that the wait ends when the helper finishes with the checks passing or when the person's task is ticked.

#### Scenario Outline: the implement skill tells the agent to run `<command>` when `<situation>`

- **GIVEN** the implement skill the package installs <!-- implementSkill -->
- **WHEN** the agent is about to end a turn because `<situation>` <!-- agentYieldsBecause -->
- **THEN** the skill tells it to run `<command>` first <!-- skillTellsToRun -->

##### Examples:

  | situation                                  | command                                              |
  | ------------------------------------------ | ---------------------------------------------------- |
  | a helper builds the phase                  | pnpm exec factory stage wait <change> --on helper    |
  | the next task is one only the person takes | pnpm exec factory stage wait <change> --on person    |

### Requirement: The adapters workstream proves each HTTP adapter against the real API

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

In a web change, the adapters workstream SHALL write one contract test for each HTTP adapter the change adds or changes, at `test/integration/<module>/<x>-adapter.test.ts` beside the adapter `<x>.adapter.ts` it proves. The test SHALL run the adapter against the real API, composed in-process when the repository holds it and started locally otherwise. It SHALL seed the API through the API's own routes, parse the records of every operation the adapter offers, and expect each failure the adapter translates as its domain exception. The instance module SHALL pick the in-memory adapter of the integration tests only in mode `e2e`, building that set from the switch the end-to-end test sets before the page loads, and SHALL pick the HTTP adapter in every other mode.

#### Scenario Outline: the adapters skill teaches `<topic>`

- **GIVEN** the adapters skill the package installs <!-- adaptersSkill -->
- **WHEN** the agent reads it to build `<topic>` <!-- agentBuilds -->
- **THEN** it says `<teaching>` <!-- skillSays -->

##### Examples:

  | topic                  | teaching                                                                                  |
  | ---------------------- | ----------------------------------------------------------------------------------------- |
  | an HTTP adapter        | one contract test at test/integration/<module>/<x>-adapter.test.ts against the real API     |
  | the instance module    | the in-memory adapter only in mode e2e, the HTTP adapter otherwise                          |

### Requirement: Verify walks every action of a web product in the real local app

`@by:person` [`@origin:2026-12-06-clean-react-pages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/329)

The verify skill SHALL tell the agent to carry out a procedure of topic `local-walk` on the real local app: the product served by its `local-run` procedure in development mode, with its HTTP adapters against the local API and the data that API already holds, never in mode `e2e`. It SHALL perform every action the procedure lists and record the walk as passed only when every action reached the result the procedure names, and as failed otherwise, which makes the change not verified.

#### Scenario Outline: a walk where `<reached>` records `<outcome>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** the agent walks a web change's actions and `<reached>` <!-- agentWalks -->
- **THEN** the skill tells it to record `<outcome>` <!-- skillTellsToRecord -->

##### Examples:

  | reached                                   | outcome                                   |
  | ----------------------------------------- | ----------------------------------------- |
  | every action reached its result           | --procedure local-walk@local=passed       |
  | one action did not reach its result       | --procedure local-walk@local=failed       |

### Requirement: The implementer takes the change from where it lives

`@by:person` [`@origin:2026-12-08-phases-write-to-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/351)

In a project whose artifacts live in GitHub, an implementer whose checkout lacks the change SHALL take it from GitHub, SHALL build it on a branch named after the change in a worktree of its own, and SHALL publish the plan each time a phase closes, so its issue shows what is done.

#### Scenario Outline: an implementer whose checkout `<checkout>`, with artifacts in `<place>`, starts from `<start>`

- **GIVEN** an approved change whose artifacts live in `<place>` <!-- approvedChangeIn -->
- **AND** an implementer whose checkout `<checkout>` <!-- implementerCheckout -->
- **WHEN** the implement phase starts <!-- implementStarts -->
- **THEN** it starts from `<start>` <!-- startsFrom -->

##### Examples:

  | place            | checkout         | start                |
  | ---------------- | ---------------- | -------------------- |
  | GitHub           | lacks the change | the plan's issue     |
  | GitHub           | holds the change | the files it has     |
  | the local folder | holds the change | the files it has     |

### Requirement: The framework workstream of a backend writes the end-to-end tests of its entries

`@by:person` [`@origin:2026-12-24-e2e-proves-the-server`](https://github.com/aquine-kujaruk/openspec-schemas/issues/369)

The skill of `backend-framework` SHALL tell the agent to write the end-to-end tests of each entry under the end-to-end root of the entry's module, `src/<module>/test/e2e/` at the defaults, to import only the test library and fixtures, and to call the product through the fixture of its transport in `src/shared/test/e2e/`, which starts the product once per worker. The implement skill SHALL tell the agent that a phase with an end-to-end task closes with the end-to-end gauge passing, whether or not the plan lists screens. The verify skill SHALL tell the agent that the end-to-end tests are the local proof of a backend's entries, and that a procedure of topic `production-walk` is carried out only after the deploy.

#### Scenario Outline: the `<skill>` skill tells the agent `<what>`

- **GIVEN** the `<skill>` skill the package installs <!-- installedSkill -->
- **WHEN** the agent reads how a backend's entries are proved <!-- agentReadsEntryProof -->
- **THEN** it tells the agent `<what>` <!-- skillTells -->

##### Examples:

  | skill             | what                                                                                  |
  | ----------------- | ------------------------------------------------------------------------------------- |
  | backend-framework | where the end-to-end test of an entry lives                                           |
  | backend-framework | to import only the test library and fixtures                                          |
  | backend-framework | to start the product once per worker from the fixture of its transport                |
  | implement         | to close a phase that has an end-to-end task with the end-to-end gauge, screens or not |
  | verify            | that a production-walk procedure is carried out only after the deploy                 |

### Requirement: The fixture a backend's skill shows stops what it starts

`@by:person` [`@origin:2026-12-24-e2e-outside-duplication`](https://github.com/aquine-kujaruk/openspec-schemas/issues/375)

The fixture of the HTTP transport that the skill of `backend-framework` shows SHALL start the product in a process group of its own and SHALL stop that whole group when the worker ends, so that no process the command started outlives the run. It SHALL give the product only the environment variables its command names, never the worker's whole environment. It SHALL call the product until it answers before it gives the tests the call, and SHALL fail when the product ends first or does not answer in time. It SHALL start the product from the first test that asks for it. The skill SHALL warn that nothing may start at module level, because the test library evaluates a fixture file in the runner as well as in each worker, and that a call which sets the `host` header goes through `node:http`, because Node's `fetch` drops that header.

#### Scenario Outline: the `<skill>` skill shows a fixture that `<does>`

- **GIVEN** the `<skill>` skill the package installs <!-- installedSkill -->
- **WHEN** the agent reads the fixture of the HTTP transport <!-- agentReadsFixture -->
- **THEN** the fixture `<does>` <!-- fixtureDoes -->

##### Examples:

  | skill             | does                                                                      |
  | ----------------- | ------------------------------------------------------------------------- |
  | backend-framework | starts the product in a process group of its own and stops the whole group |
  | backend-framework | gives the product only the variables its command names                    |
  | backend-framework | calls the product until it answers                                        |
  | backend-framework | starts the product from the first test that asks for it                   |

#### Scenario Outline: the `<skill>` skill warns the agent `<warning>`

- **GIVEN** the `<skill>` skill the package installs <!-- installedSkill -->
- **WHEN** the agent reads how the fixture of a transport is written <!-- agentReadsFixtureText -->
- **THEN** it warns the agent `<warning>` <!-- skillWarns -->

##### Examples:

  | skill             | warning                                                              |
  | ----------------- | -------------------------------------------------------------------- |
  | backend-framework | that the test library evaluates a fixture file in the runner too      |
  | backend-framework | that a call which sets the host header goes through node:http         |

### Requirement: The framework skills say what the duplication limit counts among end-to-end files

`@by:person` [`@origin:2026-12-24-e2e-outside-duplication`](https://github.com/aquine-kujaruk/openspec-schemas/issues/375)

The skills of `backend-framework` and `react-framework` SHALL tell the agent that `duplication-below-threshold` leaves every `*.e2e.ts` file out and counts the fixtures, so that an end-to-end test is written whole in its own file, one test per call or per journey, and what several tests share is a fixture.

#### Scenario Outline: the `<skill>` skill says the duplication limit `<counts>`

- **GIVEN** the `<skill>` skill the package installs <!-- installedSkill -->
- **WHEN** the agent reads how an end-to-end test is written <!-- agentReadsEndToEndTest -->
- **THEN** it says the duplication limit `<counts>` <!-- skillSaysLimitCounts -->

##### Examples:

  | skill             | counts                                        |
  | ----------------- | --------------------------------------------- |
  | backend-framework | leaves end-to-end tests out and counts fixtures |
  | react-framework   | leaves end-to-end tests out and counts fixtures |

### Requirement: The infrastructure workstream writes the in-memory adapters with the integration tests

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

The infrastructure workstream SHALL write each in-memory adapter once, at `test/integration/<module>/adapters/in-memory-<x>.adapter.ts`, in the integration tests of its module, and SHALL exercise the repository implementations over it. In a web product it SHALL take the set of its operations that fail and SHALL throw the module's domain exception from each listed operation.

#### Scenario Outline: the infrastructure skill teaches `<topic>`

- **GIVEN** the infrastructure skill the package installs <!-- infrastructureSkill -->
- **WHEN** the agent reads it to build `<topic>` <!-- agentBuilds -->
- **THEN** it says `<teaching>` <!-- skillSays -->

##### Examples:

  | topic                          | teaching                                                                       |
  | ------------------------------ | ------------------------------------------------------------------------------ |
  | an in-memory adapter           | one file at test/integration/<module>/adapters/in-memory-<x>.adapter.ts        |
  | an operation that fails        | it takes the operations that fail and throws its domain exception from each one |

### Requirement: A phase that waits for the person leaves its question in the issue

`@by:person` [`@origin:2026-12-25-plans-tell-the-change`](https://github.com/aquine-kujaruk/openspec-schemas/issues/395)

When the implementation meets something only the person can give, the implement skill SHALL tell the agent to write the question in the text of the phase that needs it, with what to do, where, and a link to what has to be looked at, and to publish the change, so that the person can answer from any device and another session can resume from the issue. Only that phase SHALL wait: the agent SHALL go on with the phases that do not depend on it, and SHALL end the session, never keep a machine on, when none is left. An answer SHALL count only when it comes from the person.

#### Scenario Outline: the implement skill says `<teaching>` about `<moment>`

- **GIVEN** the implement skill the package installs <!-- implementSkill -->
- **WHEN** the agent reads it about `<moment>` <!-- agentReadsAbout -->
- **THEN** it says `<teaching>` <!-- skillSays -->

##### Examples:

  | moment                         | teaching                                                                     |
  | ------------------------------ | ---------------------------------------------------------------------------- |
  | what to do with the question   | write it in the phase that needs it, with what to do and where, and publish  |
  | the other phases               | go on with every phase that does not depend on the answer                    |
  | nothing left to build          | end the session instead of keeping the machine on                            |
  | an answer written in the issue | it counts only when the person wrote it                                      |

### Requirement: What shows up while building is judged by the approved scenarios

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

The implement and feedback skills SHALL ask one question of everything that shows up once the plan is approved: does it serve an approved scenario? What does SHALL become a task or a step of the same change, with no new change and no new approval. What does not SHALL be a new intention, recorded outside the change where the project keeps its intentions, and the work in progress SHALL NOT wait for it. An approved scenario that turns out false or impossible SHALL go back to the person, because it alters what they approved.

#### Scenario Outline: `<found>` is treated as `<treatment>`

- **GIVEN** the implement and feedback skills the package installs <!-- buildingSkills -->
- **WHEN** `<found>` shows up while the change is built <!-- showsUp -->
- **THEN** they tell the agent to treat it as `<treatment>` <!-- skillsTreat -->

##### Examples:

  | found                                      | treatment                                                          |
  | ------------------------------------------ | ------------------------------------------------------------------ |
  | work an approved scenario needs            | a task or a step of this change, with no new approval              |
  | work no approved scenario needs            | a new intention, recorded outside this change, that nothing waits for |
  | an approved scenario false or impossible   | a question for the person                                          |

### Requirement: Verify proves the crossing of several products on the real local ones

`@by:person` [`@origin:2026-12-25-crossings-of-any-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/427)

In a change of several products, the verify skill SHALL tell the agent to serve together the products each walk names in `@product`, each one with its `local-run` procedure in development mode, joined by what really joins them and none replaced by a double, and to carry out every walk of the change. For an effect that does not come at once, it SHALL tell the agent to wait for it where the walk says it is seen. It SHALL record a walk as passed only when it reached every product it names and every scenario that crosses left its result in the last one, and as failed otherwise, which makes the change not verified. The checks and tests of each product alone SHALL NOT stand for it.

#### Scenario Outline: a crossing where `<reached>` records `<outcome>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** the agent walks the crossing and `<reached>` <!-- agentWalksCrossing -->
- **THEN** the skill tells it to record `<outcome>` <!-- skillTellsToRecord -->

##### Examples:

  | reached                                       | outcome                             |
  | --------------------------------------------- | ----------------------------------- |
  | every scenario reached its end                | --procedure <slug>@local=passed     |
  | one scenario stopped, or met a double         | --procedure <slug>@local=failed     |
  | an effect did not come in the time it gives   | --procedure <slug>@local=failed     |
  | a product it names was never reached          | --procedure <slug>@local=failed     |
