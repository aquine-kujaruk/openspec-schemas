## ADDED Requirements

### Requirement: module-has-a-controller · a module with use cases is reached through a controller

`@by:person`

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
