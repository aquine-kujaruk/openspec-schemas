## MODIFIED Requirements

### Requirement: schema-package-only-at-boundaries · the schema package is imported only where shapes are declared

`@by:person`

A file of the core SHALL import the schema package the configuration names only in `domain/schemas`, `infrastructure/adapter-interfaces` or `infrastructure/adapters`: a domain schema, an adapter interface shape or a raw resource shape. Entities, value objects, exceptions, use cases and repositories receive validated types and never parse.

#### Scenario Outline: `<example>` breaks schema-package-only-at-boundaries

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                      | rule                              |
  | ---------------------------- | --------------------------------- |
  | schema-package-in-entity     | schema-package-only-at-boundaries |
  | schema-package-in-use-case   | schema-package-only-at-boundaries |
  | schema-package-in-repository | schema-package-only-at-boundaries |

### Requirement: no-any-in-core · the core declares no any

`@by:person`

No file in `domain`, `application`, `infrastructure/repository-implementations` or `infrastructure/adapter-interfaces` SHALL use the `any` type: raw external data enters typed as unknown records in adapters and leaves the adapter interface validated. Adapters and the entry are the boundary and keep their freedom.

#### Scenario Outline: `<example>` breaks no-any-in-core

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule           |
  | ---------------------- | -------------- |
  | any-in-entity          | no-any-in-core |
  | any-in-repository      | no-any-in-core |
  | record-any-in-use-case | no-any-in-core |

### Requirement: code-breathes · statements are separated by blank lines

`@by:person`

A statement SHALL be separated from the statement before it by a blank line when either of them spans several lines, and a `return` or `throw` that is not alone in its block SHALL always be apart. Single-line declarations and imports MAY stay together. A class member SHALL be separated from the member before it by a blank line, except a field declaration that follows another field declaration.

#### Scenario Outline: `<example>` breaks code-breathes

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule          |
  | ---------------------- | ------------- |
  | return-glued           | code-breathes |
  | multiline-glued        | code-breathes |
  | multiline-block-glued  | code-breathes |
  | members-glued          | code-breathes |
