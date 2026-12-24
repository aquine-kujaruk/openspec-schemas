## ADDED Requirements

### Requirement: core-names-no-technology · the core is never named after a technology

`@by:person`

No module, and no file under its `domain` or `application`, SHALL hold in its name a provider or a protocol of the closed list the rule carries (`github`, `oauth`, `http`, `sql`, `stripe` among them): the core is named for what the business does or holds, and a technology is named only in infrastructure.

#### Scenario Outline: `<example>` breaks core-names-no-technology

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                     |
  | ----------------------------- | ------------------------ |
  | use-case-named-after-provider | core-names-no-technology |
  | entity-named-after-protocol   | core-names-no-technology |
  | module-named-after-provider   | core-names-no-technology |
