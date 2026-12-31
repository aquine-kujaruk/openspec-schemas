# factory/inspection/certify-stage Specification

## Purpose
Proving once that the part of a product one phase builds passes its own checks, and saying so in the commit that closes the phase, so that neither a later phase, nor verification, nor another checkout runs again a test whose code has not changed.

## Requirements

### Requirement: A closing commit says what passed, and is written only by what ran it

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

`factory stage certify <change> [<phase>] [--check] [--json]` SHALL certify the zones of the phase with that number: its workstream in each module of the product it builds. For each zone that is not current it SHALL run the rules of that workstream alone over that module and the kinds of test the workstream declares. When all of them pass and the phase has no pending task, it SHALL write the closing commit of the phase, whose trailers name the change, the phase, each zone that passed in this checkout since a commit last attested it, run now or remembered, the release of the rules, the version of Node and the tree. A zone that is current SHALL run nothing, and a phase that has its closing commit, ran nothing and holds nothing uncommitted SHALL get no other commit. What the workstream proves over the whole product SHALL be run only once the phase has no pending task. With `--check` it SHALL run nothing and write nothing.

#### Scenario Outline: certifying the phase of `<workstream>` when `<state>` runs `<runs>` and leaves `<commit>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, neither using the other, whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters` and 4 `modules`, none with a pending task <!-- tickedChangeOfTwoModules -->
- **AND** `<state>` <!-- attestedState -->
- **WHEN** the phase of `<workstream>` is certified <!-- phaseCertified -->
- **THEN** it runs `<runs>` <!-- certifyingRuns -->
- **AND** it leaves `<commit>` <!-- commitLeft -->

##### Examples:

  | workstream     | state                                             | runs                                                                              | commit                                               |
  | -------------- | ------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------- |
  | app-domain     | no commit attests anything                        | the rules of app-domain and the acceptance and unit tests, in billing and orders  | the closing commit of phase 1, naming both modules   |
  | app-domain     | every zone is current and phase 1 has its commit  | nothing                                                                           | no new commit                                        |
  | app-domain     | a domain file of billing changed since its commit | the rules of app-domain and the acceptance and unit tests, in billing             | the closing commit of phase 1, naming billing        |
  | infrastructure | no commit attests anything                        | the rules of infrastructure and the integration tests, in billing and orders      | the closing commit of phase 2, naming both modules   |
  | infrastructure | an integration test of billing fails              | the rules of infrastructure and the integration tests, in billing and orders      | no new commit                                        |
  | adapters       | no commit attests anything                        | the rules of adapters, in billing and orders                                      | the closing commit of phase 3, naming both modules   |
  | app-domain     | no commit attests anything, and only a check asked | nothing                                                                          | no new commit                                        |

#### Scenario Outline: closing phase 1 in a checkout that holds `<uncommitted>` uncommitted leaves `<commit>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, neither using the other, whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters` and 4 `modules`, none with a pending task <!-- tickedChangeOfTwoModules -->
- **AND** the checkout holds `<uncommitted>` uncommitted, and the checks of phase 1 pass <!-- checkoutHoldsUncommitted -->
- **WHEN** the phase of `<workstream>` is certified <!-- phaseCertified -->
- **THEN** it leaves `<commit>` <!-- commitLeft -->

##### Examples:

  | workstream | uncommitted                               | commit                                              |
  | ---------- | ----------------------------------------- | --------------------------------------------------- |
  | app-domain | a domain file of billing                  | the closing commit of phase 1, holding that file    |
  | app-domain | nothing                                   | the closing commit of phase 1, with no file         |
  | app-domain | a screenshot outside every place          | no new commit, refused naming the screenshot        |

### Requirement: Before the close, the checkout remembers what passed

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

While the phase has a pending task, the command SHALL write no commit. The checkout SHALL remember, outside the repository, each zone that passed and the files it passed on, and SHALL run nothing again for a zone it remembers while git answers that what decides it is unchanged. Only that checkout SHALL trust what it remembers: a phase that waits, verification and another checkout SHALL count only what a commit attests.

#### Scenario Outline: certifying phase 1, which has a pending task, when `<state>` runs `<runs>` and leaves `<commit>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, neither using the other, whose phase 1 `app-domain` has a pending task <!-- changeWithPendingFirstPhase -->
- **AND** `<state>` <!-- attestedState -->
- **WHEN** the phase of `<workstream>` is certified <!-- phaseCertified -->
- **THEN** it runs `<runs>` <!-- certifyingRuns -->
- **AND** it leaves `<commit>` <!-- commitLeft -->

##### Examples:

  | workstream | state                                                               | runs                                                                             | commit        |
  | ---------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------- |
  | app-domain | no commit attests anything                                          | the rules of app-domain and the acceptance and unit tests, in billing and orders | no new commit |
  | app-domain | the checkout remembers both modules and nothing changed since       | nothing                                                                          | no new commit |
  | app-domain | the checkout remembers both modules and a domain file of billing changed since | the rules of app-domain and the acceptance and unit tests, in billing | no new commit |

#### Scenario Outline: closing phase 1 when the checkout remembers `<remembered>` runs `<runs>` and leaves the closing commit naming `<named>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, neither using the other, whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters` and 4 `modules`, none with a pending task <!-- tickedChangeOfTwoModules -->
- **AND** no commit attests anything and the checkout remembers `<remembered>` <!-- checkoutRemembers -->
- **WHEN** the phase of `<workstream>` is certified <!-- phaseCertified -->
- **THEN** it runs `<runs>` <!-- certifyingRuns -->
- **AND** its closing commit names `<named>` <!-- closingCommitNames -->

##### Examples:

  | workstream | remembered                                              | runs                                                                 | named        |
  | ---------- | ------------------------------------------------------- | -------------------------------------------------------------------- | ------------ |
  | app-domain | both modules, on files that did not change              | nothing                                                              | both modules |
  | app-domain | both modules, and a domain file of billing changed since | the rules of app-domain and the acceptance and unit tests, in billing | both modules |
  | app-domain | nothing                                                 | the rules of app-domain and the acceptance and unit tests, in billing and orders | both modules |

### Requirement: What a commit attests holds while git says that nothing that decides it changed

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

A zone SHALL be current only while a commit in the history of the checkout attests it and git answers that the paths that decide its result are the same in that commit and in the checkout: the files of the zone, every file of the product those reach through imports, directly or through others, the files that pin the release of the rules, the lockfile and the settings its tests run with. A file that was never added SHALL count as a change. A zone SHALL also be stale on another major version of Node than the one its commit names. It SHALL NOT change with a tick of the plan, with a later commit that touches none of those paths, with a file of another module the zone does not reach, or with the folder the checkout is in. An import that cannot be resolved SHALL fail the certification, naming the file.

#### Scenario Outline: after `<event>`, `<zone>` is `<state>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **WHEN** `<event>` happens <!-- eventHappens -->
- **THEN** the zone `<zone>` is `<state>` <!-- zoneIs -->

##### Examples:

  | event                                                    | zone                      | state   |
  | -------------------------------------------------------- | ------------------------- | ------- |
  | nothing                                                  | app-domain of billing     | current |
  | an edit of a domain file of billing                      | app-domain of billing     | stale   |
  | an edit of a domain file of billing                      | infrastructure of billing | stale   |
  | an edit of a domain file of billing                      | app-domain of orders      | current |
  | an edit of an integration test of billing                | app-domain of billing     | current |
  | an edit of the file of shared both modules import        | app-domain of orders      | stale   |
  | a new domain file of billing that was never added        | app-domain of billing     | stale   |
  | a new version of a package in the lockfile               | app-domain of orders      | stale   |
  | the installation of another release of the rules         | app-domain of orders      | stale   |
  | a start on another major version of Node                 | app-domain of orders      | stale   |
  | a task ticked in the plan                                | app-domain of billing     | current |
  | a later commit that changes a document outside a product | app-domain of billing     | current |
  | a checkout of the same commits in another folder         | app-domain of billing     | current |

### Requirement: A commit attests only on the tree it names

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

A commit SHALL attest what its trailers say only while the tree it names is the tree of that commit. A commit merged with its history intact SHALL go on attesting. A commit that was amended, rebased, copied onto another commit or squashed with others SHALL attest nothing.

#### Scenario Outline: the closing commit of app-domain, once `<treated>`, attests `<attests>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **WHEN** the closing commit of app-domain is `<treated>` <!-- closingCommitTreated -->
- **THEN** that commit attests `<attests>` <!-- commitAttests -->

##### Examples:

  | treated                                          | attests   |
  | ------------------------------------------------ | --------- |
  | left as it was written                           | its zones |
  | merged into another branch with a merge commit   | its zones |
  | amended with one more file                       | nothing   |
  | rebased onto a commit that changed a document    | nothing   |
  | squashed with the commit after it                | nothing   |

### Requirement: A phase is closed by its closing commit, and certified while that commit holds

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

A phase SHALL be closed exactly when none of its tasks is pending and the history holds its closing commit, and certified exactly when it is closed and a commit attests every zone of it as current. The answer SHALL say, for each phase, whether it is closed and whether it is certified, its closing commit, and for each zone its state, the commit that attests it, which part of what decides it moved and the phase that builds it. For a phase that waits for others it SHALL list what those phases lack and SHALL run none of it; while a phase with no pending task lacks one of them, it SHALL run nothing of its own. The command SHALL exit with status 0 only when what was asked is certified. With `--json` the answer SHALL be one object.

#### Scenario Outline: with the tasks of phase 1 `<tasks>` and its zones `<attested>`, asking only to check answers `<answer>` and exits `<status>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters` and 4 `modules` <!-- changeOfTwoModules -->
- **AND** the tasks of phase 1 are `<tasks>` and its zones are `<attested>` <!-- phaseTasksAndAttested -->
- **WHEN** phase 1 is asked only to be checked <!-- phaseCheckedOnly -->
- **THEN** the answer is `<answer>` <!-- certificationAnswers -->
- **AND** it exits with status `<status>` <!-- certifyExitStatus -->

##### Examples:

  | tasks       | attested                                 | answer                                                        | status |
  | ----------- | ---------------------------------------- | ------------------------------------------------------------- | ------ |
  | all ticked  | current by its closing commit            | closed and certified                                          | 0      |
  | all ticked  | stale in billing since its closing commit | closed, not certified, naming app-domain of billing and files | 1      |
  | all ticked  | attested by no commit                    | not closed                                                    | 1      |
  | all ticked  | remembered only by the checkout          | not closed                                                    | 1      |
  | one pending | current by its closing commit            | not closed                                                    | 1      |

#### Scenario Outline: certifying phase 4, which waits for the others, while `<lacking>` reports `<demands>` and runs `<runs>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, neither using the other, whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters` and 4 `modules`, none with a pending task <!-- tickedChangeOfTwoModules -->
- **AND** `<lacking>` <!-- otherPhasesLack -->
- **WHEN** the phase of `<workstream>` is certified <!-- phaseCertified -->
- **THEN** it reports as demanded `<demands>` <!-- certifyingDemands -->
- **AND** it runs `<runs>` <!-- certifyingRuns -->

##### Examples:

  | workstream | lacking                                                    | demands                                  | runs                                                    |
  | ---------- | ---------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------- |
  | modules    | every other phase is certified                             | nothing                                  | the rules across modules and the whole-product checks   |
  | modules    | infrastructure of billing is stale since its closing commit | infrastructure of billing, of phase 2    | nothing                                                 |
  | modules    | phase 2 has no closing commit                              | infrastructure of both modules, of phase 2 | nothing                                               |

### Requirement: The close of a phase is marked on its issue

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

In a project that keeps its changes in GitHub, writing the closing commit of a phase SHALL put the label `closed` on the issue of that phase and take `building` off it. When GitHub does not answer, the commit SHALL stand and the command SHALL say that the mark was not written. In a project that keeps its changes in the folder it SHALL mark nothing.

#### Scenario Outline: closing phase 1 with its changes in `<place>` and GitHub `<answering>` leaves its issue marked `<left>` and the commit `<commit>`

- **GIVEN** a change of a `clean-backend` product with the modules billing and orders, neither using the other, whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters` and 4 `modules`, none with a pending task <!-- tickedChangeOfTwoModules -->
- **AND** the project keeps its changes in `<place>`, GitHub is `<answering>` and the issue of phase 1 is marked `building` <!-- changesPlaceGithubAndBuildingMark -->
- **WHEN** the phase of `<workstream>` is certified <!-- phaseCertified -->
- **THEN** the issue of phase 1 is left marked `<left>` <!-- phaseOneIssueLeft -->
- **AND** it leaves `<commit>` <!-- commitLeft -->

##### Examples:

  | workstream | place      | answering     | left     | commit                                             |
  | ---------- | ---------- | ------------- | -------- | -------------------------------------------------- |
  | app-domain | GitHub     | answering     | closed   | the closing commit of phase 1, naming both modules |
  | app-domain | GitHub     | not answering | building | the closing commit of phase 1, naming both modules |
  | app-domain | the folder | answering     | building | the closing commit of phase 1, naming both modules |

### Requirement: Certifying a change also covers what none of its phases builds

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

With no phase named, `factory stage certify <change>` SHALL certify every phase of the change that has no pending task and, for each product whose phases are all closed, the zones of that product no phase of the change builds: the workstreams the change has no phase for, the end-to-end tests when it has no phase of the framework, and the whole-product checks when no phase waits for every other one. It SHALL attest what it ran of those in one commit that closes no phase.

#### Scenario Outline: certifying a change whose only phase is `app-domain`, after it edited a domain file of billing, runs `<zone>`: `<run>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **AND** a change of that product with no pending task, whose only phase is `app-domain`, edited a domain file of billing <!-- oneTickedPhaseEdited -->
- **WHEN** the change is certified <!-- changeCertified -->
- **THEN** `<zone>` is run: `<run>` <!-- zoneIsRun -->

##### Examples:

  | zone                          | run |
  | ----------------------------- | --- |
  | app-domain of billing         | yes |
  | app-domain of orders          | no  |
  | infrastructure of billing     | yes |
  | infrastructure of orders      | no  |
  | the end-to-end tests          | yes |
  | the whole-product checks      | yes |

### Requirement: A certification is refused for what is no phase

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

The certification of a change the checkout does not hold, or of a number the plan does not have, other than 0 in a change whose phases read each other, SHALL be refused with status 2, naming what is missing.

#### Scenario Outline: certifying phase `<phase>` of `<change>` is `<outcome>`

- **GIVEN** a checkout that holds the change `add-orders`, of two phases <!-- checkoutHoldsTwoPhaseChange -->
- **WHEN** phase `<phase>` of `<change>` is certified <!-- certifyPhaseOf -->
- **THEN** the certification is `<outcome>` <!-- certificationOutcome -->

##### Examples:

  | change      | phase | outcome                          |
  | ----------- | ----- | -------------------------------- |
  | add-orders  | 1     | answered                         |
  | add-orders  | 5     | refused: the plan has no phase 5 |
  | add-refunds | 1     | refused, naming add-refunds      |

### Requirement: The seams are closed by a commit that attests no zone

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

`factory stage certify <change> 0` SHALL, for a change whose phases read each other, write the closing commit of phase 0 in the checkout where it is asked: it SHALL hold whatever that checkout had not committed and the commit guard admits, SHALL name the change and phase 0, and SHALL attest no zone, since the seams have no task and no check of their own. It SHALL write no second one while that checkout holds nothing uncommitted. The certification of a change whose phases read each other SHALL answer phase 0 with its closing commit, closed and certified exactly when the history holds it.

#### Scenario Outline: certifying phase 0 of a change whose phases read `<reads>`, in a checkout that holds `<uncommitted>`, leaves `<commit>`

- **GIVEN** a change `add-orders` of two phases that read `<reads>` of each other <!-- changeWhosePhasesReadEachOther -->
- **AND** the checkout holds `<uncommitted>` uncommitted <!-- seamsCheckoutHolds -->
- **WHEN** phase 0 of `add-orders` is certified <!-- seamsCertified -->
- **THEN** it leaves `<commit>` <!-- commitLeft -->

##### Examples:

  | reads        | uncommitted                         | commit                                               |
  | ------------ | ----------------------------------- | ---------------------------------------------------- |
  | two sections | two files of signatures             | the closing commit of phase 0, attesting no zone     |
  | two sections | nothing, with phase 0 closed before | no new commit                                        |
  | two sections | a screenshot outside every place    | no new commit, refused naming the screenshot         |
  | nothing      | nothing                             | no new commit, refused: the change has no seams      |
