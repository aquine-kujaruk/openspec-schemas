## MODIFIED Requirements

### Requirement: modules-are-isolated · modules do not import one another

`@by:person`

A file in module A SHALL NOT import a file of module B; what two modules need lives in `shared`. In a product with module packages the tests of a module are files of that module: a test SHALL import the fixtures of `shared`'s test roots and SHALL NOT import a fixture of another module.

#### Scenario Outline: `<example>` breaks modules-are-isolated

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule                 |
  | ---------------------- | -------------------- |
  | imports-another-module | modules-are-isolated |

#### Scenario Outline: with module packages `<packages>`, a test of `orders` that imports the fixture of `<owner>` `<outcome>` modules-are-isolated

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** an integration test of `orders` that imports the fixture of `<owner>` <!-- testImportsFixtureOf -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** the test `<outcome>` modules-are-isolated <!-- isolationOutcome -->

##### Examples:

  | packages | owner   | outcome |
  | -------- | ------- | ------- |
  | on       | shared  | keeps   |
  | on       | billing | breaks  |

## ADDED Requirements

### Requirement: tests-live-in-their-module · with module packages a test lives in its module

`@by:person`

In a product with module packages, no file SHALL live in the folder the product's test roots shared while its modules were folders, `test/` at the defaults: a test and the fixtures that support it live in the test roots of a module, and what belongs to no feature module lives in the test roots of `shared`. The check SHALL name each file found there and say where it belongs. A product whose modules are folders SHALL NOT break this rule.

#### Scenario Outline: with module packages `<packages>`, tests-live-in-their-module reports `<path>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the file `<path>` <!-- fileAt -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** tests-live-in-their-module reports `<path>`: `<reported>` <!-- strayTestReported -->

##### Examples:

  | packages | path                                                    | reported |
  | -------- | ------------------------------------------------------- | -------- |
  | on       | apps/api/test/orders.test.ts                            | yes      |
  | on       | apps/api/test/integration/server.fixture.ts             | yes      |
  | on       | apps/api/test/e2e/orders/pay.e2e.ts                     | yes      |
  | on       | apps/api/src/orders/test/integration/server.fixture.ts  | no       |
  | on       | apps/api/src/shared/test/integration/server.fixture.ts  | no       |
  | off      | apps/api/test/orders.test.ts                            | no       |
