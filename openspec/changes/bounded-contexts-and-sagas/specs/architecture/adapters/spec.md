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
