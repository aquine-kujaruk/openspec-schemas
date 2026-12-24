# architecture/controllers Specification

## Purpose
The optional delivery layer of a backend: one controller per module in `framework/controllers`, which composes its use cases and translates what a transport brings (arguments, a hook payload, standard input) into a call to the core, and its result into output and an exit status. A backend without controllers breaks none of these rules.

Every rule is verified against the cases in `schemas/<schema>/workstreams/<workstream>/<layer>.examples.md`: under each rule, one case per way of breaking it, and a `reference` section. What the tools report on each case, file by file with the tools that reported it, is recorded in the case's `expect` block by `factory expect`, and every case is compared with that record. A case prefixed `todo.` is a known gap that the rule does not catch yet. The reference sections of the workstream and of the workstreams it depends on together form a correct module that breaks no rule of that workstream.

## Requirements

### Requirement: controllers-vocabulary · a module's framework holds controllers and sagas

`@by:person`

Every file under a module's `framework` folder SHALL sit in `framework/controllers` and be named `<name>.controller.ts`, or sit in `framework/sagas` and be named `<name>.saga.ts`.

#### Scenario Outline: `<example>` breaks controllers-vocabulary

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | file-outside-controllers | controllers-vocabulary |
  | saga-outside-sagas | controllers-vocabulary |

### Requirement: cli-commands-are-noun-verb · a CLI command names its resource, then the verb

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Every route whose source is a CLI command, in a `clean-backend` product whose transports include `cli`, SHALL name a resource followed by a verb (`work-order validate`, `write authorize`), the order the Command Line Interface Guidelines recommend for subcommands; a flat verb (`validate`) SHALL NOT be a command. A route of any other transport (an HTTP path, an MCP tool, a Lambda source) SHALL NOT be judged by this rule.

#### Scenario Outline: `<example>` breaks cli-commands-are-noun-verb

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | flat-verb-command | cli-commands-are-noun-verb |

### Requirement: controller-composes-its-module · a controller builds its module and reaches no other module

`@by:person`

A controller SHALL build its module's adapters, repository implementations and use cases, and SHALL reach the core only through those use cases or a saga of its module. It SHALL import nothing from another module: what another module gives arrives through a saga.

#### Scenario Outline: `<example>` breaks controller-composes-its-module

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | controller-imports-other-module | controller-composes-its-module |
  | controller-delegates-composition | controller-composes-its-module |

### Requirement: controller-method-per-use-case · a controller exposes one public method per use case

`@by:person`

Every public method of a controller SHALL call exactly one use case or saga, and every use case of the module SHALL be called by one public method of its controller. Reading a hook payload, routing a command and mounting a route live once in shared, not in each controller.

#### Scenario Outline: `<example>` breaks controller-method-per-use-case

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | two-methods-one-use-case | controller-method-per-use-case |
  | use-case-without-method | controller-method-per-use-case |

### Requirement: saga-orchestrates-use-cases · a saga orchestrates use cases and touches no resource

`@by:person`

Every file in a module's `framework/sagas` SHALL be named `<name>.saga.ts` and export a class `<Name>Saga`. A saga SHALL call use cases, those of its module and those of other modules it receives through its constructor, and SHALL import no adapter, repository implementation or file of another module. A saga belongs to the backend framework; its engine is the one the project chose when it started.

#### Scenario Outline: `<example>` breaks saga-orchestrates-use-cases

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | saga-imports-adapter | saga-orchestrates-use-cases |
  | saga-imports-other-module | saga-orchestrates-use-cases |

### Requirement: controller-returns-a-result · a controller returns data and never speaks the transport

`@by:person` [`@origin:2026-11-30-controllers-only-translate`](https://github.com/aquine-kujaruk/openspec-schemas/issues/242)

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

`@by:person` [`@origin:2026-11-30-controllers-only-translate`](https://github.com/aquine-kujaruk/openspec-schemas/issues/242)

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

`@by:person` [`@origin:2026-11-30-controllers-only-translate`](https://github.com/aquine-kujaruk/openspec-schemas/issues/242)

Every `<name>.json` file in a module's framework SHALL have a sibling `<name>.schema.ts` whose Zod schema validates the configuration on load.

#### Scenario Outline: `<example>` breaks framework-json-has-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                      |
  | ----------------------------- | ------------------------- |
  | framework-json-without-schema | framework-json-has-schema |

### Requirement: module-has-a-controller · a module with use cases is reached through a controller

`@by:person` [`@origin:2026-12-01-modules-are-bounded-contexts`](https://github.com/aquine-kujaruk/openspec-schemas/issues/291)

Every module other than `shared` that holds a use case under `application/use-cases` SHALL hold a controller under `framework/controllers`, so that the rules on controllers judge it. A module whose use cases no controller exposes breaks the rule in each of its use-case files.

#### Scenario Outline: `<example>` breaks module-has-a-controller

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                    |
  | -------------------------- | ----------------------- |
  | use-cases-without-framework | module-has-a-controller |
  | framework-without-controller | module-has-a-controller |
