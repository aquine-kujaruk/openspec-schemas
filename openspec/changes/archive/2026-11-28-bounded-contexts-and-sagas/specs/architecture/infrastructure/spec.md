## ADDED Requirements

### Requirement: repository-parses-nothing · an adapter parses what it returns

`@by:person`

A class in `infrastructure/repository-implementations` SHALL call no record schema's `parse`: its adapters return records already parsed with the record schemas of their adapter interfaces, and what another module gives arrives through a saga as the use case's input.

#### Scenario Outline: `<example>` breaks repository-parses-nothing

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | repository-parses-adapter-output | repository-parses-nothing |

## MODIFIED Requirements

### Requirement: infrastructure-imports-only-core · infrastructure imports only application and domain

`@by:person`

A file in infrastructure outside `adapters` SHALL import only infrastructure files outside `adapters`, application and domain files: never the adapters or the entry. The adapter is injected through its adapter interface.

#### Scenario Outline: `<example>` breaks infrastructure-imports-only-core

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule                             |
  | ----------------- | -------------------------------- |
  | imports-entry     | infrastructure-imports-only-core |
  | imports-adapter   | infrastructure-imports-only-core |

### Requirement: infrastructure-vocabulary · infrastructure folders form a closed vocabulary

`@by:person`

Infrastructure SHALL contain only the folders `adapters`, `adapter-interfaces` and `repository-implementations`, plus the emergent folders the architecture configuration declares. Files in `adapter-interfaces` SHALL be named `*.adapter-interface.ts`, files in `repository-implementations` `*.repository-implementation.ts`, and files in an emergent folder with the suffix it declares; the adapters layer names the files of `adapters`.

#### Scenario Outline: `<example>` breaks infrastructure-vocabulary

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | folder-outside-vocabulary | infrastructure-vocabulary |
  | wrong-suffix | infrastructure-vocabulary |
  | emergent-wrong-suffix | infrastructure-vocabulary |

### Requirement: only-adapters-touch-environment · infrastructure adapters alone talk to the environment

`@by:person`

A file in `infrastructure/repository-implementations` or `infrastructure/adapter-interfaces` SHALL NOT use any global the configured platform provides: a repository composes adapters through their adapter interface, and the adapter is where the environment lives.

#### Scenario Outline: `<example>` breaks only-adapters-touch-environment

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | uses-platform-global | only-adapters-touch-environment |

### Requirement: repository-returns-records · infrastructure repositories return records, not domain objects

`@by:person`

A repository implementation SHALL return the records its adapter validated and SHALL NOT construct or import an entity, aggregate or value object; the use case hydrates them through the domain.

#### Scenario Outline: `<example>` breaks repository-returns-records

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | repository-builds-entity | repository-returns-records |
  | repository-imports-entity | repository-returns-records |

### Requirement: repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface

`@by:person`

Every constructor parameter of a class in `infrastructure/repository-implementations` SHALL be typed by an `<Name>AdapterInterface` interface, never by another module's operation, and the file SHALL import nothing from `infrastructure/adapters`: a repository is a pure function of its adapter interfaces, so a test replaces them with fakes.

#### Scenario Outline: `<example>` breaks repository-depends-on-adapter-interface

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | typed-by-adapter-class | repository-depends-on-adapter-interface |
  | imports-adapter-file | repository-depends-on-adapter-interface |
  | imports-adapter-with-extension | repository-depends-on-adapter-interface |
  | typed-by-port | repository-depends-on-adapter-interface |

## REMOVED Requirements

### Requirement: repository-parses-only-ports · an adapter parses what it returns

**Reason**: internal ports go away; modules talk through sagas (decision `modules-talk-through-sagas`).

**Migration**: `repository-parses-nothing`.
