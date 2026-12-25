# Write the integration tests

## Purpose

Exercise each repository implementation over an in-memory adapter that implements the real adapter interface and uses its record schemas. The infrastructure workstream writes one Vitest file per repository implementation at `test/integration/<module>/<x>-repository.test.ts`. Run them with `factory gauge run integration`.

## Requirements

### Requirement: integration-test-targets-repository-implementation · integration tests target an existing repository implementation

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

Every file under `test/integration` other than an adapter's contract test (`*-adapter.test.ts`), an in-memory adapter (`<module>/adapters/in-memory-<name>.adapter.ts`) or a fixture of a module (`<module>/**/<x>.fixture.ts`, `shared` included) SHALL be at `test/integration/<module>/<x>-repository.test.ts`, and `src/<module>/infrastructure/repository-implementations/<x>.repository-implementation.ts` SHALL exist: the test proves the glue between interface and adapter interface, so it names the implementation it proves. A fixture is a support file of the tests, never a test: it SHALL sit inside a module's folder of the root.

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

### Requirement: A reference module satisfies the integration rules

The reference module of the workstream that owns this layer, assembled from the `## reference` sections of its example files and of the workstreams it depends on, SHALL break no rule of that workstream.

#### Scenario: `reference` breaks no rule

- **GIVEN** the example `reference` <!-- referenceFolder -->
- **WHEN** every rule of the workstream is checked <!-- workstreamChecked -->
- **THEN** no file breaks any rule <!-- noBrokenFiles -->

### Requirement: contract-test-targets-adapter · contract tests target an existing adapter

`@by:agent` [`@origin:2026-12-06-clean-react-pages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/329)

Every file under `test/integration` named `*-adapter.test.ts` SHALL be at `test/integration/<module>/<x>-adapter.test.ts`, and `src/<module>/infrastructure/adapters/<x>.adapter.ts` SHALL exist: the contract test proves that adapter against the real system, so it names the adapter it proves.

#### Scenario Outline: `<example>` breaks contract-test-targets-adapter

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                              | rule                          |
  | ------------------------------------ | ----------------------------- |
  | contract-test-without-adapter        | contract-test-targets-adapter |
  | contract-test-outside-module-folder  | contract-test-targets-adapter |

### Requirement: integration-adapter-is-an-adapter · an in-memory adapter of the integration tests is one of its module

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

Every file in `test/integration/<module>/adapters` SHALL be `in-memory-<name>.adapter.ts` and SHALL declare `InMemory<Name>Adapter` implementing `<Name>AdapterInterface`, imported from `src/<module>/infrastructure/adapter-interfaces/<name>.adapter-interface`: the double answers the same contract the real adapter does, whoever uses it.

#### Scenario Outline: `<example>` breaks integration-adapter-is-an-adapter

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                               | rule                              |
  | ------------------------------------- | --------------------------------- |
  | double-without-in-memory-name         | integration-adapter-is-an-adapter |
  | double-of-another-name                | integration-adapter-is-an-adapter |
  | double-without-interface              | integration-adapter-is-an-adapter |
  | double-of-another-modules-interface   | integration-adapter-is-an-adapter |
