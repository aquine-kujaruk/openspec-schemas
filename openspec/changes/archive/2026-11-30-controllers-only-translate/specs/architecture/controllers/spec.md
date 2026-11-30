## ADDED Requirements

### Requirement: controller-returns-a-result · a controller returns data and never speaks the transport

`@by:person`

A controller method SHALL return a `ControllerResult`: the data its use case or saga produced, the lines to show, and, when it failed, the kind of failure. A controller SHALL NOT write to a terminal, a stream or a response, SHALL NOT return an exit code or a status, and SHALL NOT read the process's arguments, input, working directory or environment: it receives them in its request.

#### Scenario Outline: `<example>` breaks controller-returns-a-result

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                        |
  | ----------------------------- | --------------------------- |
  | controller-writes-terminal    | controller-returns-a-result |
  | controller-returns-exit-code  | controller-returns-a-result |
  | controller-reads-environment  | controller-returns-a-result |

### Requirement: controller-holds-no-wiring · a controller composes its module directly

`@by:person`

A controller file SHALL declare no ports type, no module-level mutable variable and no `configure…` function: it builds its adapters, repositories, use cases and sagas from their classes, as the reference controller does. What every controller needs the same way lives in `BaseController`.

#### Scenario Outline: `<example>` breaks controller-holds-no-wiring

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                       |
  | -------------------------- | -------------------------- |
  | controller-declares-ports  | controller-holds-no-wiring |
  | controller-mutable-wiring  | controller-holds-no-wiring |

### Requirement: framework-json-has-schema · framework JSON is validated on load

`@by:person`

Every `<name>.json` file in a module's framework SHALL have a sibling `<name>.schema.ts` whose Zod schema validates the configuration on load.

#### Scenario Outline: `<example>` breaks framework-json-has-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                      |
  | ----------------------------- | ------------------------- |
  | framework-json-without-schema | framework-json-has-schema |
