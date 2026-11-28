# architecture/handlers Specification

## Purpose
Give backend modules one transport entry and a typed path from incoming requests to controller operations.

## Requirements

### Requirement: handler-enters-one-transport · a handler is a backend's entry for one transport

`@by:person`

Every file in a backend module's `framework/handlers` named `<module>.handler.ts` SHALL be the entry of one transport (a CLI command, an HTTP request, an event, a websocket message): it SHALL hand what arrives to the shared router with its module's controllers and its route table, and SHALL hold no business logic.

#### Scenario Outline: `<example>` breaks handler-enters-one-transport

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | handler-calls-use-case | handler-enters-one-transport |
  | handler-without-router | handler-enters-one-transport |

### Requirement: route-table-is-typed · a route names a controller and one of its static methods

`@by:person`

Every file `framework/handlers/<module>.routes.ts` SHALL export a table whose every route maps a source (a command, a path and a method, an event) to a controller class and `XController.method.name`, keeping what is configured apart from what arrives.

#### Scenario Outline: `<example>` breaks route-table-is-typed

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | route-names-method-by-string | route-table-is-typed |

### Requirement: controller-methods-are-static · a backend controller exposes static methods

`@by:person`

Every public method of a backend controller SHALL be static and the controller SHALL extend the shared `BaseController`, so a route can name it and the router can call it with what arrived.

#### Scenario Outline: `<example>` breaks controller-methods-are-static

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | instance-method-controller | controller-methods-are-static |
