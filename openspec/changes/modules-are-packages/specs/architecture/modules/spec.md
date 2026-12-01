## MODIFIED Requirements

### Requirement: no-tests-in-src · src holds no test

`@by:person`

No file among a module's layers SHALL be named `*.test.ts` or `*.spec.ts`: testing lives in the test roots by kind. In a product whose modules are packages, those roots sit inside each module, under `<module>/test/<kind>/`, and a test there SHALL NOT break this rule; a test anywhere else under the modules root SHALL.

#### Scenario Outline: `<example>` breaks no-tests-in-src

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example         | rule            |
  | --------------- | --------------- |
  | test-inside-src | no-tests-in-src |
