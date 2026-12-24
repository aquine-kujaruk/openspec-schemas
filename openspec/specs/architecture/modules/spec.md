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
