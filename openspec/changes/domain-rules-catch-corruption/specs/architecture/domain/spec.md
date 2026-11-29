## ADDED Requirements

### Requirement: constructor-takes-only-props · a domain object is built from its props alone

`@by:person`

The constructor of an entity, aggregate or value object SHALL take exactly one parameter, `props`, typed by its schema. Anything else the object needs to compute is passed to the method that computes it, or is a method of the object once it is built (`ledger.generateHash(hashContent)`).

#### Scenario Outline: `<example>` breaks constructor-takes-only-props

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                         |
  | ----------------------------- | ---------------------------- |
  | constructor-takes-a-function  | constructor-takes-only-props |
  | constructor-takes-two-props   | constructor-takes-only-props |

### Requirement: schema-file-describes-an-object · a domain schema file describes an object, not a primitive

`@by:person`

A file in `domain/schemas` SHALL NOT declare only a schema of a primitive (`z.string().min(1)`, `z.number()`): such a field is written in the schema of the object that owns it, and the object's attribute is typed with the primitive (`readonly id!: string`). A closed set is not a primitive and keeps its enum.

#### Scenario Outline: `<example>` breaks schema-file-describes-an-object

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule                            |
  | ----------------- | ------------------------------- |
  | id-schema-file    | schema-file-describes-an-object |
  | name-schema-file  | schema-file-describes-an-object |
