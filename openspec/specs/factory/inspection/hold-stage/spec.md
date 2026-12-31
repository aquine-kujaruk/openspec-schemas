# factory/inspection/hold-stage Specification

## Purpose
Judging an agent's attempt to finish: with a change in implementation, the agent finishes only when the harness is as it was installed and generated and the change's checks pass. Repeated failure hands the change to the person instead of holding the agent for ever.

## Requirements

### Requirement: An agent finishes only when the change's checks pass

`@by:agent`

The gate SHALL run the checks of the current phase. After a pass the main agent SHALL be directed to the first outstanding task, or to verification when every task is complete. It SHALL be allowed to finish after verification succeeds for the current change and product state. A continuation SHALL clear the failure count. A recorded request awaiting the person or unresolved feedback SHALL allow the agent to yield. Repeated failing checks SHALL follow the existing three-attempt handoff.

#### Scenario Outline: finishing with checks that `<checks>` is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the change is at `<stage>` <!-- changeAtStage -->
- **AND** `<failures>` failed attempt(s) at finishing in a row before this one <!-- failedAttemptsBefore -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** the gate directs the agent to `<instruction>` <!-- gateDirectsTo -->
- **AND** `<failuresAfter>` failed attempt(s) in a row are counted <!-- failedAttemptsCounted -->

##### Examples:

  | checks | stage                             | failures | agentKind | verdict | instruction             | failuresAfter |
  | ------ | --------------------------------- | -------- | --------- | ------- | ----------------------- | ------------- |
  | pass   | task pending in phase one         | 0        | main      | refused | continue phase one      | 0             |
  | pass   | phase one done, phase two pending | 2        | main      | refused | start phase two         | 0             |
  | pass   | last phase done, evidence absent  | 0        | main      | refused | verify the change       | 0             |
  | pass   | last phase done, evidence stale   | 0        | main      | refused | verify the change       | 0             |
  | pass   | last phase done, verified         | 0        | main      | allowed | finish                  | 0             |
  | pass   | feedback awaiting a decision      | 0        | main      | allowed | yield                   | 0             |
  | fail   | task pending in phase one         | 0        | main      | refused | fix the reported check  | 1             |
  | fail   | task pending in phase one         | 1        | main      | refused | fix the reported check  | 2             |

### Requirement: The third failure in a row hands the change to the person

`@by:agent`

When the checks fail on the third attempt in a row, the gate SHALL let the agent finish and SHALL record the change as waiting for the person, with the findings of that attempt. On earlier failures the change SHALL stay with the agent.

#### Scenario Outline: after `<failures>` failure(s) the change waits for `<waitingFor>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** `<failures>` failed attempt(s) at finishing in a row before this one <!-- failedAttemptsBefore -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** the change is waiting for `<waitingFor>` <!-- changeWaitingFor -->

##### Examples:

  | checks | failures | agentKind | verdict | waitingFor |
  | ------ | -------- | --------- | ------- | ---------- |
  | fail   | 0        | main      | refused | the agent  |
  | fail   | 1        | main      | refused | the agent  |
  | fail   | 2        | main      | allowed | the person |

### Requirement: A helper agent is held like the main one

`@by:agent`

The helper SHALL be judged by the same phase checks as the main agent. When its work passes it MAY finish while the main agent continues the change. Its pass SHALL preserve the main agent’s obligation to finish the plan.

#### Scenario Outline: the `<agentKind>` agent finishing with checks that `<checks>` is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** `<failures>` failed attempt(s) at finishing in a row before this one <!-- failedAttemptsBefore -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | checks | failures | agentKind | verdict |
  | ------ | -------- | --------- | ------- |
  | fail   | 0        | helper    | refused |
  | pass   | 0        | helper    | allowed |

### Requirement: An altered harness holds the agent

`@by:agent`

With a change in implementation, the gate SHALL refuse an agent's attempt to finish when a part of the harness differs from what was installed or generated, naming that part, even when the checks pass.

#### Scenario Outline: finishing with `<part>` altered is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the harness part `<part>` was altered <!-- harnessPartAltered -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** the refusal names the harness part `<part>` <!-- refusalNamesHarnessPart -->

##### Examples:

  | checks | part                  | agentKind | verdict |
  | ------ | --------------------- | --------- | ------- |
  | pass   | generated tests       | main      | refused |
  | pass   | installed schemas     | main      | refused |
  | pass   | factory configuration | main      | refused |

### Requirement: With no change in implementation the gate holds nobody

`@by:agent`

When no change is in implementation, the gate SHALL allow an agent to finish.

#### Scenario Outline: finishing with `<changes>` change(s) in implementation is `<verdict>`

- **GIVEN** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | changes | agentKind | verdict |
  | ------- | --------- | ------- |
  | 0       | main      | allowed |
  | 0       | helper    | allowed |

### Requirement: A change is judged by the checks of its own schema

`@by:agent`

Only the workstreams of the change’s schema SHALL supply phase checks. For a schema with no workstreams, harness integrity and the main agent’s outstanding tasks and verification SHALL still govern completion.

#### Scenario Outline: a `<schema>` change finishing while the product's checks `<checks>` is `<verdict>`

- **GIVEN** a change in implementation made with the schema `<schema>` <!-- changeInImplementationWithSchema -->
- **AND** the checks of the product's workstreams `<checks>` <!-- productChecks -->
- **AND** the change is at `<stage>` <!-- changeAtStage -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | schema        | checks | agentKind | verdict | stage |
  | ------------- | ------ | --------- | ------- | ----- |
  | clean-cli | fail   | main      | refused | last phase done, verified |
  | spec-plan     | fail   | main      | allowed | last phase done, verified |
  | spec-plan     | pass   | main      | allowed | last phase done, verified |

### Requirement: A change is judged by its own product alone

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

The gate SHALL judge only the checks of the change’s own product or, when it names several, those of the workstream the phase builds, with the schema of the product it belongs to. Once that change is verified, a failing check in another product SHALL allow the main agent to finish.

#### Scenario Outline: a change of `<product>` finishing while `<failing>` fails is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the product `<product>` in implementation <!-- changeOfProductInImplementation -->
- **AND** the checks of the product `<failing>` fail <!-- productChecksFail -->
- **AND** the change is at `<stage>` <!-- changeAtStage -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | products    | product | failing | agentKind | verdict | stage |
  | ----------- | ------- | ------- | --------- | ------- | ----- |
  | api, worker | api     | api     | main      | refused | last phase done, verified |
  | api, worker | api     | worker  | main      | allowed | last phase done, verified |

#### Scenario Outline: a change of `<named>` whose last phase builds `<workstream>`, finishing while `<failing>` fails, is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the products `<named>` in implementation, whose last phase builds `<workstream>` <!-- changeOfProductsBuilding -->
- **AND** the checks of the product `<failing>` fail <!-- productChecksFail -->
- **AND** the change is at `<stage>` <!-- changeAtStage -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | products         | named    | workstream     | failing | agentKind | verdict | stage                     |
  | ---------------- | -------- | -------------- | ------- | --------- | ------- | ------------------------- |
  | api, web, worker | api, web | api/app-domain | api     | main      | refused | last phase done, verified |
  | api, web, worker | api, web | web/app-domain | web     | main      | refused | last phase done, verified |
  | api, web, worker | api, web | web/app-domain | worker  | main      | allowed | last phase done, verified |

### Requirement: A phase that waits on a helper or on the person lets the main agent yield

`@by:agent` [`@origin:2026-12-05-gate-waits-on-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/315)

When the main agent declared that the phase being built waits on a helper or on the person, and the checks pass, the gate SHALL allow the main agent to finish instead of directing it to the pending task. The gate SHALL tell it what the phase waits on. A failing check while the person is awaited SHALL be judged as it is with no wait.

#### Scenario Outline: finishing with checks that `<checks>` while the phase waits on `<awaiting>` is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the phase being built waits on `<awaiting>` <!-- phaseAwaits -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** the gate directs the agent to `<instruction>` <!-- gateDirectsTo -->

##### Examples:

  | checks | awaiting   | agentKind | verdict | instruction            |
  | ------ | ---------- | --------- | ------- | ---------------------- |
  | pass   | nothing    | main      | refused | continue phase one     |
  | pass   | a helper   | main      | allowed | waits on a helper      |
  | pass   | the person | main      | allowed | waits on the person    |
  | fail   | the person | main      | refused | fix the reported check |

### Requirement: A failure is reported once while a helper builds the phase

`@by:agent` [`@origin:2026-12-05-gate-waits-on-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/315)

While the phase waits on a helper, failing checks SHALL refuse the main agent the first time the gate finds them, and SHALL allow it when the gate already reported the same findings during that wait. A refusal during that wait SHALL NOT count toward handing the change to the person.

#### Scenario Outline: failing checks already reported `<reported>` while a helper builds make finishing `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the phase being built waits on `<awaiting>` <!-- phaseAwaits -->
- **AND** the same findings were already reported during the wait: `<reported>` <!-- findingsAlreadyReported -->
- **AND** `<failures>` failed attempt(s) at finishing in a row before this one <!-- failedAttemptsBefore -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** `<failuresAfter>` failed attempt(s) in a row are counted <!-- failedAttemptsCounted -->

##### Examples:

  | checks | awaiting | reported | failures | agentKind | verdict | failuresAfter |
  | ------ | -------- | -------- | -------- | --------- | ------- | ------------- |
  | fail   | a helper | no       | 2        | main      | refused | 2             |
  | fail   | a helper | yes      | 2        | main      | allowed | 2             |

### Requirement: A wait ends when what it waited on is done

`@by:agent` [`@origin:2026-12-05-gate-waits-on-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/315)

A wait on a helper SHALL end when a helper finishes with the change's checks passing. A wait on the person SHALL end when the task that was pending when the wait was declared is ticked. Once the wait ends, the gate SHALL direct the main agent to the pending work again.

#### Scenario Outline: after `<event>`, the main agent finishing is `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** the phase being built waits on `<awaiting>` <!-- phaseAwaits -->
- **AND** since then `<event>` <!-- awaitedEventHappened -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | checks | awaiting   | event                                 | agentKind | verdict |
  | ------ | ---------- | ------------------------------------- | --------- | ------- |
  | pass   | a helper   | nothing                               | main      | allowed |
  | pass   | a helper   | a helper finished with checks passing | main      | refused |
  | pass   | the person | nothing                               | main      | allowed |
  | pass   | the person | the awaited task was ticked           | main      | refused |

### Requirement: The gate holds only the session that started the stage

`@by:agent` [`@origin:2026-12-05-gate-waits-on-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/315)

When the stage of a change records the session that started it, the gate SHALL judge that change only for an agent of that session, and SHALL leave it out for any other session. A change whose stage records no session SHALL be judged for every session.

#### Scenario Outline: a stage started by `<owner>` holds the session `<session>`: `<verdict>`

- **GIVEN** a change in implementation whose checks `<checks>` <!-- changeChecks -->
- **AND** its stage was started by `<owner>` <!-- stageStartedBy -->
- **AND** the finishing agent belongs to `<session>` <!-- sessionFinishing -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | checks | owner       | session     | agentKind | verdict |
  | ------ | ----------- | ----------- | --------- | ------- |
  | pass   | session s-1 | session s-1 | main      | refused |
  | pass   | session s-1 | session s-2 | main      | allowed |
  | pass   | nobody      | session s-2 | main      | refused |
  | fail   | session s-1 | session s-2 | helper    | allowed |

### Requirement: A turn does not end with a decision GitHub lacks

`@by:person` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

In a project whose artifacts live in GitHub, the gate SHALL refuse the main agent's finish while an open change of its checkout, planned or in implementation, has something GitHub lacks, and SHALL name the change to publish. A helper SHALL NOT be held by it. In a project whose artifacts live in the local folder the gate SHALL NOT look at it.

#### Scenario Outline: the `<agentKind>` agent finishing with a `<state>` change that is `<published>` in `<place>` is `<verdict>`

- **GIVEN** an open change `<state>` whose artifacts live in `<place>` and are `<published>` <!-- openChangePublished -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | state         | place            | published   | agentKind | verdict |
  | ------------- | ---------------- | ----------- | --------- | ------- |
  | being planned | GitHub           | published   | main      | allowed |
  | being planned | GitHub           | unpublished | main      | refused |
  | being planned | GitHub           | unpublished | helper    | allowed |
  | being planned | the local folder | unpublished | main      | allowed |

### Requirement: The gate judges the phase its checkout started

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

The gate SHALL judge the phase the checkout started, by certifying it, whatever tasks other phases still have. After a pass it SHALL direct the main agent to the first pending task of that phase or, once that phase is closed, to start the first phase that may start now, by its number, or to verification when no task is left. It SHALL never direct an agent to a task of a phase that waits for one that is not closed.

#### Scenario Outline: with phase `<started>` started here and the phases `<closed>` closed, a passing gate directs the `<agentKind>` agent to `<instruction>`

- **GIVEN** a change in implementation whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules`, and whose checks pass <!-- fourPhaseChangeInImplementation -->
- **AND** this checkout started phase `<started>` <!-- checkoutStartedPhase -->
- **AND** the phases `<closed>` are closed <!-- numberedPhasesClosed -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** the gate directs the agent to `<instruction>` <!-- gateDirectsTo -->

##### Examples:

  | agentKind | started | closed     | instruction                  |
  | --------- | ------- | ---------- | ---------------------------- |
  | main      | 1       | none       | continue phase 1             |
  | main      | 2       | none       | continue phase 2             |
  | main      | 1       | 1          | start phase 2                |
  | main      | 2       | 2          | start phase 1                |
  | main      | 2       | 1, 2       | start phase 3                |
  | main      | 3       | 1, 2, 3    | start phase 4                |
  | main      | 4       | 1, 2, 3, 4 | verify the change            |

#### Scenario Outline: with phase `<started>` started here, the gate of the `<agentKind>` agent runs the checks of `<checked>`

- **GIVEN** a change in implementation whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules`, and whose checks pass <!-- fourPhaseChangeInImplementation -->
- **AND** this checkout started phase `<started>` <!-- checkoutStartedPhase -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** the checks run are those of `<checked>` <!-- checksRunAreOf -->

##### Examples:

  | agentKind | started | checked        |
  | --------- | ------- | -------------- |
  | helper    | 1       | app-domain     |
  | helper    | 2       | infrastructure |

### Requirement: The gate certifies the phase it judges

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

The gate SHALL judge the phase its checkout started by certifying it: it SHALL run the rules and the tests of the zones of that phase that are not current, and SHALL run nothing for a zone that is. A zone that fails SHALL hold the agent as a failing check does. While the phase has a pending task the gate SHALL run nothing that is proved over the whole product and SHALL write no commit: the checkout remembers what passed. Once the phase has no pending task and everything it runs passes, the gate SHALL leave the closing commit of the phase.

#### Scenario Outline: with phase `<started>` started here, its tasks `<tasks>` and `<state>`, the gate of the `<agentKind>` agent runs `<runs>` and leaves `<commit>`

- **GIVEN** a change in implementation whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules`, and whose checks pass <!-- fourPhaseChangeInImplementation -->
- **AND** this checkout started phase `<started>`, whose tasks are `<tasks>` <!-- checkoutStartedPhaseWithTasks -->
- **AND** `<state>` <!-- attestedState -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** the gate runs `<runs>` <!-- gateRuns -->
- **AND** it leaves `<commit>` <!-- commitLeft -->

##### Examples:

  | agentKind | started | tasks       | state                                  | runs                                                         | commit                        |
  | --------- | ------- | ----------- | -------------------------------------- | ------------------------------------------------------------ | ----------------------------- |
  | helper    | 1       | one pending | no commit attests anything             | the rules of app-domain and the acceptance and unit tests    | no new commit                 |
  | helper    | 1       | one pending | the checkout remembers every zone      | nothing                                                      | no new commit                 |
  | helper    | 1       | all ticked  | no commit attests anything             | the rules of app-domain and the acceptance and unit tests    | the closing commit of phase 1 |
  | helper    | 2       | all ticked  | an integration test fails              | the rules of infrastructure and the integration tests        | no new commit                 |
  | helper    | 3       | one pending | no commit attests anything             | the rules of backend-framework                               | no new commit                 |
  | helper    | 3       | all ticked  | the phases it waits for are certified  | the rules of backend-framework and the end-to-end tests      | the closing commit of phase 3 |

### Requirement: A phase that waits closes over the closing commits of the phases it waits for

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

When the phase its checkout started has no pending task and waits for others, the gate SHALL demand that each of them be certified: closed by its closing commit, which still holds. It SHALL run none of their checks: for each zone of theirs that is not current it SHALL refuse, naming the zone, the phase that builds it and the command that certifies that phase. It SHALL then run only its own: its zones, what its workstream proves over the whole product and, when it waits for every other phase of its product, the whole-product checks.

#### Scenario Outline: closing phase `<started>`, its tasks `<tasks>`, while `<lacking>` runs `<runs>` and directs the `<agentKind>` agent to `<instruction>`

- **GIVEN** a change in implementation whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules`, and whose checks pass <!-- fourPhaseChangeInImplementation -->
- **AND** this checkout started phase `<started>`, whose tasks are `<tasks>` <!-- checkoutStartedPhaseWithTasks -->
- **AND** `<lacking>` <!-- otherPhasesLack -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** the gate runs `<runs>` <!-- gateRuns -->
- **AND** the gate directs the agent to `<instruction>` <!-- gateDirectsTo -->

##### Examples:

  | agentKind | tasks      | started | lacking                                                    | runs                                                     | instruction              |
  | --------- | ---------- | ------- | ---------------------------------------------------------- | -------------------------------------------------------- | ------------------------ |
  | main      | all ticked | 3       | every other phase is certified                             | the rules of backend-framework and the end-to-end tests  | start phase 4            |
  | main      | all ticked | 3       | infrastructure of billing is stale since its closing commit | nothing                                                 | certify phase 2          |
  | main      | all ticked | 4       | every other phase is certified                             | the rules across modules and the whole-product checks    | verify the change        |
  | main      | all ticked | 4       | the end-to-end tests are stale since their commit          | nothing                                                  | certify phase 3          |
  | main      | all ticked | 4       | app-domain of billing and the end-to-end tests are stale   | nothing                                                  | certify phases 1 and 3   |

### Requirement: The gate judges a builder in the checkout of its phase

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

When a helper whose agent type is a builder is about to finish, the gate SHALL find the checkout the session of that helper opened for that agent type, and SHALL judge the phase that checkout started, there, as it judges the phase of any checkout. It SHALL NOT read the folder the stop reports. A helper whose type is `factory-step` or `factory-seams` SHALL be held by nothing. When the session opened two checkouts for one agent type, the gate SHALL refuse and name both.

#### Scenario Outline: the helper `<agentType>` of session `<session>` finishing while `<opened>` is `<verdict>` over `<judged>`

- **GIVEN** a change `add-orders` whose phases are 1 `app-domain` and 2 `infrastructure` <!-- changeOfTwoPhases -->
- **AND** `<opened>` <!-- sessionOpenedCheckouts -->
- **AND** the checks of phase 1 `<one>` and the checks of phase 2 `<two>` <!-- checksOfEachPhase -->
- **WHEN** the helper `<agentType>` of session `<session>` is about to finish <!-- builderAboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->
- **AND** the phase judged is `<judged>` <!-- phaseJudged -->

##### Examples:

  | agentType              | session | opened                                             | one  | two  | verdict | judged                    |
  | ---------------------- | ------- | -------------------------------------------------- | ---- | ---- | ------- | ------------------------- |
  | factory-app-domain     | s-1     | session s-1 opened phases 1 and 2                  | pass | fail | allowed | phase 1, in its checkout  |
  | factory-infrastructure | s-1     | session s-1 opened phases 1 and 2                  | pass | fail | refused | phase 2, in its checkout  |
  | factory-app-domain     | s-1     | session s-1 opened phases 1 and 2                  | fail | pass | refused | phase 1, in its checkout  |
  | factory-app-domain     | s-2     | session s-1 opened phases 1 and 2                  | fail | fail | allowed | none                      |
  | factory-step           | s-1     | session s-1 opened phases 1 and 2                  | fail | fail | allowed | none                      |
  | factory-seams          | s-1     | session s-1 opened phase 0                         | fail | fail | allowed | none                      |
  | factory-app-domain     | s-1     | session s-1 opened phase 1 of two changes          | pass | pass | refused | none: it names both       |
