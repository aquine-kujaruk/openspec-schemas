## ADDED Requirements

### Requirement: inferred-type-ends-in-params · a type inferred from a schema ends in Params

`@by:person`

A type declared with `z.infer`, `z.input` or `z.output` SHALL end in `Params`, so that a reader knows at a glance it comes from a schema: `WriteRequestParams`, `ReleaseWorkOrderParams`. The variable that holds it stays `props` in a constructor.

#### Scenario Outline: `<example>` breaks inferred-type-ends-in-params

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                 | rule                         |
  | ----------------------- | ---------------------------- |
  | inferred-type-props     | inferred-type-ends-in-params |
  | inferred-type-bare-name | inferred-type-ends-in-params |
