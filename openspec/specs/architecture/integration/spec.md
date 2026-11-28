# Write the integration tests

## Purpose

Exercise each repository implementation over an in-memory adapter that implements the real adapter interface and uses its record schemas. The infrastructure workstream writes one Vitest file per repository implementation at `test/integration/<module>/<x>-repository.test.ts`. Run them with `factory gauge run integration`.

## Requirements

### Requirement: integration-test-targets-repository-implementation · integration tests target an existing repository implementation

`@by:person`

Every file under `test/integration` SHALL be at `test/integration/<module>/<x>-repository.test.ts`, and `src/<module>/infrastructure/repository-implementations/<x>.repository-implementation.ts` SHALL exist: the test proves the glue between interface and adapter interface, so it names the implementation it proves.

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

### Requirement: A reference module satisfies the integration rules

The reference module of the workstream that owns this layer, assembled from the `## reference` sections of its example files and of the workstreams it depends on, SHALL break no rule of that workstream.

#### Scenario: `reference` breaks no rule

- **GIVEN** the example `reference` <!-- referenceFolder -->
- **WHEN** every rule of the workstream is checked <!-- workstreamChecked -->
- **THEN** no file breaks any rule <!-- noBrokenFiles -->
