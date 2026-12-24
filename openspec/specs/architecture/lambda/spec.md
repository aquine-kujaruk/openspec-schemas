# architecture/lambda Specification

## Purpose
Route API Gateway requests and domain events through AWS Lambda handlers into the clean core.

## Requirements

### Requirement: lambda-handler-exports-handler · a Lambda module's handler is its function's entry

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Every Lambda handler of a `clean-backend` product whose transports include `lambda` (`framework/handlers/<module>[.<function>].lambda.handler.ts`, or `framework/handlers/<module>.handler.ts` as a shorthand when `lambda` is the product's only transport) SHALL export `handler(event)`, the function AWS Lambda invokes, which builds the shared router with the module's controllers and returns what the routed method returns. A module MAY have one Lambda handler per function it deploys.

#### Scenario Outline: `<example>` breaks lambda-handler-exports-handler

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | handler-default-export | lambda-handler-exports-handler |

### Requirement: lambda-routes-know-their-source · a Lambda route says whether it serves an API request or a domain event

`@by:person` [`@origin:2026-12-01-clean-backend-transports`](https://github.com/aquine-kujaruk/openspec-schemas/issues/278)

Every Lambda route of a `clean-backend` product SHALL declare its source with the kind `api-gateway`, its path and HTTP method, or the kind `domain-event` and the event class it serves.

#### Scenario Outline: `<example>` breaks lambda-routes-know-their-source

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | route-without-source | lambda-routes-know-their-source |
