# factory/floor/start-stage Specification

## Purpose
Starting a stage of a change: what the implementer is told to build next and, in a product whose modules are packages, which modules it touches and the command that checks each of them after every task.

## Requirements

### Requirement: A stage names the module packages it touches and how to check them

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

When `factory stage start` starts a phase, it SHALL print, after the tasks, each module the phase touches, with the command that checks that module for the workstream of the phase: `pnpm exec factory module check <module> --workstream <workstream>`, with the product when the project declares several. A module is touched when a task of the phase names a path under that module's folder, or when a delta spec of the change is of one of its use cases. A phase that carries a `**Proves**` line, as plans did before the specs stood on their own, SHALL count only the delta specs that line names. It SHALL print the same whether or not the product has module packages.

#### Scenario Outline: a phase proving `<proves>` with a task on `<path>` prints `<checks>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** its next phase proves `<proves>` and has a task on `<path>` <!-- phaseProvesWithTask -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the module checks `<checks>` <!-- printsModuleChecks -->

##### Examples:

  | packages | proves              | path                                                    | checks                                           |
  | on       | billing/pay-invoice | apps/api/src/billing/domain/entities/invoice.entity.ts  | module check billing                             |
  | on       | billing/pay-invoice | apps/api/src/shared/domain/exceptions/api.exceptions.ts | module check billing, module check shared        |
  | off      | billing/pay-invoice | src/billing/domain/entities/invoice.entity.ts           | module check billing                             |

#### Scenario Outline: a phase that names no spec, of a change with the spec `<spec>` and a task on `<path>`, prints `<checks>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** its delta spec is `<spec>` and its next phase names no spec and has a task on `<path>` <!-- phaseWithoutProvesWithTask -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the module checks `<checks>` <!-- printsModuleChecks -->

##### Examples:

  | packages | spec                | path                                                    | checks                                    |
  | on       | billing/pay-invoice | apps/api/src/shared/domain/exceptions/api.exceptions.ts | module check billing, module check shared |

### Requirement: A stage records the session that starts it

`@by:agent` [`@origin:2026-12-05-gate-waits-on-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/315)

When the agent running `factory stage start` exposes its session, starting the stage SHALL record that session as the stage's owner, in the factory state of the checkout and outside the repository. When the agent exposes none, the stage SHALL record no owner.

#### Scenario Outline: starting a stage while the agent exposes `<exposed>` records `<owner>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** the agent exposes `<exposed>` <!-- agentExposesSession -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** the stage records the owner `<owner>` <!-- stageRecordsOwner -->

##### Examples:

  | packages | exposed     | owner  |
  | -------- | ----------- | ------ |
  | off      | session s-1 | s-1    |
  | off      | nothing     | nobody |

### Requirement: A stage of a change of several products prepares each one

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

When `factory stage start` starts a phase of a change that names several products, it SHALL prepare every one of them, generate the tests of each product's delta specs in that product, and print the products it opened. It SHALL print the module checks of the products the phase builds, or of all of them when the phase names no workstream.

#### Scenario Outline: a phase that builds `<workstream>` in a change of `<products>` prints `<checks>`

- **GIVEN** a ready change of the products `<products>`, each with a delta spec of its module `billing` <!-- changeOfProducts -->
- **AND** its next phase builds `<workstream>` <!-- phaseBuilds -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the products `<products>` <!-- printsProducts -->
- **AND** it prints the module checks `<checks>` <!-- printsModuleChecks -->
- **AND** each product of `<products>` holds the generated tests of its own spec <!-- productsHoldTests -->

##### Examples:

  | products | workstream     | checks                                                                   |
  | api, web | api/app-domain | module check billing --product api                                       |
  | api, web | web/app-domain | module check billing --product web                                       |
  | api, web | none           | module check billing --product api, module check billing --product web |

### Requirement: A stage is started by its phase, once what it waits for is closed

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

`factory stage start <change> [<phase>] [--repair]` SHALL start the phase with that number. It SHALL refuse a number the plan does not have, other than 0 in a change whose phases read each other; a phase that is closed, unless it was asked with `--repair` and is not certified; and a phase that waits for one that is not closed, naming each phase it waits for. With no number it SHALL start the first phase, in the plan's order, that may start now, and SHALL say so when no task is left. It SHALL print, after the tasks, the other phases that may start now.

#### Scenario Outline: starting `<named>` with `<closed>` closed gives `<outcome>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules` <!-- readyChangeOfFourPhases -->
- **AND** the phases `<closed>` are closed <!-- numberedPhasesClosed -->
- **WHEN** the stage `<named>` is started <!-- namedStageStarted -->
- **THEN** the start gives `<outcome>` <!-- startGives -->

##### Examples:

  | closed     | named    | outcome                               |
  | ---------- | -------- | ------------------------------------- |
  | none       | 1        | phase 1 started                       |
  | none       | 2        | phase 2 started                       |
  | none       | 3        | refused: it waits for phases 1 and 2  |
  | 1          | 3        | refused: it waits for phase 2         |
  | 1, 2       | 3        | phase 3 started                       |
  | 1, 2       | 4        | refused: it waits for phase 3         |
  | 1, 2       | 1        | refused: phase 1 is closed            |
  | none       | 7        | refused: the plan has no phase 7      |
  | none       | no phase | phase 1 started                       |
  | 1          | no phase | phase 2 started                       |
  | 1, 2, 3, 4 | no phase | nothing to build                      |

### Requirement: A checkout builds one phase of a change at a time

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

Starting a phase while the checkout builds another phase of the same change that no commit closed SHALL be refused, naming that phase and saying that a phase built at the same time takes a worktree of its own. Starting again the phase the checkout builds SHALL start it.

#### Scenario Outline: with phase `<building>` started here and its tasks `<tasks>`, starting `<named>` gives `<outcome>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules` <!-- readyChangeOfFourPhases -->
- **AND** this checkout started phase `<building>`, whose tasks are `<tasks>` <!-- checkoutStartedPhaseWithTasks -->
- **WHEN** the stage `<named>` is started <!-- namedStageStarted -->
- **THEN** the start gives `<outcome>` <!-- startGives -->

##### Examples:

  | building | tasks                           | named | outcome                                  |
  | -------- | ------------------------------- | ----- | ---------------------------------------- |
  | 1        | pending                         | 2     | refused: phase 1 is being built here     |
  | 1        | pending                         | 1     | phase 1 started                          |
  | 1        | all ticked, with no closing commit | 2  | refused: phase 1 is being built here     |
  | 1        | all ticked, with its closing commit | 2 | phase 2 started                          |

### Requirement: Starting a stage writes nothing in the change

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Starting a phase SHALL record it in the factory state of the checkout, outside the repository, and SHALL leave every file of the change as it was. A change SHALL be in implementation in a checkout exactly while that checkout's state records a phase of it.

#### Scenario Outline: a phase started in `<where>` leaves the change's files `<files>` and the change in implementation here: `<here>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules` <!-- readyChangeOfFourPhases -->
- **WHEN** phase 1 is started in `<where>` <!-- phaseStartedIn -->
- **THEN** the files of the change are `<files>` <!-- changeFilesAre -->
- **AND** the change is in implementation in this checkout: `<here>` <!-- inImplementationHere -->

##### Examples:

  | where                              | files         | here |
  | ---------------------------------- | ------------- | ---- |
  | this checkout                      | as they were  | yes  |
  | another checkout of the repository | as they were  | no   |

### Requirement: A start is marked on the issue of its phase

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

In a project that keeps its changes in GitHub, starting a phase SHALL put the label `building` on the issue of that phase, and take `closed` off it, once the phase is prepared, and SHALL say what became of the mark. It SHALL start a phase whose issue already says `building`, saying that it was already marked. It SHALL start the phase also when GitHub does not answer, saying that the mark was not written. In a project that keeps its changes in the folder it SHALL mark nothing.

#### Scenario Outline: starting phase `<named>` with its changes in `<place>`, GitHub `<answering>` and its issue marked `<mark>` gives `<outcome>` and leaves the issue marked `<left>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules` <!-- readyChangeOfFourPhases -->
- **AND** the project keeps its changes in `<place>` and GitHub is `<answering>` <!-- changesPlaceAndGithub -->
- **AND** the issue of phase 1 is marked `<mark>` <!-- phaseOneIssueMarked -->
- **WHEN** the stage `<named>` is started <!-- namedStageStarted -->
- **THEN** the start gives `<outcome>` <!-- startGives -->
- **AND** the issue of phase 1 is left marked `<left>` <!-- phaseOneIssueLeft -->

##### Examples:

  | named | place      | answering     | mark     | outcome                                             | left     |
  | ----- | ---------- | ------------- | -------- | --------------------------------------------------- | -------- |
  | 1     | GitHub     | answering     | nothing  | phase 1 started, its mark written                   | building |
  | 1     | GitHub     | answering     | building | phase 1 started, already marked                     | building |
  | 1     | GitHub     | not answering | nothing  | phase 1 started, its mark not written               | nothing  |
  | 1     | the folder | answering     | nothing  | phase 1 started, with no mark                       | nothing  |

### Requirement: A phase that waits starts over closing commits

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

`factory stage start` SHALL refuse a phase that waits for a closed phase that is not certified, naming each zone that is not current, the phase that builds it and the command that certifies that phase, also when no number was given and that phase is the first that may start. It SHALL run no check to decide it: it asks git. A phase that waits for nothing SHALL start whatever the history attests. The route SHALL go on listing such a phase among the ones that may start now, which the closing commits alone decide.

#### Scenario Outline: starting `<named>` with `<closed>` closed while `<lacking>` gives `<outcome>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules` <!-- readyChangeOfFourPhases -->
- **AND** the phases `<closed>` are closed <!-- numberedPhasesClosed -->
- **AND** `<lacking>` <!-- otherPhasesLack -->
- **WHEN** the stage `<named>` is started <!-- namedStageStarted -->
- **THEN** the start gives `<outcome>` <!-- startGives -->

##### Examples:

  | closed | named | lacking                                                | outcome                                   |
  | ------ | ----- | ------------------------------------------------------ | ----------------------------------------- |
  | 1, 2   | 3     | every other phase is certified                         | phase 3 started                           |
  | 1, 2   | 3     | infrastructure of billing is stale since its commit    | refused: phase 2 is not certified         |
  | 1, 2   | 3     | a rebase left the commit of phase 1 attesting nothing  | refused: phase 1 is not certified         |
  | 1, 2   | no phase | infrastructure of billing is stale since its commit   | refused: phase 2 is not certified       |
  | none   | 1     | no commit attests anything                             | phase 1 started                           |

### Requirement: The seams and a repair are started like a phase

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

`factory stage start <change> 0` SHALL start the seams of a change whose phases read each other: product code is writable in that checkout, no acceptance test is generated and no task is printed. `factory stage start <change> <phase> --repair` SHALL start a closed phase that is not certified, printing each zone that is not current in place of its tasks, and SHALL refuse a closed phase that is certified.

#### Scenario Outline: starting `<named>` of a change whose phase 2 is `<state>` gives `<outcome>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `backend-framework` and 4 `modules`, which read each other <!-- readyChangeOfFourPhasesThatRead -->
- **AND** its phase 2 is `<state>` <!-- phaseTwoIs -->
- **WHEN** the stage `<named>` is started <!-- namedStageStarted -->
- **THEN** the start gives `<outcome>` <!-- startGives -->

##### Examples:

  | named        | state                                 | outcome                                          |
  | ------------ | ------------------------------------- | ------------------------------------------------ |
  | 0            | ready to start                        | the seams started, with no task                  |
  | 2 --repair   | closed, with a zone that fails        | phase 2 started, naming the zone that fails      |
  | 2 --repair   | closed and certified                  | refused: phase 2 is certified                    |
  | 2            | closed, with a zone that fails        | refused: phase 2 is closed                       |
