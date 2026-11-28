## MODIFIED Requirements

### Requirement: A workstream can be checked alone

`@by:person`

`factory check --workstream <workstream> [--module <module>]` SHALL evaluate the rules of the layers that workstream owns, its own whole-product rules and the checks of every workstream it depends on, transitively, and no other rule. When a module is given, it SHALL report only files of that module. When the workstream is unknown, it SHALL exit with status 2 and list the declared workstreams.

#### Scenario Outline: `<workstream>` evaluates `<rule>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `factory check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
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
- **WHEN** `factory check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** rule `<rule>` is not evaluated <!-- ruleNotEvaluated -->

##### Examples:

  | workstream     | rule                            |
  | -------------- | ------------------------------- |
  | app-domain     | repository-implements-interface |
  | infrastructure | use-case-is-class-with-execute  |
  | infrastructure | adapter-implements-interface          |
  | adapters       | repository-depends-on-adapter-interface       |

#### Scenario Outline: `<workstream>` checked on module `<module>`

- **WHEN** `factory check --workstream <workstream> --module <module>` runs <!-- workstreamCheckRunsOnModule -->
- **THEN** only files of module `<module>` are reported <!-- filesReportedOfModule -->

##### Examples:

  | workstream | module  |
  | ---------- | ------- |
  | app-domain | billing |

#### Scenario Outline: the unknown workstream `<workstream>`

- **WHEN** `factory check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** it exits with status `<status>` listing `<declared>` <!-- exitsListing -->

##### Examples:

  | workstream | status | declared                                                 |
  | ---------- | ------ | -------------------------------------------------------- |
  | nothing    | 2      | app-domain, infrastructure, adapters, modules            |

### Requirement: Every scaffold renders into a file its layer accepts

`@by:person`

A layer's examples MAY hold scaffolds, one per kind, in a section of their own. For every scaffold, this repository's tests SHALL render it with a sample name and module, and SHALL fail naming the scaffold when the rendered file is not at the path its layer's vocabulary gives that kind, or breaks a rule of its layer that reads that file alone.

#### Scenario Outline: the `<kind>` scaffold of `<layer>` renders `<path>`

- **GIVEN** the scaffold of kind `<kind>` in the examples of layer `<layer>` <!-- scaffoldOfKind -->
- **WHEN** it is rendered with name `<name>` in module `<module>` <!-- scaffoldRendered -->
- **THEN** the file `<path>` passes rule `<rule>` <!-- renderedFilePasses -->

##### Examples:

  | kind                 | layer          | name       | module  | path                                                               | rule                         |
  | -------------------- | -------------- | ---------- | ------- | ------------------------------------------------------------------ | ---------------------------- |
  | schema               | domain         | Invoice    | billing | src/billing/domain/schemas/invoice.schema.ts                       | domain-vocabulary            |
  | entity               | domain         | Invoice    | billing | src/billing/domain/entities/invoice.entity.ts                      | entity-validates-with-schema |
  | repository-interface | application    | Invoice    | billing | src/billing/application/repository-interfaces/invoice.repository-interface.ts | application-vocabulary |
  | adapter-interface    | infrastructure | Invoice    | billing | src/billing/infrastructure/adapter-interfaces/invoice.adapter-interface.ts                      | infrastructure-vocabulary    |
  | mutation             | framework      | PayInvoice | billing | src/billing/framework/mutations/pay-invoice.mutation.ts            | query-bridges-use-case       |

#### Scenario Outline: a `<kind>` scaffold that breaks `<rule>` fails the tests

- **GIVEN** the scaffold of kind `<kind>` in the examples of layer `<layer>` renders a file that breaks rule `<rule>` <!-- scaffoldBreaksRule -->
- **WHEN** this repository's tests run <!-- archTestRuns -->
- **THEN** it fails naming the `<kind>` scaffold of `<layer>` <!-- failsNamingScaffold -->

##### Examples:

  | kind   | layer  | rule                         |
  | ------ | ------ | ---------------------------- |
  | entity | domain | entity-validates-with-schema |

### Requirement: Whole-product checks belong to no workstream

`@by:person`

The checks that only make sense once every workstream's work is joined (`no-unused-files`, `no-unused-exports`, `duplication-below-threshold`) SHALL belong to no workstream: `factory check --workstream <workstream>` SHALL NOT evaluate them, whatever the workstream, and `factory check` with no workstream SHALL evaluate them after every workstream's rules. A core SHALL NOT list a workstream that owns no layer.

#### Scenario Outline: `<command>` evaluates `<rule>` `<evaluated>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `<command>` runs <!-- commandRuns -->
- **THEN** rule `<rule>` is evaluated `<evaluated>` <!-- ruleEvaluatedOrNot -->

##### Examples:

  | command                               | rule                        | evaluated |
  | ------------------------------------- | --------------------------- | --------- |
  | factory check --workstream modules    | no-unused-files             | no        |
  | factory check --workstream modules    | no-unused-exports           | no        |
  | factory check --workstream modules    | duplication-below-threshold | no        |
  | factory check                         | no-unused-files             | yes       |
  | factory check                         | no-unused-exports           | yes       |
  | factory check                         | duplication-below-threshold | yes       |

### Requirement: Whole-product checks see the same product the zones see

`@by:agent`

`no-unused-files`, `no-unused-exports` and `duplication-below-threshold` SHALL leave out every path the configuration lists under `ignore`, as the zones of the workstreams do, and `no-unused-files` and `no-unused-exports` SHALL count every test under the configured acceptance, unit and integration roots as reached. `no-unused-exports` SHALL report an exported value or type no other file imports, and SHALL treat the configured entry files as the product's public surface.

#### Scenario Outline: `<path>` is reported by `<rule>` as `<reported>`

- **GIVEN** the configuration ignores `<ignore>` <!-- configurationIgnores -->
- **AND** the unreached or duplicated file `<path>` <!-- unreachedFile -->
- **WHEN** `factory check` runs <!-- checkRuns -->
- **THEN** rule `<rule>` reports `<path>` as `<reported>` <!-- ruleReports -->

##### Examples:

  | ignore       | path                                          | rule                        | reported |
  | ------------ | --------------------------------------------- | --------------------------- | -------- |
  | tools/**     | tools/build.ts                                | no-unused-files             | no       |
  | tools/**     | tools/build.ts                                | no-unused-exports           | no       |
  | tools/**     | tools/build.ts                                | duplication-below-threshold | no       |
  | nothing      | tools/build.ts                                | no-unused-files             | yes      |
  | nothing      | test/unit/orders/domain/order.entity.test.ts  | no-unused-files             | no       |
