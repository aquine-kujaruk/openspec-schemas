## ADDED Requirements

### Requirement: adapter-is-a-class · an adapter is a class

`@by:person`

Every file in `infrastructure/adapters` SHALL export its adapter as a class, never as a function or an object of functions.

#### Scenario Outline: `<example>` breaks adapter-is-a-class

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | adapter-as-function | adapter-is-a-class |

## MODIFIED Requirements

### Requirement: adapter-imports-no-domain-schema · adapters import no domain schema

`@by:person`

A file in `infrastructure/adapters` SHALL NOT import a file of `domain/schemas`: the adapter speaks the resource's shape, and the adapter interface describes the external record, importing the domain schemas when both coincide.

#### Scenario Outline: `<example>` breaks adapter-imports-no-domain-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example               | rule                             |
  | --------------------- | -------------------------------- |
  | imports-domain-schema | adapter-imports-no-domain-schema |

### Requirement: infrastructure-imports-only-core · adapters import only infrastructure, application and domain

`@by:person`

A file in `infrastructure/adapters` SHALL import only infrastructure (adapter interfaces and shared adapters), application and domain files: never the entry.

#### Scenario Outline: `<example>` breaks infrastructure-imports-only-core

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule                             |
  | ----------------- | -------------------------------- |
  | imports-entry     | infrastructure-imports-only-core |

### Requirement: adapter-interface-paired · adapters implement every adapter interface

`@by:person`

Every file `infrastructure/adapter-interfaces/<name>.adapter-interface.ts` SHALL export `interface <Name>AdapterInterface`, and at least one file of the same module's `infrastructure/adapters` whose name ends with `<name>.adapter.ts` SHALL implement it: the adapter interface states the methods the system needs from a resource, in the system's own types, and each backend of that resource is an adapter behind it. An adapter interface that declares only another module's operation is not one: that operation reaches the module through a saga.

#### Scenario Outline: `<example>` breaks adapter-interface-paired

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | adapter-interface-without-adapter | adapter-interface-paired |
  | adapter-interface-exports-class | adapter-interface-paired |
  | adapter-interface-declares-port | adapter-interface-paired |
