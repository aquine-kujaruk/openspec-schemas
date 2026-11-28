## ADDED Requirements

### Requirement: use-case-branches-on-no-closed-set · a use case leaves closed-set policy to the domain

`@by:person`

No file in `application/use-cases` SHALL compare a value with a member of a closed set (`resolution.kind === PathKind.Harness`) nor switch over one: which case applies is a policy the domain object decides, and the use case asks it, branching only on whether to read, write or stop.

#### Scenario Outline: `<example>` breaks use-case-branches-on-no-closed-set

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                               |
  | ------------------------- | ---------------------------------- |
  | use-case-branches-on-enum | use-case-branches-on-no-closed-set |
