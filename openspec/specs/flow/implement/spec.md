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

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

Once the person has started the implementation of a ready change, a run of the implement phase SHALL build every phase of the plan that has unchecked tasks, without asking the person between phases. The implement skill SHALL start the saved workflow `factory-implement` with the name of the change, and SHALL build nothing itself. Each phase SHALL be built by one builder in a checkout of its own, the phases that wait for nothing at the same time, and a phase that waits only once every phase it waits for is merged and certified. The run SHALL stop before the last phase only when feedback is raised, when a phase cannot be closed, or when something only the person can give is missing. Once no task is left, the run SHALL go on to verify the change. In a session with no workflow tool, the skill SHALL tell the agent to run the same round by hand: `factory stage open`, one helper of the agent type each checkout names, and `factory stage merge`.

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

#### Scenario Outline: the implement skill the package installs tells the agent, when `<situation>`, to `<action>`

- **GIVEN** the implement skill the package installs <!-- implementSkill -->
- **WHEN** the agent reads what to do when `<situation>` <!-- agentReadsWhatToDoWhen -->
- **THEN** the skill tells it to `<action>` <!-- skillTellsTo -->

##### Examples:

  | situation                                   | action                                                             |
  | ------------------------------------------- | ------------------------------------------------------------------ |
  | a ready change is to be built               | start the workflow factory-implement with the change               |
  | the workflow answers built                  | follow the verify skill                                            |
  | the order that started the build names models | pass them to the workflow as models, unchanged                   |
  | the workflow answers stopped                | follow the feedback skill with what it raised                      |
  | the session has no workflow tool            | run stage open, one helper per checkout and stage merge, by round  |

### Requirement: The seams of a phase exist before any workstream starts

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

Every seam the phases of the plan declare SHALL be written before the first workstream starts, so that each workstream builds against signatures that are already fixed. The builder of phase 0 SHALL write them, exactly as its brief signs them, and its work SHALL be merged before any phase is opened.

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

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

The implement skill SHALL tell the agent to run `pnpm exec factory stage wait <change> --on person` before it ends a turn whose next task only the person can take, after asking the person for it. It SHALL say that the wait ends when the person's task is ticked. It SHALL NOT tell the agent to wait on a helper: the workflow answers only once its builders have finished.

#### Scenario Outline: the implement skill tells the agent to run `<command>` when `<situation>`

- **GIVEN** the implement skill the package installs <!-- implementSkill -->
- **WHEN** the agent is about to end a turn because `<situation>` <!-- agentYieldsBecause -->
- **THEN** the skill tells it to run `<command>` first <!-- skillTellsToRun -->

##### Examples:

  | situation                                  | command                                              |
  | ------------------------------------------ | ---------------------------------------------------- |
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

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

The verify skill SHALL tell the agent that a procedure of topic `local-walk` is carried out on the real local app: the product served by its `local-run` procedure in development mode, with its HTTP adapters against the local API and the data that API already holds, never in mode `e2e`. Every action the procedure lists SHALL be performed, and each one SHALL be answered as a cell of the checkpoint `walk`: clear only when it reached the result the procedure names, and a finding otherwise, which makes the change not verified.

#### Scenario Outline: a walk where `<reached>` records `<outcome>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** the agent walks a web change's actions and `<reached>` <!-- agentWalks -->
- **THEN** the skill tells it to record `<outcome>` <!-- skillTellsToRecord -->

##### Examples:

  | reached                                   | outcome                                        |
  | ----------------------------------------- | ---------------------------------------------- |
  | every action reached its result           | every cell of the walk answered clear          |
  | one action did not reach its result       | a finding in the cell of that action           |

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

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

The skill of `backend-framework` SHALL tell the agent to write the end-to-end tests of each entry under the end-to-end root of the entry's module, `src/<module>/test/e2e/` at the defaults, to import only the test library and fixtures, and to call the product through the fixture of its transport in `src/shared/test/e2e/`, which starts the product once per worker. The text every builder holds SHALL tell the agent that a phase with an end-to-end task closes with the end-to-end gauge passing, whether or not the plan lists screens. The verify skill SHALL tell the agent that the end-to-end tests are the local proof of a backend's entries, and that a procedure of topic `production-walk` is carried out only after the deploy.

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
  | builder           | to close a phase that has an end-to-end task with the end-to-end gauge, screens or not |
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

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

The text every builder holds and the feedback skill SHALL ask one question of everything that shows up once the plan is approved: does it serve an approved scenario? What does SHALL become a task or a step of the same change, with no new change and no new approval. What does not SHALL be a new intention, recorded outside the change where the project keeps its intentions, and the work in progress SHALL NOT wait for it. An approved scenario that turns out false or impossible SHALL go back to the person, because it alters what they approved.

#### Scenario Outline: `<found>` is treated as `<treatment>`

- **GIVEN** the text of the builders and the feedback skill the package installs <!-- buildingSkills -->
- **WHEN** `<found>` shows up while the change is built <!-- showsUp -->
- **THEN** they tell the agent to treat it as `<treatment>` <!-- skillsTreat -->

##### Examples:

  | found                                      | treatment                                                          |
  | ------------------------------------------ | ------------------------------------------------------------------ |
  | work an approved scenario needs            | a task or a step of this change, with no new approval              |
  | work no approved scenario needs            | a new intention, recorded outside this change, that nothing waits for |
  | an approved scenario false or impossible   | a question for the person                                          |

### Requirement: Verify proves the crossing of several products on the real local ones

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

In a change of several products, the verify skill SHALL tell the agent to serve together the products each walk names in `@product`, each one with its `local-run` procedure in development mode, joined by what really joins them and none replaced by a double, and to carry out every walk of the change. For an effect that does not come at once, it SHALL tell the agent to wait for it where the walk says it is seen. Each step of a walk SHALL be answered as a cell of the checkpoint `walk`: clear only when it reached what the walk names, and a finding otherwise, which makes the change not verified. The checks and tests of each product alone SHALL NOT stand for it.

#### Scenario Outline: a crossing where `<reached>` records `<outcome>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** the agent walks the crossing and `<reached>` <!-- agentWalksCrossing -->
- **THEN** the skill tells it to record `<outcome>` <!-- skillTellsToRecord -->

##### Examples:

  | reached                                       | outcome                                  |
  | --------------------------------------------- | ---------------------------------------- |
  | every scenario reached its end                | every cell of the walk answered clear    |
  | one scenario stopped, or met a double         | a finding in the cell of that step       |
  | an effect did not come in the time it gives   | a finding in the cell of that step       |
  | a product it names was never reached          | a finding in the cell of that step       |

### Requirement: The saved workflow walks what the factory opens

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

The saved workflow `factory-implement` SHALL ask `factory stage open` which phases to build, SHALL give each one to a helper of the agent type its checkout names, at the same time, and SHALL ask `factory stage merge` for each once its builder has finished. It SHALL ask again until the answer is `built`. Each of its calls that runs a command SHALL be a helper of the type `factory-step` whose prompt is that command. It SHALL read no answer of a builder.

#### Scenario Outline: over a change whose rounds open `<rounds>`, the workflow starts the builders `<builders>` and answers `<answer>`

- **GIVEN** a change whose successive openings answer `<rounds>`, and whose merges all answer merged <!-- openingsAnswerInTurn -->
- **WHEN** the workflow runs over a double of its calls <!-- workflowRunsOverDouble -->
- **THEN** the builders it starts, round by round, are `<builders>` <!-- buildersStarted -->
- **AND** it answers `<answer>` <!-- workflowAnswers -->

##### Examples:

  | rounds                                             | builders                                  | answer                    |
  | -------------------------------------------------- | ----------------------------------------- | ------------------------- |
  | phase 0; phases 1, 2, 3; phase 4; phase 5; built   | one; three at once; one; one              | built, with six merges    |
  | built                                              | none                                      | built, with no merge      |
  | refused: the plan is not approved                  | none                                      | stopped, with the finding |

### Requirement: The workflow sends a refused phase back, and stops when it cannot be closed

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

When a merge answers `not closed` or `not certified`, the workflow SHALL start one more builder of the same type in the same checkout, with the findings of that merge after the three lines of its prompt, and SHALL give a phase two builders at most. When an opening answers `not certified`, it SHALL ask `factory stage certify` for each phase named and, for one that still is not certified, SHALL open that phase again and build it, twice at most. When a merge answers `conflict` or `refused`, when a second builder is refused or when a third repair would be needed, it SHALL ask `factory stage drop <change> --raise <phase>` and SHALL answer `stopped`, naming the phase.

#### Scenario Outline: when `<refusal>`, the workflow `<acts>` and answers `<answer>`

- **GIVEN** a change of two phases, opened at once, whose phase 2 meets `<refusal>` <!-- phaseTwoMeets -->
- **WHEN** the workflow runs over a double of its calls <!-- workflowRunsOverDouble -->
- **THEN** the workflow `<acts>` <!-- workflowActs -->
- **AND** it answers `<answer>` <!-- workflowAnswers -->

##### Examples:

  | refusal                                                   | acts                                                          | answer                |
  | --------------------------------------------------------- | ------------------------------------------------------------- | --------------------- |
  | a first merge that answers not closed, then merged        | starts a second builder with the pending task in its prompt   | built                 |
  | a first merge that answers not certified, then merged     | starts a second builder with the failing zone in its prompt   | built                 |
  | two merges that answer not closed                         | drops the change raising phase 2                              | stopped, at phase 2   |
  | a merge that answers conflict                             | drops the change raising phase 2, with no second builder      | stopped, at phase 2   |
  | a zone left stale by its merge, certified by a step       | starts no builder for it                                      | built                 |
  | a zone that fails after its merge, repaired once          | opens phase 2 again and starts one builder with the findings  | built                 |
  | a zone that still fails after two repairs                 | drops the change raising phase 2                              | stopped, at phase 2   |

### Requirement: A builder holds its skill and reads its brief itself

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

A builder the package installs SHALL hold, as its own text, what every builder does and the skill of its workstream, and SHALL hold neither the instructions of the project nor a tool of a connector. Its tools SHALL be `Read`, `Edit`, `Write`, `Bash`, `Glob` and `Grep`; the tools of `factory-step` SHALL be `Bash` alone. Its text SHALL tell it to run `factory stage brief` for the change and the phase its prompt names as its first command, to work only in the checkout its prompt names, and never to run git nor to write the commit that closes its phase. It SHALL name no model unless the project's configuration names one for it.

#### Scenario Outline: the builder `<builder>` has `<field>` as `<value>`

- **GIVEN** the builders the package installs in a project with no product declared <!-- installedBuilders -->
- **WHEN** the builder `<builder>` is read <!-- builderRead -->
- **THEN** its `<field>` is `<value>` <!-- builderFieldIs -->

##### Examples:

  | builder                | field              | value                                         |
  | ---------------------- | ------------------ | --------------------------------------------- |
  | factory-app-domain     | tools              | Read, Edit, Write, Bash, Glob, Grep           |
  | factory-app-domain     | disallowedTools    | mcp__*                                        |
  | factory-app-domain     | omitClaudeMd       | true                                          |
  | factory-app-domain     | model              | absent                                        |
  | factory-step           | model              | absent                                        |
  | factory-app-domain     | text               | what every builder does, then the skill of app-domain |
  | factory-app-domain     | first command      | factory stage brief of its change and phase   |
  | factory-react-framework | text              | what every builder does, then the skill of react-framework |
  | factory-step           | tools              | Bash                                          |
  | factory-step           | text               | run the one command and answer what it printed |
  | factory-seams          | text               | write each signature as its brief signs it    |

### Requirement: The workflow passes on the models its order names

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

The saved workflow `factory-implement` SHALL take, beside the change, the models its order names. It SHALL give them to every `factory stage open` it asks, SHALL start each builder on the model its checkout answers, and each step on the model the order names as `step`. With no model ordered it SHALL name none in any call.

#### Scenario Outline: the workflow started with the models `<models>` asks `<opening>`, starts the builder of phase 1 on `<builder>` and its steps on `<step>`

- **GIVEN** a change whose opening answers phase 1 with the model `<answered>` <!-- openingAnswersModel -->
- **WHEN** the workflow runs over a double of its calls with the models `<models>` <!-- workflowRunsWithModels -->
- **THEN** it asks `<opening>` <!-- workflowAsksOpening -->
- **AND** it starts the builder of phase 1 on `<builder>` and its steps on `<step>` <!-- callsNameModels -->

##### Examples:

  | models                      | answered | opening                                              | builder  | step     |
  | --------------------------- | -------- | ---------------------------------------------------- | -------- | -------- |
  | none                        | none     | stage open add-orders --json                         | no model | no model |
  | default: sonnet             | sonnet   | stage open add-orders --models default=sonnet --json | sonnet   | no model |
  | default: sonnet, step: haiku | sonnet  | stage open add-orders --models default=sonnet,step=haiku --json | sonnet | haiku |

### Requirement: Verification is run by a saved workflow of the package

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

The package SHALL install a saved workflow that verifies a change, `factory-verify`, and the agent types it starts, and the verify skill SHALL tell the agent to start it with the name of the change. The workflow SHALL start one finder per family of fault of each checkpoint that may run, at once, each with the brief of its family and nothing of the session; SHALL ask a family again while its last pass raised something new; SHALL start one inspector per batch of findings that tries to refute them; and SHALL end by asking the command for the verdict, which it returns. It SHALL write no file itself.

#### Scenario Outline: the saved workflow of verification `<does>`

- **GIVEN** the saved workflow of verification the package installs <!-- verifyWorkflow -->
- **WHEN** its text is read <!-- workflowTextRead -->
- **THEN** it `<does>` <!-- workflowDoes -->

##### Examples:

  | does                                                                    |
  | ----------------------------------------------------------------------- |
  | asks `work-order inspect --json` first and last                         |
  | starts the finders of the families of one pass at once                  |
  | gives each finder the command `checkpoint brief` of its family          |
  | asks a family again while its last pass raised a new finding            |
  | starts one refuter per batch of findings, never one per finding         |
  | starts the walk with the agent type of the walker                       |
  | runs each command of the factory through the agent type factory-step    |
  | returns the verdict the command printed                                 |

#### Scenario Outline: the agent type `<type>` of verification has `<has>`

- **GIVEN** the agent types of verification the package installs <!-- verifyAgentTypes -->
- **WHEN** the type `<type>` is read <!-- agentTypeRead -->
- **THEN** it has `<has>` <!-- agentTypeHas -->

##### Examples:

  | type            | has                                                   |
  | --------------- | ----------------------------------------------------- |
  | factory-finder  | no tool that writes a file                            |
  | factory-finder  | no instruction of the project                         |
  | factory-finder  | no tool of a connected server                         |
  | factory-refuter | no tool that writes a file                            |
  | factory-walker  | the tools of the session, to drive the real app       |

#### Scenario Outline: the verify skill tells the agent to `<step>` when `<situation>`

- **GIVEN** the verify skill the package installs <!-- verifySkill -->
- **WHEN** it is read for `<situation>` <!-- skillReadFor -->
- **THEN** it tells the agent to `<step>` <!-- skillTellsStep -->

##### Examples:

  | situation                                  | step                                                                |
  | ------------------------------------------ | ------------------------------------------------------------------- |
  | a change with no task left                 | start the saved workflow of verification with the change            |
  | a session that cannot start a workflow     | run the same commands by hand, one helper per brief                 |
  | the verdict is verified                    | follow the archive skill                                            |
  | the verdict is not verified                | follow the feedback skill, which the command already raised it for  |
