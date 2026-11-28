# architecture/lambda Specification

## Purpose
Route API Gateway requests and domain events through AWS Lambda handlers into the clean core.

## Requirements

### Requirement: lambda-handler-exports-handler · a Lambda module's handler is its function's entry

`@by:person`

Every `framework/handlers/<module>.handler.ts` of a `clean-lambda` product SHALL export `handler(event)`, the function AWS Lambda invokes, which builds the shared router with the module's controllers and returns what the routed method returns.

#### Scenario Outline: `<example>` breaks lambda-handler-exports-handler

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | handler-default-export | lambda-handler-exports-handler |

### Requirement: lambda-routes-know-their-source · a Lambda route says whether it serves an API request or a domain event

`@by:person`

Every route of a `clean-lambda` product SHALL declare its source: an API Gateway route with its path and HTTP method, or a domain event route with the event class it serves.

#### Scenario Outline: `<example>` breaks lambda-routes-know-their-source

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | route-without-source | lambda-routes-know-their-source |
