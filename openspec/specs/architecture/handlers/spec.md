# architecture/handlers Specification

## Purpose
Give backend modules one transport entry and a typed path from incoming requests to controller operations.

## Requirements

### Requirement: handler-enters-one-transport · a handler is a backend's entry for one transport

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Every file in a backend module's `framework/handlers` whose name ends in `.handler.ts` SHALL be the entry of one transport the product declares (an HTTP request, a CLI command, an MCP tool call, a Lambda event): it SHALL hand what arrives to the shared router with its module's controllers and its route table, and SHALL hold no business logic. Each handler is named `<module>[.<name>].<transport>.handler.ts` for a transport the product lists; a product with exactly one transport MAY name its single handler `<module>.handler.ts` as a shorthand, and a module MAY have as many handlers as its runtime requires, each entering one transport.

#### Scenario Outline: `<example>` breaks handler-enters-one-transport

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                         |
  | ----------------------------- | ---------------------------- |
  | handler-calls-use-case        | handler-enters-one-transport |
  | handler-without-router        | handler-enters-one-transport |
  | handler-without-its-transport | handler-enters-one-transport |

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

### Requirement: transport-translates-results · one file turns results into the transport's answer

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Each transport a product declares SHALL have exactly one file, `shared/framework/router/<transport>.ts`, that builds the request a controller receives from what the transport gives and turns the `ControllerResult` it returns into the transport's answer: for `cli` the lines on standard output and error and an exit code per failure kind, for `http` a response with a status per failure kind, for `mcp` a tool result whose `isError` is set when the result carries a failure, for `lambda` the Lambda response with its status. No other file SHALL map a failure kind to an exit code, a status or an error flag.

#### Scenario Outline: `<example>` breaks transport-translates-results

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                         |
  | -------------------------- | ---------------------------- |
  | handler-maps-exit-code     | transport-translates-results |
  | controller-maps-status     | transport-translates-results |
  | mcp-handler-sets-is-error  | transport-translates-results |

### Requirement: route-knows-its-transport · a route says which transport reaches it

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Every route in a module's `framework/handlers/<module>.routes.ts` SHALL declare by its source's `kind` the transport that reaches it, and that transport SHALL be one the product lists under `transports` in `factory.config.ts`: `http` with a method and a path, `cli` with a command, `mcp` with a tool name, or for `lambda` either `api-gateway` or `domain-event`. One table SHALL hold every transport's routes for its module, so the same controller method can be reached from several transports. In a product with one transport, a route MAY omit its kind.

#### Scenario Outline: `<example>` breaks route-knows-its-transport

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                         | rule                      |
  | ------------------------------- | ------------------------- |
  | route-without-transport         | route-knows-its-transport |
  | route-with-undeclared-transport | route-knows-its-transport |

### Requirement: http-handler-exports-an-app · an HTTP handler exports an app the tests can call

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Every HTTP handler of a `clean-backend` product SHALL export the application the transport serves (`app`, a Hono application built from the module's routes), and SHALL NOT start a server: only the product's entry SHALL serve it, so a test can call `app.fetch(new Request(...))` under Node without opening a port.

#### Scenario Outline: `<example>` breaks http-handler-exports-an-app

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                        |
  | ------------------------- | --------------------------- |
  | http-handler-serves       | http-handler-exports-an-app |
  | http-handler-without-app  | http-handler-exports-an-app |

### Requirement: e2e-test-knows-only-the-call · an end-to-end test of a backend imports nothing from the product

`@by:person` [`@origin:2026-12-24-e2e-proves-the-server`](https://github.com/aquine-kujaruk/openspec-schemas/issues/369)

Every file under an end-to-end root of a `clean-backend` product, a test (`*.e2e.ts`) or a fixture (`*.fixture.ts`), SHALL import only packages and the fixtures of an end-to-end root. A relative import that resolves outside every end-to-end root SHALL break the rule, so the test knows how the product is called and never its source.

#### Scenario Outline: `<example>` breaks e2e-test-knows-only-the-call

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                         | rule                         |
  | ------------------------------- | ---------------------------- |
  | e2e-test-imports-a-handler      | e2e-test-knows-only-the-call |
  | e2e-fixture-imports-the-product | e2e-test-knows-only-the-call |
