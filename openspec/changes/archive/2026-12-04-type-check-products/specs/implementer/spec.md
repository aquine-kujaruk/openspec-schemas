## MODIFIED Requirements

### Requirement: Whole-product checks belong to no workstream

`@by:person`

The checks that only make sense once every workstream's work is joined (`no-unused-files`, `no-unused-exports`, `duplication-below-threshold`, `no-type-errors`) SHALL belong to no workstream: `factory line check --workstream <workstream>` SHALL NOT evaluate them, whatever the workstream, and `factory line check` with no workstream SHALL evaluate them after every workstream's rules. A core SHALL NOT list a workstream that owns no layer.

#### Scenario Outline: `<command>` evaluates `<rule>` `<evaluated>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `<command>` runs <!-- commandRuns -->
- **THEN** rule `<rule>` is evaluated `<evaluated>` <!-- ruleEvaluatedOrNot -->

##### Examples:

  | command                               | rule                        | evaluated |
  | ------------------------------------- | --------------------------- | --------- |
  | factory line check --workstream modules    | no-unused-files             | no        |
  | factory line check --workstream modules    | no-unused-exports           | no        |
  | factory line check --workstream modules    | duplication-below-threshold | no        |
  | factory line check --workstream modules    | no-type-errors              | no        |
  | factory line check                         | no-unused-files             | yes       |
  | factory line check                         | no-unused-exports           | yes       |
  | factory line check                         | duplication-below-threshold | yes       |
  | factory line check                         | no-type-errors              | yes       |

## ADDED Requirements

### Requirement: Type errors fail the whole-product check

`@by:person`

`factory line check` with no workstream, and verify, SHALL type-check each product of `clean-backend` or `clean-react` with the project's TypeScript under the rule `no-type-errors`. The check SHALL cover the files the product reaches: its entries, its modules and the tests under the configured acceptance, unit and integration roots. It SHALL leave out every path the configuration lists under `ignore` and the generated acceptance tests (`*.feature.test.ts`). It SHALL fail naming each file that holds a type error.

#### Scenario Outline: `<path>` holding a type error is reported by `<rule>` as `<reported>`

- **GIVEN** the configuration ignores `<ignore>` <!-- configurationIgnores -->
- **AND** the file `<path>` assigns a number to a string <!-- fileWithTypeError -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** rule `<rule>` reports `<path>` as `<reported>` <!-- ruleReports -->

##### Examples:

  | ignore   | path                                                | rule           | reported |
  | -------- | --------------------------------------------------- | -------------- | -------- |
  | nothing  | src/orders/domain/order.entity.ts                   | no-type-errors | yes      |
  | nothing  | test/unit/orders/domain/order.entity.test.ts        | no-type-errors | yes      |
  | nothing  | test/acceptance/orders/get-order.feature.test.ts    | no-type-errors | no       |
  | tools/** | tools/build.ts                                      | no-type-errors | no       |

### Requirement: A product's own tsconfig overrides the schema's options

`@by:agent`

The type check SHALL apply the compiler options of the product's schema. When the product's folder, or the repository root, holds a `tsconfig.json`, its options SHALL override the schema's. A `clean-backend` product SHALL type Node and the ES2024 library, and no DOM. A `clean-react` product SHALL also type the DOM, JSX and Vite's client.

#### Scenario Outline: a `<schema>` product whose tsconfig sets `<projectOptions>` and that uses `<feature>` type-checks as `<outcome>`

- **GIVEN** a `<schema>` product whose own tsconfig sets `<projectOptions>` <!-- productWithTsconfig -->
- **AND** a file of that product uses `<feature>` <!-- productFileUses -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** the type check `<outcome>` <!-- typeCheckOutcome -->

##### Examples:

  | schema        | projectOptions        | feature                 | outcome |
  | ------------- | --------------------- | ----------------------- | ------- |
  | clean-backend | nothing               | Promise.withResolvers   | passes  |
  | clean-backend | nothing               | node:crypto             | passes  |
  | clean-backend | nothing               | document.title          | fails   |
  | clean-backend | lib es2024 and dom    | document.title          | passes  |
  | clean-react   | nothing               | import.meta.env         | passes  |
  | clean-react   | nothing               | a JSX element           | passes  |
