# factory/floor/open-stage Specification

## Purpose
Giving each phase of a change that may be built now a checkout of its own, prepared and started, so that whoever builds the change asks one question and builders work at once without sharing a folder.

## Requirements

### Requirement: Opening a change opens what its route lets start

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

`factory stage open <change> [--json]` SHALL open every phase the route of the change lets start now that has no checkout, in the order of the plan, until the number the project sets as `implement.atOnce` is open, 3 when it sets none and 6 at most. It SHALL open a phase that waits only once every phase it waits for is closed, merged and certified. It SHALL answer `built` once every phase is closed, merged and certified, and `not certified`, naming each phase and its zones, when nothing can open because a closed phase is not certified. It SHALL NOT open a phase the route answers as `building` or `closed` because its issue says so.

#### Scenario Outline: with `<merged>` merged, `<state>` and `<atOnce>` at once, opening answers `<answer>` with the phases `<opened>`

- **GIVEN** a ready change of a `clean-backend` product whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters`, 4 `backend-framework` and 5 `modules`, whose seams are merged <!-- readyChangeOfFivePhases -->
- **AND** the phases `<merged>` are closed and merged <!-- phasesMerged -->
- **AND** `<state>` <!-- attestedState -->
- **AND** the project sets `<atOnce>` builders at once <!-- projectSetsAtOnce -->
- **WHEN** the change is opened <!-- changeOpened -->
- **THEN** it answers `<answer>` <!-- openingAnswers -->
- **AND** the phases opened are `<opened>` <!-- phasesOpened -->

##### Examples:

  | merged        | state                                         | atOnce  | answer        | opened  |
  | ------------- | --------------------------------------------- | ------- | ------------- | ------- |
  | none          | no commit attests anything                    | nothing | opened        | 1, 2, 3 |
  | none          | no commit attests anything                    | 2       | opened        | 1, 2    |
  | none          | no commit attests anything                    | 9       | opened        | 1, 2, 3 |
  | 1, 2          | every merged phase is certified               | nothing | opened        | 3       |
  | 1, 2, 3       | every merged phase is certified               | nothing | opened        | 4       |
  | 1, 2, 3       | a zone of phase 2 is stale since its commit   | nothing | not certified | none    |
  | 1, 2, 3, 4    | every merged phase is certified               | nothing | opened        | 5       |
  | 1, 2, 3, 4, 5 | every merged phase is certified               | nothing | built         | none    |
  | 1, 2, 3, 4, 5 | a zone of phase 5 is stale since its commit   | nothing | not certified | none    |

### Requirement: The seams are opened before any phase

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

When the phases of a change read parts of each other and nothing of it is built, opening SHALL open phase 0 alone, the seams, and SHALL open no other phase until phase 0 is merged. A change whose phases read nothing of each other SHALL have no phase 0.

#### Scenario Outline: a change whose phases read `<reads>` and whose seams are `<seams>` opens `<opened>`

- **GIVEN** a ready change of five phases, none built, whose phases read `<reads>` of each other <!-- changeWhosePhasesRead -->
- **AND** its seams are `<seams>` <!-- seamsAre -->
- **WHEN** the change is opened <!-- changeOpened -->
- **THEN** the phases opened are `<opened>` <!-- phasesOpened -->

##### Examples:

  | reads        | seams      | opened  |
  | ------------ | ---------- | ------- |
  | two sections | not merged | 0       |
  | two sections | merged     | 1, 2, 3 |
  | nothing      | not merged | 1, 2, 3 |

### Requirement: A checkout has its own place, its branch and its builder

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

The checkout of a phase SHALL be a git worktree at `<home>/.worktrees/<repository>/<change>--<phase>`, on a branch named `<change>--<phase>` cut from the head of the checkout of the change, never beside that checkout or inside it. Opening SHALL install its packages, restore what git does not carry, the `.env` of the original checkout among it, bring the copy of the change when git ignores it, and start the phase in it. It SHALL answer, for each checkout, the agent type that builds it: `factory-<product>-<workstream>` in a project that declares products, `factory-<workstream>` in one that declares none, `factory-phase` for a phase that names no workstream and `factory-seams` for phase 0.

#### Scenario Outline: the checkout of phase `<phase>` of `add-orders` in a project with `<products>` is at `<place>` and is built by `<builder>`

- **GIVEN** the repository `shop`, a home folder `/home/ana` and a project with `<products>` <!-- projectWithProducts -->
- **AND** a ready change `add-orders` whose phase `<phase>` builds `<workstream>` <!-- changeWhosePhaseBuilds -->
- **WHEN** phase `<phase>` is opened <!-- phaseOpened -->
- **THEN** its checkout is at `<place>` on the branch `<branch>` <!-- checkoutPlace -->
- **AND** its builder is `<builder>` <!-- checkoutBuilder -->
- **AND** the phase is started in it <!-- phaseStartedThere -->

##### Examples:

  | products             | phase | workstream     | place                                   | branch        | builder                 |
  | -------------------- | ----- | -------------- | --------------------------------------- | ------------- | ----------------------- |
  | no product declared  | 1     | app-domain     | /home/ana/.worktrees/shop/add-orders--1 | add-orders--1 | factory-app-domain      |
  | the products api web | 1     | api/app-domain | /home/ana/.worktrees/shop/add-orders--1 | add-orders--1 | factory-api-app-domain  |
  | the products api web | 6     | web/app-domain | /home/ana/.worktrees/shop/add-orders--6 | add-orders--6 | factory-web-app-domain  |
  | no product declared  | 5     | no workstream  | /home/ana/.worktrees/shop/add-orders--5 | add-orders--5 | factory-phase           |
  | no product declared  | 0     | the seams      | /home/ana/.worktrees/shop/add-orders--0 | add-orders--0 | factory-seams           |

#### Scenario Outline: a checkout opened where the original checkout has `<original>` holds `<held>`

- **GIVEN** the repository `shop`, whose original checkout has `<original>` <!-- originalCheckoutHas -->
- **AND** a ready change `add-orders` whose phase `1` builds `app-domain` <!-- changeWhosePhaseOneBuilds -->
- **WHEN** phase `1` is opened <!-- phaseOneOpened -->
- **THEN** its checkout holds `<held>` <!-- checkoutHolds -->

##### Examples:

  | original   | held                           |
  | ---------- | ------------------------------ |
  | a .env     | a copy of the original's .env  |
  | no .env    | no .env                        |

### Requirement: Opening twice makes nothing twice

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

A phase that already has a checkout SHALL be answered as it is, with no second worktree and no second start. A phase whose work was put away SHALL be opened on the branch that keeps it. A checkout whose preparation fails SHALL be removed, and the opening SHALL be refused naming the step that failed.

#### Scenario Outline: opening a change whose phase 2 `<before>` leaves phase 2 `<after>`

- **GIVEN** a ready change of five phases whose seams are merged <!-- readyChangeSeamsMerged -->
- **AND** its phase 2 `<before>` <!-- phaseTwoBefore -->
- **WHEN** the change is opened <!-- changeOpened -->
- **THEN** phase 2 `<after>` <!-- phaseTwoAfter -->

##### Examples:

  | before                                  | after                                             |
  | --------------------------------------- | ------------------------------------------------- |
  | has no checkout                         | has a new checkout, started                       |
  | has a checkout with a task ticked       | has the same checkout, with nothing made          |
  | was put away on its branch              | has a new checkout on that branch                 |
  | fails to install its packages           | has no checkout, and the opening names the step   |

### Requirement: A closed phase that is not certified is opened to be repaired

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

`factory stage open <change> <phase>` SHALL open a closed phase that is not certified, marked as a repair, and SHALL refuse a closed phase that is certified and a phase that waits.

#### Scenario Outline: opening phase 2 alone when it is `<state>` gives `<outcome>`

- **GIVEN** a ready change of five phases whose seams are merged <!-- readyChangeSeamsMerged -->
- **AND** its phase 2 is `<state>` <!-- phaseTwoIs -->
- **WHEN** phase 2 is opened alone <!-- phaseTwoOpenedAlone -->
- **THEN** the opening gives `<outcome>` <!-- openingGives -->

##### Examples:

  | state                                   | outcome                               |
  | --------------------------------------- | ------------------------------------- |
  | ready to start                          | opened                                |
  | closed, with a zone that fails          | opened as a repair                    |
  | closed and certified                    | refused: phase 2 is closed            |

### Requirement: Opening is refused for what cannot be built

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

Opening SHALL make nothing and SHALL name what is missing when validation does not report the change ready, when the builder of a phase it would open is not installed, or when the checkout of the change holds uncommitted files of the product. A change the checkout does not hold SHALL be refused by name.

#### Scenario Outline: opening `<change>` when `<fault>` is refused naming `<named>`

- **GIVEN** a checkout that holds the change `add-orders`, of five phases <!-- checkoutHoldsChange -->
- **AND** `<fault>` <!-- changeHasFault -->
- **WHEN** the change `<change>` is opened <!-- namedChangeOpened -->
- **THEN** it is refused naming `<named>` <!-- refusedNaming -->
- **AND** no checkout is made <!-- noCheckoutMade -->

##### Examples:

  | change      | fault                                           | named                               |
  | ----------- | ----------------------------------------------- | ----------------------------------- |
  | add-orders  | validation reports it not approved              | the plan is not approved            |
  | add-orders  | the builder factory-app-domain is not installed | factory-app-domain and setup        |
  | add-orders  | src/orders/order.entity.ts is not committed     | src/orders/order.entity.ts          |
  | add-refunds | nothing else                                    | add-refunds                         |

### Requirement: An order names the models of the builders it opens

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

`factory stage open <change> [<phase>] --models <entries>` SHALL take entries of the form `<key>=<model>`, where a key is the number of a phase, `<product>/<workstream>`, `<workstream>`, `seams`, `phase` or `default`, and SHALL answer, for each checkout it opens, the model the first of them names for it, in that order. It SHALL answer no model for a checkout no entry names, so that its builder runs on the model its file names or, with none, on the model of the session. It SHALL write no ordered model in any file, and SHALL refuse an entry whose key is none of those.

#### Scenario Outline: opening phase 1 `api/app-domain` with the order `<order>` while the project's models are `<configured>` answers its model as `<answered>`, and the builder runs on `<runs>`

- **GIVEN** a project with the products api and web whose `implement.models` holds `<configured>`, and its builders written by setup <!-- projectModelsAndBuilders -->
- **AND** a ready change whose phase 1 builds `api/app-domain` <!-- changeWhosePhaseOneBuildsApiCore -->
- **WHEN** phase 1 is opened with the order `<order>` <!-- phaseOneOpenedWithOrder -->
- **THEN** its checkout answers the model `<answered>` <!-- checkoutAnswersModel -->
- **AND** its builder runs on `<runs>` <!-- builderRunsOn -->

##### Examples:

  | order                                                | configured                          | answered | runs                     |
  | ---------------------------------------------------- | ----------------------------------- | -------- | ------------------------ |
  | nothing                                              | nothing                             | none     | the model of the session |
  | nothing                                              | default: opus                       | none     | opus                     |
  | nothing                                              | default: opus, app-domain: sonnet   | none     | sonnet                   |
  | nothing                                              | app-domain: sonnet, api/app-domain: haiku | none | haiku                   |
  | default=sonnet                                       | nothing                             | sonnet   | sonnet                   |
  | default=sonnet                                       | api/app-domain: opus                | sonnet   | sonnet                   |
  | default=sonnet,app-domain=opus                       | nothing                             | opus     | opus                     |
  | default=sonnet,app-domain=opus,api/app-domain=haiku  | nothing                             | haiku    | haiku                    |
  | api/app-domain=haiku,1=opus                          | default: sonnet                     | opus     | opus                     |
  | 2=opus                                               | default: sonnet                     | none     | sonnet                   |
  | web/app-domain=opus                                  | nothing                             | none     | the model of the session |

#### Scenario Outline: opening with the order `<order>` is `<outcome>`

- **GIVEN** a ready change whose phase 1 builds `api/app-domain` <!-- changeWhosePhaseOneBuildsApiCore -->
- **WHEN** phase 1 is opened with the order `<order>` <!-- phaseOneOpenedWithOrder -->
- **THEN** the opening is `<outcome>` <!-- orderedOpeningIs -->

##### Examples:

  | order              | outcome                              |
  | ------------------ | ------------------------------------ |
  | default=sonnet     | opened                               |
  | everything=sonnet  | refused, naming the key everything   |
  | default=           | opened, with no model answered       |
