## MODIFIED Requirements

### Requirement: acceptance-test-targets-use-case · acceptance tests target an existing use case

`@by:person`

Every file under `test/acceptance` SHALL be `<module>/<x>.feature.steps.ts`, `<module>/<x>.feature.test.ts`, `<module>/repositories/in-memory-<name>.repository.ts` or a fixture of a module, `<module>/**/<x>.fixture.ts`, `shared` included. For every `<x>` of a steps or test file, the product spec `<module>/<x>` under the configured product specs root and `src/<module>/application/use-cases/<x>.use-case.ts` SHALL exist: spec, steps and use case are one behavior, and a hand-written test has no spec behind it. A fixture is a support file of the steps, never a test.

#### Scenario Outline: `<example>` breaks acceptance-test-targets-use-case

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                             |
  | ----------------------------- | -------------------------------- |
  | steps-without-use-case        | acceptance-test-targets-use-case |
  | steps-without-spec            | acceptance-test-targets-use-case |
  | hand-written-test             | acceptance-test-targets-use-case |
  | test-outside-module-folder    | acceptance-test-targets-use-case |
  | helper-outside-repositories   | acceptance-test-targets-use-case |
  | fixture-outside-module-folder | acceptance-test-targets-use-case |
