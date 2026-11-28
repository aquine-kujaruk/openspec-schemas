## MODIFIED Requirements

### Requirement: acceptance-repository-is-a-repository · acceptance repositories are repositories of their module

`@by:person`

Every file in `test/acceptance/<module>/repositories` SHALL be `in-memory-<name>.repository.ts` and SHALL declare `InMemory<Name>Repository` implementing `<Name>RepositoryInterface` imported from `src/<module>/application/repository-interfaces/<name>.repository-interface`, with a constructor that declares no parameter: the double is a repository like the one that will be generated, and it builds no adapter interface.

#### Scenario Outline: `<example>` breaks acceptance-repository-is-a-repository

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | repository-without-interface | acceptance-repository-is-a-repository |
  | repository-with-constructor-args | acceptance-repository-is-a-repository |
  | repository-misnamed | acceptance-repository-is-a-repository |
