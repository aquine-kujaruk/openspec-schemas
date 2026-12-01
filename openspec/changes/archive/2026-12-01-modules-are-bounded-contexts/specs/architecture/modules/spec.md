## ADDED Requirements

### Requirement: module-name-is-not-a-layer · a module is never named after a layer

`@by:person`

No module SHALL be named `framework`, `domain`, `application` or `infrastructure`: those are the layers every module holds, and a module is named for its bounded context. `shared` stays the one reserved module that holds what two modules use.

#### Scenario Outline: `<example>` breaks module-name-is-not-a-layer

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                       |
  | ------------------------ | -------------------------- |
  | module-named-framework   | module-name-is-not-a-layer |
  | module-named-domain      | module-name-is-not-a-layer |
