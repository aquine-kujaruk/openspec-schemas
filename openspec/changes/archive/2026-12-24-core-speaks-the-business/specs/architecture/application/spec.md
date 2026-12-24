## ADDED Requirements

### Requirement: use-case-serves-one-request · a use case serves the one request its name says

`@by:person`

No file in `application/use-cases` SHALL test a parameter of `execute`, or a name destructured from one, to find out which request it was given: its truthiness in an `if` or a ternary, a comparison with `undefined` or `null`, or the `in` operator. Each request is a use case of its own, and the use case branches only on what a domain object or a repository answered.

#### Scenario Outline: `<example>` breaks use-case-serves-one-request

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                          | rule                        |
  | -------------------------------- | --------------------------- |
  | optional-input-picks-the-request | use-case-serves-one-request |
  | flag-picks-the-request           | use-case-serves-one-request |
