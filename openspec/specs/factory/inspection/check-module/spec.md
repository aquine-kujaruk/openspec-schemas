# factory/inspection/check-module Specification

## Purpose
Checking one module of a product as its own package: its architecture rules and its tests, and nothing from the other modules, so a cached check of a module that did not change stays valid.

## Requirements

### Requirement: A module check runs the module's rules and tests

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

`factory module check <module> [--workstream <id>] [--product <name>]` SHALL check each workstream of the product in that module, or only the one named: the rules of that workstream alone over the module's files and the kinds of test it declares for a module. A workstream whose rules read every module SHALL be checked over the files of that module alone. It SHALL run nothing for a workstream whose result is kept, by a commit that attests it or by what the checkout remembers, while git answers that what decides it is unchanged, and SHALL say that its result was kept. It SHALL write no commit: the checkout remembers each workstream that passes. It SHALL exit with a non-zero status naming what failed when any rule or test fails, and SHALL report nothing that belongs to another module of the product. A workstream the product does not have SHALL exit with status 2, listing the workstreams.

#### Scenario Outline: checking `<checked>` when `<broken>` reports `<outcome>`

- **GIVEN** a product with module packages whose modules are billing and orders <!-- productWithTwoModules -->
- **AND** `<broken>` <!-- somethingBroken -->
- **WHEN** the module `<checked>` is checked <!-- moduleChecked -->
- **THEN** the module check `<outcome>` <!-- moduleCheckOutcome -->

##### Examples:

  | checked | broken                         | outcome                       |
  | billing | a rule is broken in billing    | fails naming the billing file |
  | billing | a unit test of billing fails   | fails naming the billing test |
  | billing | a rule is broken in orders     | passes                        |
  | billing | a unit test of orders fails    | passes                        |
  | billing | nothing is broken              | passes                        |

#### Scenario Outline: checking billing for the workstream `<workstream>` runs `<runs>` and exits `<status>`

- **GIVEN** a product with module packages whose modules are billing and orders <!-- productWithTwoModules -->
- **WHEN** the module billing is checked for the workstream `<workstream>` <!-- moduleCheckedFor -->
- **THEN** it runs `<runs>` <!-- moduleCheckRuns -->
- **AND** it exits with status `<status>` <!-- moduleCheckExitStatus -->

##### Examples:

  | workstream     | runs                                                        | status |
  | -------------- | ----------------------------------------------------------- | ------ |
  | none           | the rules and the tests of every workstream                 | 0      |
  | app-domain     | the rules of app-domain and the acceptance and unit tests   | 0      |
  | infrastructure | the rules of infrastructure and the integration tests       | 0      |
  | adapters       | the rules of adapters and no test                           | 0      |
  | modules        | the rules of modules and no test                            | 0      |
  | billing-team   | nothing                                                     | 2      |

#### Scenario Outline: checking billing again after `<event>` runs `<runs>`

- **GIVEN** a product with module packages whose modules are billing and orders <!-- productWithTwoModules -->
- **AND** the check of billing has passed <!-- moduleCheckPassed -->
- **WHEN** the check of billing is asked for again after `<event>` <!-- moduleCheckedAfter -->
- **THEN** it runs `<runs>` <!-- moduleCheckRuns -->

##### Examples:

  | event                                                | runs                                                       |
  | ---------------------------------------------------- | ---------------------------------------------------------- |
  | nothing                                              | nothing: every result was kept                             |
  | an edit of a unit test of billing                    | the rules of app-domain and the acceptance and unit tests and the rules of modules |
  | an edit of an integration test of billing            | the rules of infrastructure and the integration tests and the rules of modules |
  | an edit of a source of orders billing does not import | nothing: every result was kept                            |
  | a later commit that changes only a source of orders  | nothing: every result was kept                             |
  | a start in a new clone, where no commit attests it   | the rules and the tests of every workstream                |

### Requirement: A test belongs in its module's test folder

`@by:person` [`@origin:2026-12-01-modules-are-packages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/295)

In a product with module packages, a test SHALL live under its module's `test/<kind>/` folder. A module check SHALL accept a test there and SHALL report a test placed among the module's layers as breaking `no-tests-in-src`.

#### Scenario Outline: a unit test at `<path>` makes the module check `<outcome>`

- **GIVEN** a product with module packages whose modules are billing and orders <!-- productWithTwoModules -->
- **AND** a passing unit test at `<path>` <!-- unitTestAt -->
- **WHEN** the module `<checked>` is checked <!-- moduleChecked -->
- **THEN** the module check `<outcome>` <!-- moduleCheckOutcome -->

##### Examples:

  | checked | path                                                                   | outcome                         |
  | ------- | ---------------------------------------------------------------------- | ------------------------------- |
  | billing | apps/api/src/billing/test/unit/domain/entities/invoice.entity.test.ts  | passes                          |
  | billing | apps/api/src/billing/domain/entities/invoice.entity.test.ts            | fails naming no-tests-in-src    |

### Requirement: An unknown module is refused

`@by:agent` [`@origin:2026-12-01-modules-are-packages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/295)

`factory module check` SHALL exit with status 2 and list the product's modules when it names no module or a module the product does not have.

#### Scenario Outline: checking the missing module `<checked>` exits `<status>` listing `<modules>`

- **GIVEN** a product with module packages whose modules are billing and orders <!-- productWithTwoModules -->
- **WHEN** the module `<checked>` is checked <!-- moduleChecked -->
- **THEN** it exits with status `<status>` listing `<modules>` <!-- exitsListingModules -->

##### Examples:

  | checked | status | modules                 |
  | ------- | ------ | ----------------------- |
  | ledger | 2      | billing, orders, shared |
