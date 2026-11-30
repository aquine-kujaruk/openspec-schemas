## ADDED Requirements

### Requirement: identifiers-are-words · every identifier is a whole word

`@by:person`

Every identifier the product declares (a variable, a parameter, a property, a function, a class, a type) SHALL be at least three characters long. Only `i` and `j` are allowed as loop counters, and `id` as the identity of an entity. An abbreviation of a word (`cfg`, `pkg`, `idx`, `msg`) SHALL be judged by rubric row S29.

#### Scenario Outline: `<example>` breaks identifiers-are-words

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                |
  | ------------------------- | ------------------- |
  | one-letter-parameter      | identifiers-are-words |
  | two-letter-schema-field   | identifiers-are-words |
