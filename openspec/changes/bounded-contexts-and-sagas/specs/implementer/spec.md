## MODIFIED Requirements

### Requirement: A workstream can be checked alone

`@by:person`

`factory line check --workstream <workstream> [--module <module>]` SHALL evaluate the rules of the layers that workstream owns, its own whole-product rules and the checks of every workstream it depends on, transitively, and no other rule. When a module is given, it SHALL report only files of that module. When the workstream is unknown, it SHALL exit with status 2 and list the declared workstreams.

#### Scenario Outline: `<workstream>` evaluates `<rule>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `factory line check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** rule `<rule>` is evaluated <!-- ruleEvaluated -->

##### Examples:

  | workstream     | rule                         |
  | -------------- | ---------------------------- |
  | app-domain     | entity-validates-with-schema |
  | infrastructure | repository-depends-on-adapter-interface    |
  | adapters       | adapter-implements-interface       |
  | modules        | modules-are-isolated         |
  | modules        | entity-validates-with-schema |

#### Scenario Outline: `<workstream>` leaves `<rule>` out

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `factory line check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** rule `<rule>` is not evaluated <!-- ruleNotEvaluated -->

##### Examples:

  | workstream     | rule                            |
  | -------------- | ------------------------------- |
  | app-domain     | repository-implements-interface |
  | infrastructure | use-case-is-class-with-execute  |
  | infrastructure | adapter-implements-interface          |
  | adapters       | repository-depends-on-adapter-interface       |

#### Scenario Outline: `<workstream>` checked on module `<module>`

- **WHEN** `factory line check --workstream <workstream> --module <module>` runs <!-- workstreamCheckRunsOnModule -->
- **THEN** only files of module `<module>` are reported <!-- filesReportedOfModule -->

##### Examples:

  | workstream | module  |
  | ---------- | ------- |
  | app-domain | billing |

#### Scenario Outline: the unknown workstream `<workstream>`

- **WHEN** `factory line check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** it exits with status `<status>` listing `<declared>` <!-- exitsListing -->

##### Examples:

  | workstream | status | declared                                                 |
  | ---------- | ------ | -------------------------------------------------------- |
  | nothing    | 2      | app-domain, infrastructure, adapters, modules            |

### Requirement: Acceptance tests are generated from the product specs

`@by:person`

For every product spec under the configured product specs root (`productSpecs`, by default `openspec/specs/<module>/<use-case>/spec.md`), `factory gauge make` SHALL do three things. It SHALL convert the spec to plain Gherkin, run feat2test into the configured acceptance root writing `<module>/<use-case>.feature.test.ts`, and keep `<module>/<use-case>.feature.steps.ts`. `factory gauge make --check` SHALL fail when a generated acceptance test is older than its spec.

#### Scenario Outline: the product spec `<spec>` generates `<tests>` tests

- **GIVEN** the product specs root `<root>` <!-- productSpecsRoot -->
- **AND** the product spec `<spec>` with `<tests>` Examples rows <!-- productSpecWithRows -->
- **WHEN** `factory gauge make` runs <!-- generateRuns -->
- **THEN** `<test>` holds `<tests>` tests <!-- generatedTestHolds -->
- **AND** the step adapter `<steps>` exists <!-- stepAdapterExists -->

##### Examples:

  | root                                | spec                                          | tests | test                                          | steps                                          |
  | ----------------------------------- | --------------------------------------------- | ----- | --------------------------------------------- | ---------------------------------------------- |
  | openspec/specs/*/*/spec.md          | openspec/specs/demo/do-thing/spec.md          | 2     | test/acceptance/demo/do-thing.feature.test.ts | test/acceptance/demo/do-thing.feature.steps.ts |
  | openspec/specs/examples/*/*/spec.md | openspec/specs/examples/demo/do-thing/spec.md | 2     | test/acceptance/demo/do-thing.feature.test.ts | test/acceptance/demo/do-thing.feature.steps.ts |

#### Scenario: a product spec changed after generation is stale

- **GIVEN** the product spec `openspec/specs/demo/do-thing/spec.md` was generated <!-- productSpecGenerated -->
- **AND** an Examples row is added to it <!-- examplesRowAdded -->
- **WHEN** `factory gauge make --check` runs <!-- generateCheckRuns -->
- **THEN** it exits non-zero <!-- exitsNonZero -->

### Requirement: The implementer prepares the configured roots before any workstream

`@by:agent`

The configuration SHALL name the roots the product lives in (`modules`, `acceptance`, `integration`, `unit`, `entry`), and `factory line prepare` SHALL create every configured root that does not exist. The implementer skill SHALL make prepare its first step, before seams and workstreams.

#### Scenario Outline: the missing root `<root>` is created from `<setting>`

- **GIVEN** the configuration sets `<setting>` to `<value>` <!-- configurationSets -->
- **AND** the directory `<root>` does not exist <!-- directoryMissing -->
- **WHEN** `factory line prepare` runs <!-- prepareRuns -->
- **THEN** the directory `<root>` exists <!-- directoryExists -->

##### Examples:

  | setting     | value            | root             |
  | ----------- | ---------------- | ---------------- |
  | modules     | src/*            | src              |
  | modules     | packages/*       | packages         |
  | acceptance  | test/acceptance  | test/acceptance  |
  | integration | test/integration | test/integration |
  | unit        | test/unit        | test/unit        |

### Requirement: Prepare lays the agreed base and touches nothing that exists

`@by:person`

When it creates the module root, `factory line prepare` SHALL lay the base the configuration declares (`base`, directories under the module root) or, without one, a `shared` module with `domain`, `application` and `infrastructure`. It SHALL touch no directory that exists, so running it twice changes nothing.

#### Scenario Outline: the module root `<root>` gets the base `<base>`

- **GIVEN** the configuration sets `modules` to `<value>` and `base` to `<base>` <!-- configurationSetsBase -->
- **AND** the directory `<root>` does not exist <!-- directoryMissing -->
- **WHEN** `factory line prepare` runs <!-- prepareRuns -->
- **THEN** the directories `<created>` exist under `<root>` <!-- directoriesExistUnder -->

##### Examples:

  | value      | base                     | root     | created                                             |
  | ---------- | ------------------------ | -------- | --------------------------------------------------- |
  | src/*      | default                  | src      | shared/domain, shared/application, shared/infrastructure |
  | modules/*  | shared/domain, core/lib  | modules  | shared/domain, core/lib                             |

#### Scenario Outline: an existing root `<root>` is left as it is

- **GIVEN** the directory `<root>` exists with the file `<file>` <!-- directoryExistsWith -->
- **WHEN** `factory line prepare` runs <!-- prepareRuns -->
- **THEN** `<root>` holds exactly `<file>` <!-- directoryHoldsExactly -->

##### Examples:

  | root | file         |
  | ---- | ------------ |
  | src  | src/main.ts  |

### Requirement: Module rules hold whatever the module root contains

`@by:person`

The rules that relate modules to one another (`modules-are-isolated`, `shared-imports-no-module`) SHALL be defined over the configured module root as patterns, not by enumerating the directories present when the implementer loads, so that `factory line check` reports the same rule ids with an empty root, with one module and with many.

#### Scenario Outline: the module rules exist with `<modules>` modules

- **GIVEN** the module root holds `<modules>` module directories <!-- moduleRootHolds -->
- **WHEN** the rule ids of the implementer are listed <!-- ruleIdsListed -->
- **THEN** the list includes `modules-are-isolated` and `shared-imports-no-module` <!-- listIncludesModuleRules -->

##### Examples:

  | modules |
  | ------- |
  | 0       |
  | 1       |
  | 3       |

### Requirement: Each product's specs and acceptance tests live under that product

`@by:person`

In a project with products, the product specs root of a product SHALL default to `openspec/specs/<product>/<module>/<use-case>/spec.md`, and `factory gauge make` SHALL write the acceptance tests of a product's specs into that product's acceptance root, never into another product's.

#### Scenario Outline: the spec `<spec>` of `<product>` generates `<test>`

- **GIVEN** the project declares the product `<product>` at `<root>` with the schema `<schema>` <!-- projectDeclaresProduct -->
- **AND** the product spec `<spec>` with `<tests>` Examples rows <!-- productSpecWithRows -->
- **WHEN** `factory gauge make` runs <!-- generateRuns -->
- **THEN** `<test>` holds `<tests>` tests <!-- generatedTestHolds -->

##### Examples:

  | product | root        | schema        | spec                                         | tests | test                                                      |
  | ------- | ----------- | ------------- | -------------------------------------------- | ----- | --------------------------------------------------------- |
  | api     | apps/api    | clean-backend | openspec/specs/api/orders/list/spec.md       | 2     | apps/api/test/acceptance/orders/list.feature.test.ts      |
  | worker  | apps/worker | clean-backend | openspec/specs/worker/billing/charge/spec.md | 1     | apps/worker/test/acceptance/billing/charge.feature.test.ts |

### Requirement: Checks run over each product alone

`@by:person`

`factory line check` SHALL run each product's rules over that product's folder with that product's schema, and a rule broken in one product SHALL fail only that product.

#### Scenario Outline: a rule broken in `<broken>` fails `<failing>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a file in the product `<broken>` breaks one of its rules <!-- productBreaksRule -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** the products that fail are `<failing>` <!-- failingProducts -->

##### Examples:

  | products    | broken | failing |
  | ----------- | ------ | ------- |
  | api, worker | api    | api     |
  | api, worker | worker | worker  |

### Requirement: Whole-product checks belong to no workstream

`@by:person`

The checks that only make sense once every workstream's work is joined (`no-unused-files`, `no-unused-exports`, `duplication-below-threshold`) SHALL belong to no workstream: `factory line check --workstream <workstream>` SHALL NOT evaluate them, whatever the workstream, and `factory line check` with no workstream SHALL evaluate them after every workstream's rules. A core SHALL NOT list a workstream that owns no layer.

#### Scenario Outline: `<command>` evaluates `<rule>` `<evaluated>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `<command>` runs <!-- commandRuns -->
- **THEN** rule `<rule>` is evaluated `<evaluated>` <!-- ruleEvaluatedOrNot -->

##### Examples:

  | command                               | rule                        | evaluated |
  | ------------------------------------- | --------------------------- | --------- |
  | factory line check --workstream modules    | no-unused-files             | no        |
  | factory line check --workstream modules    | no-unused-exports           | no        |
  | factory line check --workstream modules    | duplication-below-threshold | no        |
  | factory line check                         | no-unused-files             | yes       |
  | factory line check                         | no-unused-exports           | yes       |
  | factory line check                         | duplication-below-threshold | yes       |

### Requirement: The end-to-end tests of a web product run through the command

`@by:person`

`factory gauge run e2e [--report <file>]` SHALL run the product's end-to-end tests (`test/e2e/**/*.e2e.ts` by default, the configured `e2e` root otherwise) with the pinned end-to-end tool, its telemetry off, and SHALL exit with the tool's status: 0 when every test passes, 1 when a test fails, and 2 when the run could not start (configuration, infrastructure or an internal error), naming the cause. A product whose platform is not `web` SHALL have no end-to-end tests: the command SHALL exit 2 saying so.

#### Scenario Outline: on a `<platform>` product, the tool exiting `<tool>` makes `factory gauge run e2e` exit `<status>`

- **GIVEN** a product of platform `<platform>` with end-to-end tests <!-- productOfPlatformWithE2e -->
- **AND** the end-to-end tool exits with `<tool>` <!-- e2eToolExits -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** it exits with status `<status>` <!-- e2eCommandExit -->

##### Examples:

  | platform | tool | status |
  | -------- | ---- | ------ |
  | web      | 0    | 0      |
  | web      | 1    | 1      |
  | web      | 2    | 2      |
  | web      | 3    | 2      |
  | node     | 0    | 2      |

### Requirement: Whole-product checks see the same product the zones see

`@by:agent`

`no-unused-files`, `no-unused-exports` and `duplication-below-threshold` SHALL leave out every path the configuration lists under `ignore`, as the zones of the workstreams do, and `no-unused-files` and `no-unused-exports` SHALL count every test under the configured acceptance, unit and integration roots as reached. `no-unused-exports` SHALL report an exported value or type no other file imports, and SHALL treat the configured entry files as the product's public surface.

#### Scenario Outline: `<path>` is reported by `<rule>` as `<reported>`

- **GIVEN** the configuration ignores `<ignore>` <!-- configurationIgnores -->
- **AND** the unreached or duplicated file `<path>` <!-- unreachedFile -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** rule `<rule>` reports `<path>` as `<reported>` <!-- ruleReports -->

##### Examples:

  | ignore       | path                                          | rule                        | reported |
  | ------------ | --------------------------------------------- | --------------------------- | -------- |
  | tools/**     | tools/build.ts                                | no-unused-files             | no       |
  | tools/**     | tools/build.ts                                | no-unused-exports           | no       |
  | tools/**     | tools/build.ts                                | duplication-below-threshold | no       |
  | nothing      | tools/build.ts                                | no-unused-files             | yes      |
  | nothing      | test/unit/orders/domain/order.entity.test.ts  | no-unused-files             | no       |
