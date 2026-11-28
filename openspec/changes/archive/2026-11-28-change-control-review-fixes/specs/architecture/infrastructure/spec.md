## ADDED Requirements

### Requirement: repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface

`@by:person`

Every constructor parameter of a class in `infrastructure/repository-implementations` SHALL be typed by an `<Name>AdapterInterface` interface, and the file SHALL import nothing from `infrastructure/adapters`: a repository is a pure function of its adapter interfaces, so a test replaces them with fakes.

#### Scenario Outline: `<example>` breaks repository-depends-on-adapter-interface

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule                      |
  | ---------------------- | ------------------------- |
  | typed-by-adapter-class | repository-depends-on-adapter-interface |
  | imports-adapter-file   | repository-depends-on-adapter-interface |
  | imports-adapter-with-extension | repository-depends-on-adapter-interface |


### Requirement: repository-parses-only-ports · an adapter parses what it returns

`@by:person`

A class in `infrastructure/repository-implementations` SHALL call a record schema's `parse` only on what a `<Name>Port` it receives returns: an adapter returns records already parsed with the record schema of its adapter interface, so the repository maps validated records.

#### Scenario Outline: `<example>` breaks repository-parses-only-ports

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                          | rule                         |
  | -------------------------------- | ---------------------------- |
  | repository-parses-adapter-output | repository-parses-only-ports |

## REMOVED Requirements

### Requirement: repository-depends-on-acl · infrastructure repositories receive their adapters typed by the anti-corruption layer

**Reason**: the anti-corruption layer is called adapter interface (decision `adapter-interface-names-the-contract`).

**Migration**: the requirement continues under its new name, in ADDED above.
