## ADDED Requirements

### Requirement: transport-translates-results · one file turns results into the transport's answer

`@by:person`

Each transport SHALL have one file in `shared/framework/router` that builds the request a controller receives from what the transport gives (for a CLI: arguments, standard input, working directory, environment) and turns the `ControllerResult` it returns into the transport's answer (for a CLI: the lines on standard output and error, and the exit code for each kind of failure). No other file SHALL map a failure kind to an exit code or a status.

#### Scenario Outline: `<example>` breaks transport-translates-results

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                         |
  | ------------------------------ | ---------------------------- |
  | handler-maps-exit-code         | transport-translates-results |
