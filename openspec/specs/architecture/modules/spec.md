# Keep the modules apart

## Purpose

Cross-module rules: isolation between modules (only `shared` is shared), cycles, no test living inside the product, and every file belonging to a zone. The architect applies them, not a layer builder.

It receives the modules (vertical slicing), each with its layers. It delivers `shared`: whatever two modules use.

Every rule is verified against the cases in `schemas/<schema>/workstreams/<workstream>/<layer>.examples.md`: under each rule, one case per way of breaking it, and a `reference` section. What the tools report on each case, file by file with the tools that reported it, is recorded in the case's `expect` block by `factory expect`, and every case is compared with that record. A case prefixed `todo.` is a known gap that the rule does not catch yet. The reference sections of the workstream and of the workstreams it depends on together form a correct module that breaks no rule of that workstream.

## Requirements

### Requirement: modules-are-isolated · modules do not import one another

`@by:person` [`@origin:2026-12-24-tests-live-in-their-module`](https://github.com/aquine-kujaruk/openspec-schemas/issues/364)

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

### Requirement: shared-imports-no-module · shared imports nothing from a module

A file in `shared` SHALL NOT import a file of any module.

#### Scenario Outline: `<example>` breaks shared-imports-no-module

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example               | rule                     |
  | --------------------- | ------------------------ |
  | shared-imports-module | shared-imports-no-module |

### Requirement: no-import-cycles · modules form no import cycles

The import graph of `src` SHALL have no cycles.

#### Scenario Outline: `<example>` breaks no-import-cycles

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example      | rule             |
  | ------------ | ---------------- |
  | import-cycle | no-import-cycles |

### Requirement: every-file-in-a-zone · every file of src belongs to a zone

Every file in `src` SHALL match the folder of some layer: no invented folders.

#### Scenario Outline: `<example>` breaks every-file-in-a-zone

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                 | rule                 |
  | ----------------------- | -------------------- |
  | file-outside-every-zone | every-file-in-a-zone |

### Requirement: no-tests-in-src · src holds no test

`@by:person` [`@origin:2026-12-01-modules-are-packages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/295)

No file among a module's layers SHALL be named `*.test.ts` or `*.spec.ts`: testing lives in the test roots by kind. In a product whose modules are packages, those roots sit inside each module, under `<module>/test/<kind>/`, and a test there SHALL NOT break this rule; a test anywhere else under the modules root SHALL.

#### Scenario Outline: `<example>` breaks no-tests-in-src

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example         | rule            |
  | --------------- | --------------- |
  | test-inside-src | no-tests-in-src |

### Requirement: schema-package-only-at-boundaries · the schema package is imported only where shapes are declared

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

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

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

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

### Requirement: no-raw-error-in-core · domain and application throw only domain exceptions

No file in `domain` or `application` SHALL contain `throw new Error(`: a business failure has a name, a domain exception that extends the common base and carries its cause.

#### Scenario Outline: `<example>` breaks no-raw-error-in-core

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example               | rule                 |
  | --------------------- | -------------------- |
  | raw-error-in-entity   | no-raw-error-in-core |
  | raw-error-in-use-case | no-raw-error-in-core |

### Requirement: no-harness-escapes · product code never switches the harness off

Product code SHALL NOT carry a directive that disables a lint rule, a comment that suppresses or expects a type error, or a cast that goes through the unknown type to reach another type.

#### Scenario Outline: `<example>` breaks no-harness-escapes

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                     | rule               |
  | --------------------------- | ------------------ |
  | lint-rule-disabled          | no-harness-escapes |
  | type-error-suppressed       | no-harness-escapes |
  | type-error-expected         | no-harness-escapes |
  | cast-through-unknown        | no-harness-escapes |

### Requirement: A reference module satisfies every cross-module rule

The reference module of the workstream that owns this layer, assembled from the `## reference` sections of its example files and of the workstreams it depends on, SHALL break no rule of that workstream.

#### Scenario: `reference` breaks no rule

- **GIVEN** the example `reference` <!-- referenceFolder -->
- **WHEN** every rule of the workstream is checked <!-- workstreamChecked -->
- **THEN** no file breaks any rule <!-- noBrokenFiles -->

### Requirement: A module check reports findings on the selected module

`@by:person` [`@origin:2026-11-17-scope-check-to-module`](https://github.com/aquine-kujaruk/openspec-schemas/issues/142)

A check scoped to a module SHALL report its architecture findings on the code and tests of that module, including any cycle it participates in. Whole-product checks and freshness of generated files SHALL still run when the check is unscoped.

#### Scenario Outline: the check for `<scope>` reports `<outcome>`

- **GIVEN** a line where a different module imports from shared and breaks a rule <!-- anotherModuleHasFinding -->
- **AND** the line has an unused file <!-- lineHasUnusedFile -->
- **WHEN** the check for `<scope>` runs <!-- moduleScopeChecked -->
- **THEN** the check reports `<outcome>` <!-- moduleScopeOutcome -->

##### Examples:

  | scope      | outcome                                |
  | shared     | neither the rule violation nor the unused file |
  | production | only the rule violation                |
  | whole line | the rule violation and the unused file |

### Requirement: code-breathes · statements are separated by blank lines

`@by:person` [`@origin:2026-11-28-code-breathes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/192)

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

### Requirement: identifiers-are-words · every identifier is a whole word

`@by:person` [`@origin:2026-11-30-names-say-what-they-are`](https://github.com/aquine-kujaruk/openspec-schemas/issues/260)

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

### Requirement: module-name-is-not-a-layer · a module is never named after a layer

`@by:person` [`@origin:2026-12-01-modules-are-bounded-contexts`](https://github.com/aquine-kujaruk/openspec-schemas/issues/291)

No module SHALL be named `framework`, `domain`, `application` or `infrastructure`: those are the layers every module holds, and a module is named for its bounded context. `shared` stays the one reserved module that holds what two modules use.

#### Scenario Outline: `<example>` breaks module-name-is-not-a-layer

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                       |
  | ------------------------ | -------------------------- |
  | module-named-framework   | module-name-is-not-a-layer |
  | module-named-domain      | module-name-is-not-a-layer |

### Requirement: tests-live-in-their-module · with module packages a test lives in its module

`@by:person` [`@origin:2026-12-24-tests-live-in-their-module`](https://github.com/aquine-kujaruk/openspec-schemas/issues/364)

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

### Requirement: core-names-no-technology · the core is never named after a technology

`@by:person` [`@origin:2026-12-24-core-speaks-the-business`](https://github.com/aquine-kujaruk/openspec-schemas/issues/355)

No module, and no file under its `domain` or `application`, SHALL hold in its name a provider or a protocol of the closed list the rule carries (`github`, `oauth`, `http`, `sql`, `stripe` among them): the core is named for what the business does or holds, and a technology is named only in infrastructure.

#### Scenario Outline: `<example>` breaks core-names-no-technology

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                       | rule                     |
  | ----------------------------- | ------------------------ |
  | use-case-named-after-provider | core-names-no-technology |
  | entity-named-after-protocol   | core-names-no-technology |
  | module-named-after-provider   | core-names-no-technology |

### Requirement: tests-are-of-a-declared-kind · a test has the place and the form of a declared kind

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

In a product with module packages the kinds of test SHALL be a closed list, each in the test root of its kind inside a module, `<modules>/<module>/test/<kind>/` at the defaults, and in the form of its name: a unit test (`<x>.test.ts`), an acceptance test (`<use-case>.feature.steps.ts`, its generated `<use-case>.feature.test.ts` and `repositories/in-memory-<x>.repository.ts`), an integration test (`<x>.test.ts` and `adapters/in-memory-<x>.adapter.ts`) and an end-to-end test (`<x>.e2e.ts`), each with the fixtures that support it (`<x>.fixture.ts`). Every file the product reads that is a test, or supports one, SHALL have the place and the form of one of them. A file is a test, or supports one, when its name has the form of one (`*.test.*`, `*.spec.*`, `*.e2e.*`, `*.cy.*`, `*.fixture.*`, `*.feature.steps.*`), when a folder of its path is named for tests (`test`, `tests`, `__tests__`, `__mocks__`, `e2e`, `cypress`, `playwright`), when it imports a test library, or when it declares a test with `describe`, `it` or `test`. The configuration of the product's own runners (`vite.config.ts`, `vitest.config.ts`, `e2e.config.ts`) SHALL NOT break the rule. The rule SHALL read the files of the project itself, so that it holds in a project with no `tsconfig.json`; it SHALL leave out the paths the configuration ignores and the folders of the other products. A product whose modules are folders SHALL NOT break this rule.

#### Scenario Outline: with module packages `<packages>`, tests-are-of-a-declared-kind reports `<path>` holding `<content>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | path                                                                           | content                 | rule                         | reported |
  | -------- | ------------------------------------------------------------------------------ | ----------------------- | ---------------------------- | -------- |
  | on       | apps/api/src/orders/domain/entities/order.entity.test.ts                       | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/domain/entities/order.entity.spec.ts                       | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/domain/entities/order.e2e.ts                               | an end-to-end test      | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/contract/orders.test.ts                               | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/unit/domain/entities/order.entity.spec.ts             | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/unit/domain/entities/helper.ts                        | a helper                | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/e2e/orders.test.ts                                    | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/e2e/helper.ts                                         | a helper                | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/integration/orders.e2e.ts                             | an end-to-end test      | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/application/use-cases/check-orders.ts                      | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/framework/controllers/probe.ts                             | a node:test test        | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/framework/controllers/probe.ts                             | a test with no import   | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/scripts/smoke.test.ts                                                 | a vitest test           | tests-are-of-a-declared-kind | yes      |
  | on       | scripts/check-orders.mjs                                                       | a node:test test        | tests-are-of-a-declared-kind | yes      |
  | on       | tests/smoke.js                                                                 | a helper                | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/unit/domain/entities/order.entity.test.ts             | a vitest test           | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/test/unit/domain/entities/order.fixture.ts                 | a helper                | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/test/acceptance/get-order/get-order.feature.steps.ts       | a helper                | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/test/acceptance/repositories/in-memory-orders.repository.ts | a helper               | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/test/integration/orders-repository.test.ts                 | a vitest test           | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/test/integration/adapters/in-memory-orders.adapter.ts      | a helper                | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/test/integration/adapters/orders.adapter.ts                | a helper                | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/e2e/create-order.e2e.ts                               | an end-to-end test      | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/shared/test/e2e/http.fixture.ts                                   | a helper                | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/e2e.config.ts                                                         | an end-to-end test      | tests-are-of-a-declared-kind | no       |
  | on       | apps/api/src/orders/domain/entities/order.entity.ts                            | a helper                | tests-are-of-a-declared-kind | no       |
  | off      | apps/api/src/orders/test/contract/orders.test.ts                               | a vitest test           | tests-are-of-a-declared-kind | no       |

#### Scenario Outline: in a project with no `tsconfig.json`, tests-are-of-a-declared-kind reports `<path>` holding `<content>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the project has no `tsconfig.json` <!-- projectWithoutTsconfig -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | path                                                     | content       | rule                         | reported |
  | -------- | -------------------------------------------------------- | ------------- | ---------------------------- | -------- |
  | on       | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | tests-are-of-a-declared-kind | yes      |

### Requirement: fixture-declares-no-test · a fixture supports tests and declares none

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

A fixture of any kind (`<x>.fixture.ts`), an in-memory repository of the acceptance tests and an in-memory adapter of the integration tests SHALL NOT declare a test with `describe`, `it` or `test`: a test named as a fixture would be a test in the form of no kind.

#### Scenario Outline: fixture-declares-no-test reports `<path>` holding `<content>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | path                                                           | content       | rule                     | reported |
  | -------- | -------------------------------------------------------------- | ------------- | ------------------------ | -------- |
  | on       | apps/api/src/orders/test/unit/domain/entities/order.fixture.ts | a vitest test | fixture-declares-no-test | yes      |
  | on       | apps/api/src/shared/test/e2e/http.fixture.ts                   | a vitest test | fixture-declares-no-test | yes      |
  | on       | apps/api/src/orders/test/integration/adapters/in-memory-order.adapter.ts | a vitest test | fixture-declares-no-test | yes      |
  | on       | apps/api/src/orders/test/unit/domain/entities/order.fixture.ts | a helper      | fixture-declares-no-test | no       |

### Requirement: one-test-runner · a product runs its tests with its own two runners

`@by:person` [`@origin:2026-12-24-no-test-outside-the-kinds`](https://github.com/aquine-kujaruk/openspec-schemas/issues/380)

The tests of a product SHALL run with the unit runner the schema names and its end-to-end tests with the end-to-end tool, and with no other. No file the product reads SHALL be the configuration of another test runner (`jest.config.*`, `playwright.config.*`, `cypress.config.*`, `karma.conf.*`, `ava.config.*`, `wdio.conf.*`, `vitest.workspace.*`, `.mocharc.*`, `cypress.json`, `jasmine.json`, `.taprc`), and no `package.json` the product reads SHALL depend on one or hold a script that runs the built-in runner of a runtime (`node --test`, `bun test`, `deno test`).

#### Scenario Outline: one-test-runner reports `<path>` holding `<content>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | path                         | content                           | rule            | reported |
  | -------- | ---------------------------- | --------------------------------- | --------------- | -------- |
  | on       | apps/api/jest.config.ts      | a runner configuration            | one-test-runner | yes      |
  | on       | playwright.config.ts         | a runner configuration            | one-test-runner | yes      |
  | on       | apps/api/.mocharc.json       | a runner configuration            | one-test-runner | yes      |
  | on       | apps/api/vitest.workspace.ts | a runner configuration            | one-test-runner | yes      |
  | on       | apps/api/package.json        | a dependency on jest              | one-test-runner | yes      |
  | on       | apps/api/package.json        | a script that runs node --test    | one-test-runner | yes      |
  | off      | apps/api/jest.config.ts      | a runner configuration            | one-test-runner | yes      |
  | on       | apps/api/vite.config.ts      | a runner configuration            | one-test-runner | no       |
  | on       | apps/api/e2e.config.ts       | a runner configuration            | one-test-runner | no       |
  | on       | apps/api/package.json        | a dependency on vitest            | one-test-runner | no       |

### Requirement: The rules that keep tests inside the kinds say what to do

`@by:person` [`@origin:2026-12-24-no-test-outside-the-kinds`](https://github.com/aquine-kujaruk/openspec-schemas/issues/380)

The report of `no-tests-in-src`, `tests-live-in-their-module`, `tests-are-of-a-declared-kind`, `fixture-declares-no-test` and `one-test-runner` SHALL tell whoever reads it what to do, since a model other than the one that wrote the rule reads it: not to move the file or rename it to pass; to say what it was trying to prove and which kind proves it; and, when no kind does, to stop, have a separate agent review what took the work outside the design, and ask the person, with the evidence, only if that reason stands.

#### Scenario Outline: the report of `<rule>` for `<path>` holding `<content>` tells the agent `<instruction>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** the report of `<rule>` for `<path>` tells the agent `<instruction>` <!-- reportTells -->

##### Examples:

  | packages | rule                         | path                                                           | content                | instruction                                              |
  | -------- | ---------------------------- | -------------------------------------------------------------- | ---------------------- | -------------------------------------------------------- |
  | on       | no-tests-in-src              | apps/api/src/orders/domain/entities/order.entity.test.ts       | a vitest test          | not to move the file or rename it to pass                |
  | on       | tests-live-in-their-module   | apps/api/test/orders.test.ts                                   | a vitest test          | not to move the file or rename it to pass                |
  | on       | tests-are-of-a-declared-kind | apps/api/src/orders/test/contract/orders.test.ts               | a vitest test          | not to move the file or rename it to pass                |
  | on       | tests-are-of-a-declared-kind | apps/api/src/orders/test/contract/orders.test.ts               | a vitest test          | to say what it was proving and which kind proves it      |
  | on       | tests-are-of-a-declared-kind | apps/api/src/orders/test/contract/orders.test.ts               | a vitest test          | to stop and have a separate agent review its reason      |
  | on       | tests-are-of-a-declared-kind | apps/api/src/orders/test/contract/orders.test.ts               | a vitest test          | to ask the person only if the reason stands              |
  | on       | fixture-declares-no-test     | apps/api/src/orders/test/unit/domain/entities/order.fixture.ts | a vitest test          | not to move the file or rename it to pass                |
  | on       | one-test-runner              | apps/api/jest.config.ts                                        | a runner configuration | not to move the file or rename it to pass                |

### Requirement: import-graph-is-read · the rules read every source file of the product through the import graph

`@by:person` [`@origin:2026-12-25-nothing-passes-unjudged`](https://github.com/aquine-kujaruk/openspec-schemas/issues/386)

The check SHALL read the import graph of a product from the root of the project, whatever `tsconfig.json` the project has: one at its root, one in the product's folder, both or none, and whatever that file includes or leaves out. Every TypeScript file under the product's entry, its modules root and its test roots SHALL be in the graph the rules read, except the paths the configuration ignores, the folders of the other products and the generated acceptance tests. When the graph cannot be read, or lacks one of those files, the check SHALL fail with a finding of `import-graph-is-read` that names the `tsconfig.json` or the file, says that the rules of names, shape and imports judged nothing, and says what to repair. It SHALL run no rule of names and shape then, and SHALL NOT report that there are no violations.

#### Scenario Outline: with the `tsconfig.json` `<tsconfig>`, `<rule>` reports `<path>` holding `<content>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the `tsconfig.json` of the project is `<tsconfig>` <!-- projectTsconfigIs -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | tsconfig                                         | path                                                     | content       | rule            | reported |
  | -------- | ------------------------------------------------ | -------------------------------------------------------- | ------------- | --------------- | -------- |
  | on       | at the root                                      | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | on       | in the product's folder                          | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | on       | at the root and in the product's folder          | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | on       | missing                                          | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | on       | at the root, leaving the tests out               | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | on       | at the root, with its files in a referenced one  | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | off      | in the product's folder                          | apps/api/src/orders/domain/entities/order.entity.test.ts | a vitest test | no-tests-in-src | yes      |
  | on       | in the product's folder                          | apps/api/src/orders/domain/entities/order.helper.ts      | a helper      | no-tests-in-src | no       |

#### Scenario Outline: with the `tsconfig.json` `<tsconfig>`, `<rule>` reports `<path>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the `tsconfig.json` of the project is `<tsconfig>` <!-- projectTsconfigIs -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | tsconfig                           | rule                 | path          | reported |
  | -------- | ---------------------------------- | -------------------- | ------------- | -------- |
  | on       | unreadable                         | import-graph-is-read | tsconfig.json | yes      |
  | on       | at the root                        | import-graph-is-read | tsconfig.json | no       |
  | on       | missing                            | import-graph-is-read | tsconfig.json | no       |
  | on       | at the root, leaving the tests out | import-graph-is-read | tsconfig.json | no       |

#### Scenario Outline: the report of `<rule>` for `<path>` tells the agent `<instruction>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the `tsconfig.json` of the project is `<tsconfig>` <!-- projectTsconfigIs -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** the report of `<rule>` for `<path>` tells the agent `<instruction>` <!-- reportTells -->

##### Examples:

  | packages | tsconfig   | rule                 | path          | instruction                                             |
  | -------- | ---------- | -------------------- | ------------- | ------------------------------------------------------- |
  | on       | unreadable | import-graph-is-read | tsconfig.json | that the rules of names, shape and imports judged nothing |
  | on       | unreadable | import-graph-is-read | tsconfig.json | to repair the file and run the check again              |

### Requirement: The rules that read the files of a product read the hidden ones too

`@by:agent` [`@origin:2026-12-27-hidden-files-on-node-24`](https://github.com/aquine-kujaruk/openspec-schemas/issues/511)

`tests-are-of-a-declared-kind`, `fixture-declares-no-test` and `one-test-runner` SHALL judge a file whose name starts with a dot as they judge any other, whatever version of Node the project runs on. A folder whose name starts with a dot belongs to a tool, and they SHALL NOT read it.

#### Scenario Outline: `<rule>` reports the hidden `<path>` holding `<content>`: `<reported>`

- **GIVEN** a product with module packages `<packages>` <!-- productWithModulePackages -->
- **AND** the file `<path>` holding `<content>` <!-- fileHolding -->
- **WHEN** the modules workstream of the product is checked <!-- modulesWorkstreamChecked -->
- **THEN** `<rule>` reports `<path>`: `<reported>` <!-- ruleReportsPath -->

##### Examples:

  | packages | path                                                            | content                | rule                         | reported |
  | -------- | --------------------------------------------------------------- | ---------------------- | ---------------------------- | -------- |
  | on       | .mocharc.json                                                   | a runner configuration | one-test-runner              | yes      |
  | off      | apps/api/.mocharc.json                                          | a runner configuration | one-test-runner              | yes      |
  | on       | apps/api/src/orders/domain/entities/.order.entity.test.ts       | a vitest test          | tests-are-of-a-declared-kind | yes      |
  | on       | apps/api/src/orders/test/unit/domain/entities/.order.fixture.ts | a vitest test          | fixture-declares-no-test     | yes      |
  | on       | .tool/jest.config.ts                                            | a runner configuration | one-test-runner              | no       |
