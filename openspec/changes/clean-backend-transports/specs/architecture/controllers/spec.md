## MODIFIED Requirements

### Requirement: cli-commands-are-noun-verb · a CLI command names its resource, then the verb

`@by:person`

Every route whose source is a CLI command, in a `clean-backend` product whose transports include `cli`, SHALL name a resource followed by a verb (`work-order validate`, `write authorize`), the order the Command Line Interface Guidelines recommend for subcommands; a flat verb (`validate`) SHALL NOT be a command. A route of any other transport (an HTTP path, an MCP tool, a Lambda source) SHALL NOT be judged by this rule.

#### Scenario Outline: `<example>` breaks cli-commands-are-noun-verb

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | flat-verb-command | cli-commands-are-noun-verb |
