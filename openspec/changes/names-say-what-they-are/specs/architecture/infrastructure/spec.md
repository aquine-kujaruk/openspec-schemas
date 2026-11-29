## ADDED Requirements

### Requirement: adapter-response-ends-in-response · what an adapter interface returns ends in Response

`@by:person`

A type or schema an adapter interface declares for what its methods return SHALL end in `Response` (`WriteBoundaryRecordResponse`, `WriteBoundaryRecordResponseSchema`), as a schema-inferred type of the domain ends in `Params`.

#### Scenario Outline: `<example>` breaks adapter-response-ends-in-response

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                              |
  | -------------------------- | --------------------------------- |
  | adapter-returns-record     | adapter-response-ends-in-response |
