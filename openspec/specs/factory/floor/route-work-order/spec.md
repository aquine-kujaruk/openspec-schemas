# factory/floor/route-work-order Specification

## Purpose
Saying, as data a program reads, which phases a change has, which of them waits for which, what each reads from the others, how far each one is and which may start now, so that whoever builds the change never works the order out from prose.

## Requirements

### Requirement: The route of a change says which phase waits for which

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

`factory work-order route <change> [--json]` SHALL give every phase of the plan, in the plan's order, with its number, its title, the product and the workstream it builds, and the phases it waits for. A phase that builds a workstream SHALL wait for the phases of its own product whose workstreams the topology of its schema says that workstream waits for. A phase SHALL be an aggregator exactly when it waits for another.

#### Scenario Outline: in a change with the phases `<phases>`, the phase of `<phase>` waits for `<waits>`

- **GIVEN** a change of a `clean-backend` product with one phase per workstream of `<phases>`, in that order <!-- changeWithPhasesOf -->
- **WHEN** its route is read <!-- readRoute -->
- **THEN** the phase of `<phase>` waits for the phases of `<waits>` <!-- phaseWaitsFor -->
- **AND** it is an aggregator: `<aggregator>` <!-- phaseIsAggregator -->

##### Examples:

  | phases                                                           | phase             | waits                                                   | aggregator |
  | ---------------------------------------------------------------- | ----------------- | ------------------------------------------------------- | ---------- |
  | app-domain, infrastructure, adapters, backend-framework, modules | app-domain        | nothing                                                 | no         |
  | app-domain, infrastructure, adapters, backend-framework, modules | adapters          | nothing                                                 | no         |
  | app-domain, infrastructure, adapters, backend-framework, modules | backend-framework | app-domain, infrastructure, adapters                    | yes        |
  | app-domain, infrastructure, adapters, backend-framework, modules | modules           | app-domain, infrastructure, adapters, backend-framework | yes        |
  | app-domain, modules                                              | modules           | app-domain                                              | yes        |
  | infrastructure, backend-framework                                | backend-framework | infrastructure                                          | yes        |
  | backend-framework                                                | backend-framework | nothing                                                 | no         |

### Requirement: A phase says the waits its schema cannot know

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

A phase that builds an aggregator SHALL also wait for the phases its own line `**Waits for**` links. A phase that names no workstream SHALL wait for every phase written before it, or only for the phases its line links when it carries one.

#### Scenario Outline: the phase `<phase>` whose line says `<line>` waits for `<waits>`

- **GIVEN** a change of the products `api` and `web` whose phases are, in order, `api/app-domain`, `api/modules`, `web/app-domain`, `web/modules` and one that names no workstream <!-- crossingChangeWithFivePhases -->
- **AND** the phase `<phase>` carries the line `<line>` <!-- phaseCarriesWaitLine -->
- **WHEN** its route is read <!-- readRoute -->
- **THEN** the phase `<phase>` waits for `<waits>` <!-- namedPhaseWaitsFor -->

##### Examples:

  | phase                      | line                     | waits                          |
  | -------------------------- | ------------------------ | ------------------------------ |
  | web/modules                | none                     | web/app-domain                 |
  | web/modules                | Waits for api/modules    | web/app-domain, api/modules    |
  | api/modules                | none                     | api/app-domain                 |
  | the one with no workstream | none                     | every phase before it          |
  | the one with no workstream | Waits for web/modules    | web/modules                    |
  | the one with no workstream | Waits for nothing        | nothing                        |

### Requirement: The route says how far each phase is and which may start now

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

The route SHALL give each phase one state. A phase none of whose tasks is pending and whose closing commit the history holds, or whose issue is marked `closed`, SHALL be `closed`. Ticked tasks alone SHALL close nothing. A phase that is not closed and that this checkout started, or whose issue is marked `building`, SHALL be `building`. Any other phase SHALL be `ready` when every phase it waits for is closed, and `waiting` otherwise. The route SHALL list, as the phases that may start now, the ones that are `ready`.

#### Scenario Outline: with `<closed>` closed and `<started>` started here, the phase of `<phase>` is `<state>` and `<mayStart>` may start

- **GIVEN** a change of a `clean-backend` product with one phase per workstream of `<phases>`, in that order <!-- changeWithPhasesOf -->
- **AND** the phases of `<closed>` have every task ticked and their closing commit in the history <!-- phasesClosedByCommit -->
- **AND** this checkout started the phase of `<started>` <!-- checkoutStarted -->
- **WHEN** its route is read <!-- readRoute -->
- **THEN** the phase of `<phase>` is `<state>` <!-- phaseState -->
- **AND** the phases that may start now are those of `<mayStart>` <!-- phasesThatMayStart -->

##### Examples:

  | phases                                                 | closed                                        | started    | phase             | state    | mayStart                   |
  | ------------------------------------------------------ | --------------------------------------------- | ---------- | ----------------- | -------- | -------------------------- |
  | app-domain, infrastructure, backend-framework, modules | none                                          | none       | app-domain        | ready    | app-domain, infrastructure |
  | app-domain, infrastructure, backend-framework, modules | none                                          | none       | backend-framework | waiting  | app-domain, infrastructure |
  | app-domain, infrastructure, backend-framework, modules | none                                          | app-domain | app-domain        | building | infrastructure             |
  | app-domain, infrastructure, backend-framework, modules | app-domain                                    | none       | backend-framework | waiting  | infrastructure             |
  | app-domain, infrastructure, backend-framework, modules | app-domain, infrastructure                    | none       | backend-framework | ready    | backend-framework          |
  | app-domain, infrastructure, backend-framework, modules | app-domain, infrastructure                    | none       | app-domain        | closed   | backend-framework          |
  | app-domain, infrastructure, backend-framework, modules | app-domain, infrastructure                    | none       | modules           | waiting  | backend-framework          |
  | app-domain, infrastructure, backend-framework, modules | app-domain, infrastructure, backend-framework | none       | modules           | ready    | modules                    |
  | app-domain, infrastructure, backend-framework, modules | all of them                                   | none       | modules           | closed   | none                       |

#### Scenario Outline: with every task of app-domain ticked, its closing commit `<commit>` and the phase `<started>`, it is `<state>` and backend-framework is `<waiting>`

- **GIVEN** a change of a `clean-backend` product with one phase per workstream of `app-domain, backend-framework`, in that order, where every task of app-domain is ticked <!-- changeWithTickedCore -->
- **AND** the closing commit of app-domain is `<commit>` and that phase is `<started>` <!-- closingCommitAndStart -->
- **WHEN** its route is read <!-- readRoute -->
- **THEN** the phase of the core is `<state>` <!-- corePhaseState -->
- **AND** the phase of the framework is `<waiting>` <!-- frameworkPhaseState -->

##### Examples:

  | commit         | started          | state    | waiting |
  | -------------- | ---------------- | -------- | ------- |
  | in the history | started here     | closed   | ready   |
  | in the history | not started here | closed   | ready   |
  | missing        | started here     | building | waiting |
  | missing        | not started here | ready    | waiting |

### Requirement: The route reads what the issue of each phase says

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

In a project that keeps its changes in GitHub, the route SHALL read the labels `building` and `closed` of the issue of each phase, in one call, and SHALL give each phase its mark. It SHALL say whether the marks were read. When GitHub does not answer, it SHALL work the states out from the checkout alone and SHALL say that the marks could not be reached. In a project that keeps its changes in the folder it SHALL read none and say so.

#### Scenario Outline: in a project with its changes in `<place>` and GitHub `<answering>`, with the issue of app-domain marked `<mark>`, the phase of `<phase>` is `<state>`, `<mayStart>` may start and the marks are `<marks>`

- **GIVEN** a change of a `clean-backend` product with one phase per workstream of `app-domain, infrastructure, backend-framework, modules`, in that order, none of them ticked or started here <!-- untouchedChangeOfFourPhases -->
- **AND** the project keeps its changes in `<place>` and GitHub is `<answering>` <!-- changesPlaceAndGithub -->
- **AND** the issue of the phase of app-domain is marked `<mark>` <!-- appDomainIssueMarked -->
- **WHEN** its route is read <!-- readRoute -->
- **THEN** the phase of `<phase>` is `<state>` <!-- phaseState -->
- **AND** the phases that may start now are those of `<mayStart>` <!-- phasesThatMayStart -->
- **AND** the marks are `<marks>` <!-- marksAre -->

##### Examples:

  | phase      | place      | answering     | mark     | state    | mayStart                   | marks       |
  | ---------- | ---------- | ------------- | -------- | -------- | -------------------------- | ----------- |
  | app-domain | GitHub     | answering     | nothing  | ready    | app-domain, infrastructure | read        |
  | app-domain | GitHub     | answering     | building | building | infrastructure             | read        |
  | app-domain | GitHub     | answering     | closed   | closed   | infrastructure             | read        |
  | app-domain | GitHub     | not answering | building | ready    | app-domain, infrastructure | unreachable |
  | app-domain | the folder | answering     | nothing  | ready    | app-domain, infrastructure | none        |

### Requirement: The route says what each phase reads from the others

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

For each phase the route SHALL list what its text links in the text of another phase: the phase it comes from and the heading linked. A link to something else SHALL add nothing to that list.

#### Scenario Outline: a phase whose text links `<linked>` reads `<reads>`

- **GIVEN** a change of two phases whose second phase links `<linked>` <!-- secondPhaseLinks -->
- **WHEN** its route is read <!-- readRoute -->
- **THEN** the second phase reads `<reads>` <!-- secondPhaseReads -->

##### Examples:

  | linked                              | reads                                |
  | ----------------------------------- | ------------------------------------ |
  | the heading of the first phase      | the first phase, at its heading      |
  | a section of the first phase        | the first phase, at that section     |
  | a section of its own                | nothing                              |
  | a delta spec of the change          | nothing                              |

### Requirement: The route is given as data

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:person -->

With `--json` the route SHALL be one object that holds the change, its phases in order, the numbers of the phases that may start now and whether the marks were read. Each phase SHALL hold `number`, `title`, `product`, `workstream`, `aggregator`, `waitsFor`, `reads`, `state`, `mark` and the count of its tasks done and pending. Without `--json` it SHALL print one line per phase with its number, its state and what it waits for. The route of a change the checkout does not hold SHALL be refused, naming the change.

#### Scenario Outline: the route asked `<how>` gives the phase of `<phase>` as `<given>`

- **GIVEN** a change of a `clean-backend` product with one phase per workstream of `<phases>`, in that order <!-- changeWithPhasesOf -->
- **WHEN** its route is asked `<how>` <!-- askRouteHow -->
- **THEN** the phase of `<phase>` is given as `<given>` <!-- phaseGivenAs -->

##### Examples:

  | phases              | how          | phase   | given                                                                                 |
  | ------------------- | ------------ | ------- | ------------------------------------------------------------------------------------- |
  | app-domain, modules | as data      | modules | number 2, workstream modules, aggregator true, waitsFor [1], state waiting            |
  | app-domain, modules | as data      | none    | mayStart [1], marks none                                                              |
  | app-domain, modules | to be read   | modules | the line "2 waiting, waits for 1"                                                     |

#### Scenario Outline: the route of `<change>`, which the checkout `<holds>`, is `<outcome>`

- **GIVEN** a checkout that `<holds>` the change `<change>` <!-- checkoutHoldsChange -->
- **WHEN** the route of `<change>` is asked <!-- askRoute -->
- **THEN** the route is `<outcome>` <!-- routeOutcome -->

##### Examples:

  | change     | holds         | outcome                      |
  | ---------- | ------------- | ---------------------------- |
  | add-orders | holds         | given                        |
  | add-orders | does not hold | refused, naming add-orders   |
