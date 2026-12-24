## MODIFIED Requirements

### Requirement: unit-test-targets-core-file · unit tests target an existing file of the domain or the application

`@by:person`

Every file under `test/unit` other than a fixture of a module (`<module>/**/<x>.fixture.ts`, `shared` included) SHALL be at `test/unit/<module>/<path>.test.ts`, where `<path>` starts with `domain/` or `application/` and `src/<module>/<path>.ts` exists: a unit test names the one file of the core it proves, and moves with it. A fixture is a support file of the tests, never a test: it SHALL sit inside a module's folder of the root.

#### Scenario Outline: `<example>` breaks unit-test-targets-core-file

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                        |
  | ----------------------------- | --------------------------- |
  | test-without-target           | unit-test-targets-core-file |
  | test-outside-module-folder    | unit-test-targets-core-file |
  | test-of-infrastructure        | unit-test-targets-core-file |
  | fixture-outside-module-folder | unit-test-targets-core-file |
