## MODIFIED Requirements

### Requirement: integration-test-targets-repository-implementation · integration tests target an existing repository implementation

`@by:person`

Every file under `test/integration` other than an adapter's contract test (`*-adapter.test.ts`) or a fixture of a module (`<module>/**/<x>.fixture.ts`, `shared` included) SHALL be at `test/integration/<module>/<x>-repository.test.ts`, and `src/<module>/infrastructure/repository-implementations/<x>.repository-implementation.ts` SHALL exist: the test proves the glue between interface and adapter interface, so it names the implementation it proves. A fixture is a support file of the tests, never a test: it SHALL sit inside a module's folder of the root.

#### Scenario Outline: `<example>` breaks integration-test-targets-repository-implementation

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                           | rule                                             |
  | --------------------------------- | ------------------------------------------------ |
  | test-without-implementation       | integration-test-targets-repository-implementation |
  | test-outside-module-folder        | integration-test-targets-repository-implementation |
  | test-without-repository-suffix    | integration-test-targets-repository-implementation |
  | fixture-outside-module-folder     | integration-test-targets-repository-implementation |
