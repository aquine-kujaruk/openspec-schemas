## ADDED Requirements

### Requirement: adapter-casts-nothing · an adapter parses what it reads instead of asserting its type

`@by:person`

An adapter SHALL NOT assert the type of what it reads from outside the code (`JSON.parse(text) as T`, `as Partial<…>`, `as { … }`): it parses it with the response schema its adapter interface declares, and returns the parsed value. The adapter interface's response schema says what the adapter expects.

#### Scenario Outline: `<example>` breaks adapter-casts-nothing

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                  |
  | ------------------------ | --------------------- |
  | adapter-casts-json       | adapter-casts-nothing |
  | adapter-casts-partial    | adapter-casts-nothing |

### Requirement: adapter-file-reads-top-down · an adapter file holds its imports, its declarations, then its class

`@by:person`

An adapter file SHALL hold, in this order, its imports, the constants and types its class uses, and its class. Nothing SHALL follow the class: a helper is a private method of the class, and a function another file needs is a method of an adapter it can be given.

#### Scenario Outline: `<example>` breaks adapter-file-reads-top-down

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                        |
  | ------------------------------ | --------------------------- |
  | function-after-class           | adapter-file-reads-top-down |
  | constant-after-class           | adapter-file-reads-top-down |
