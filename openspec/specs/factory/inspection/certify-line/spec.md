# factory/inspection/certify-line Specification

## Purpose
Proving a whole product by what the commits of its history attest: every zone, what its workstreams prove over all of it and its whole-product checks, running only what changed, and, when asked, running everything again to uncover a commit that attests what does not pass.

## Requirements

### Requirement: A product is certified from what its history attests

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

`factory line certify [--check] [--prove] [--json] [--product <name>]` SHALL certify every zone of the product: each workstream in each module, what a workstream proves over the whole product, and the whole-product checks. It SHALL run only the zones that are not current. When every one it ran passes and the checkout holds nothing uncommitted, it SHALL attest them in one commit that holds no file and closes no phase; with files uncommitted it SHALL write no commit, the checkout SHALL remember them, and the command SHALL say that no commit attests them yet. With `--check` it SHALL run nothing and write nothing. It SHALL exit with status 0 only when every zone of the product is current, by a commit or by what the checkout remembers.

#### Scenario Outline: certifying a product where `<state>`, asked `<how>`, runs `<runs>` and exits `<status>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **AND** `<state>` <!-- attestedState -->
- **WHEN** the product is certified `<how>` <!-- productCertifiedHow -->
- **THEN** it runs `<runs>` <!-- certifyingRuns -->
- **AND** it exits with status `<status>` <!-- certifyExitStatus -->

##### Examples:

  | state                                         | how            | runs                                                                       | status |
  | --------------------------------------------- | -------------- | -------------------------------------------------------------------------- | ------ |
  | every zone is current                         | to certify     | nothing                                                                    | 0      |
  | a unit test of billing changed since          | to certify     | app-domain of billing and what is proved over the whole product            | 0      |
  | a unit test of billing changed since and fails | to certify    | app-domain of billing and what is proved over the whole product            | 1      |
  | a unit test of billing changed since          | only to check  | nothing                                                                    | 1      |

#### Scenario Outline: certifying a product whose unit test of billing changed, in a checkout that holds `<uncommitted>` uncommitted, leaves `<commit>` and exits `<status>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **AND** a unit test of billing changed since, and the checkout holds `<uncommitted>` uncommitted <!-- unitTestChangedAndUncommitted -->
- **WHEN** the product is certified <!-- productCertified -->
- **THEN** it leaves `<commit>` <!-- commitLeft -->
- **AND** it exits with status `<status>` <!-- certifyExitStatus -->

##### Examples:

  | uncommitted          | commit                                              | status |
  | -------------------- | --------------------------------------------------- | ------ |
  | nothing              | one commit with no file, naming what it ran         | 0      |
  | that unit test       | no new commit, the checkout remembering what it ran | 0      |

### Requirement: What is proved over the whole product is attested on its own

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

The end-to-end tests of a product SHALL be attested under the workstream of its framework, the rules that read every module under the workstream that declares them, and the whole-product checks under `whole`, each with no module. What decides them SHALL be every file of the product in place of the files of a zone. The commit that attests the end-to-end tests SHALL list each test that passed.

#### Scenario Outline: after `<event>`, `<subject>` of the product is `<state>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **WHEN** `<event>` happens <!-- eventHappens -->
- **THEN** `<subject>` of the product is `<state>` <!-- subjectIs -->

##### Examples:

  | event                                   | subject                   | state   |
  | --------------------------------------- | ------------------------- | ------- |
  | nothing                                 | the end-to-end tests      | current |
  | an edit of a domain file of billing     | the end-to-end tests      | stale   |
  | an edit of a domain file of billing     | the whole-product checks  | stale   |
  | an edit of a domain file of billing     | the rules across modules  | stale   |
  | an edit of a document outside a product | the end-to-end tests      | current |
  | a task ticked in the plan               | the whole-product checks  | current |

### Requirement: Proving a product runs everything and names what a commit attests and does not pass

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:agent -->

With `--prove`, the command SHALL ignore what the history attests and what the checkout remembers, run every check of every zone, write nothing, and exit with a non-zero status naming each zone that a commit attests as current and whose check fails. A zone that fails and is not current SHALL be reported as a failing check.

#### Scenario Outline: proving a product whose app-domain of billing is `<attested>` while its check `<check>` reports `<report>`

- **GIVEN** a certified product with the modules billing and orders, where the infrastructure of billing imports a domain file of billing and both modules import a file of shared <!-- certifiedProductOfTwoModules -->
- **AND** app-domain of billing is `<attested>` and its check `<check>` <!-- attestedAndCheck -->
- **WHEN** the product is proved <!-- productProved -->
- **THEN** it reports `<report>` <!-- provingReports -->
- **AND** it exits with status `<status>` <!-- certifyExitStatus -->

##### Examples:

  | attested                                | check  | report                                                        | status |
  | --------------------------------------- | ------ | ------------------------------------------------------------- | ------ |
  | current                                 | passes | nothing                                                       | 0      |
  | current, by a commit written by hand    | fails  | a commit that attests what does not pass: app-domain of billing | 1    |
  | stale                                   | fails  | a failing check of app-domain of billing                      | 1      |
