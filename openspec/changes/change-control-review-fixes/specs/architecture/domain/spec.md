## ADDED Requirements

### Requirement: domain-helpers-are-private · a domain file declares only its class

`@by:person`

A file of `domain/entities`, `domain/aggregates`, `domain/value-objects` or `domain/services` SHALL declare no function and export no type at the top level: a helper is a private method of the file's class and a type lives in `domain/schemas`.

#### Scenario Outline: `<example>` breaks domain-helpers-are-private

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                      | rule                       |
  | ---------------------------- | -------------------------- |
  | helper-function-in-aggregate | domain-helpers-are-private |
  | type-exported-from-entity    | domain-helpers-are-private |

### Requirement: closed-set-validated-by-schema · a closed set of the schemas is validated by its enum

`@by:person`

A closed set a file of `domain/schemas` declares as a constant object (`export const PathKind = { … } as const`) SHALL be validated in the same file by the schema package's enum form built from it (`z.enum(PathKind)`).

#### Scenario Outline: `<example>` breaks closed-set-validated-by-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                           |
  | ------------------------------ | ------------------------------ |
  | closed-set-without-enum-schema | closed-set-validated-by-schema |

## MODIFIED Requirements

### Requirement: closed-set-lives-in-schema · domain closed sets are enums declared in schemas

`@by:person`

Every `enum` of the core (domain, application, infrastructure) SHALL be declared in `domain/schemas`, next to the schema that validates it with the schema package's enum form; a set over an enum (the dead statuses, the terminable types) lives beside the enum. An external contract's enum MAY live in `infrastructure/adapter-interfaces`.

#### Scenario Outline: `<example>` breaks closed-set-lives-in-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example            | rule                       |
  | ------------------ | -------------------------- |
  | enum-in-entity     | closed-set-lives-in-schema |
  | enum-in-use-case   | closed-set-lives-in-schema |
  | enum-in-repository | closed-set-lives-in-schema |
