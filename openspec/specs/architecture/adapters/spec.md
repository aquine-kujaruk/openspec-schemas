# Build the adapters layer

## Purpose

A resource adapter wraps an external system such as a filesystem, database or remote service. It implements an adapter interface and returns records validated at that boundary. Use a class per external system with operations named for its resources. Keep an adapter in the context that uses it, or put it in `shared/infrastructure/adapters` when used across contexts.

The framework composes the adapter with the repository. The adapter interface is their common contract.

Every rule is verified against the cases in `schemas/<schema>/workstreams/<workstream>/<layer>.examples.md`: under each rule, one case per way of breaking it, and a `reference` section. What the tools report on each case, file by file with the tools that reported it, is recorded in the case's `expect` block by `factory expect`, and every case is compared with that record. A case prefixed `todo.` is a known gap that the rule does not catch yet. The reference sections of the workstream and of the workstreams it depends on together form a correct module that breaks no rule of that workstream.

## Requirements

### Requirement: infrastructure-vocabulary · adapter files are named by their suffix

Every file in `infrastructure/adapters` SHALL be named `*.adapter.ts`.

#### Scenario Outline: `<example>` breaks infrastructure-vocabulary

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example      | rule                      |
  | ------------ | ------------------------- |
  | wrong-suffix | infrastructure-vocabulary |

### Requirement: adapter-imports-no-domain-schema · adapters import no domain schema

`@by:person`

A file in `infrastructure/adapters` SHALL NOT import a file of `domain/schemas`: the adapter speaks the resource's shape, and the adapter interface describes the external record, importing the domain schemas when both coincide.

#### Scenario Outline: `<example>` breaks adapter-imports-no-domain-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example               | rule                             |
  | --------------------- | -------------------------------- |
  | imports-domain-schema | adapter-imports-no-domain-schema |

### Requirement: infrastructure-imports-only-core · adapters import only infrastructure, application and domain

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

A file in `infrastructure/adapters` SHALL import only infrastructure (adapter interfaces and shared adapters), application and domain files, and the in-memory adapters of the integration tests, so that the module that chooses the adapter can pick one in mode `e2e`: never the entry, nor any other file of the tests.

#### Scenario Outline: `<example>` breaks infrastructure-imports-only-core

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule                             |
  | ----------------- | -------------------------------- |
  | imports-entry     | infrastructure-imports-only-core |
  | imports-fixture   | infrastructure-imports-only-core |

### Requirement: no-framework-import · adapters import no framework package

A file in `infrastructure/adapters` SHALL NOT import a framework package the architecture configuration vetoes for infrastructure. That list may be narrower than the core's.

#### Scenario Outline: `<example>` breaks no-framework-import

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                |
  | ------------------------- | ------------------- |
  | imports-framework-package | no-framework-import |

### Requirement: infrastructure-names-the-role · adapters are named by their role

No exported class and no file in `infrastructure/adapters` SHALL be named with `Service`, `Helper`, `Util`, `Utils`, `Manager` or `Common`.

#### Scenario Outline: `<example>` breaks infrastructure-names-the-role

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example            | rule                          |
  | ------------------ | ----------------------------- |
  | class-named-helper | infrastructure-names-the-role |
  | file-named-util    | infrastructure-names-the-role |

### Requirement: infrastructure-throws-domain-exceptions · adapters throw only domain exceptions

Every `throw new X(` in `infrastructure/adapters` SHALL construct a class imported from a `domain/exceptions` file of its own module, or `ValidationException` from `shared`, and SHALL pass the caught error as `cause`: the adapter translates the resource's failure into the business failure of its module that the client reads.

#### Scenario Outline: `<example>` breaks infrastructure-throws-domain-exceptions

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                                    |
  | -------------------------- | --------------------------------------- |
  | throws-raw-error           | infrastructure-throws-domain-exceptions |
  | throws-own-exception-class | infrastructure-throws-domain-exceptions |
  | throws-without-cause       | infrastructure-throws-domain-exceptions |
  | throws-shared-exception    | infrastructure-throws-domain-exceptions |

### Requirement: A reference module satisfies the whole layer

The reference module of the workstream that owns this layer, assembled from the `## reference` sections of its example files and of the workstreams it depends on, SHALL break no rule of that workstream.

#### Scenario: `reference` breaks no rule

- **GIVEN** the example `reference` <!-- referenceFolder -->
- **WHEN** every rule of the workstream is checked <!-- workstreamChecked -->
- **THEN** no file breaks any rule <!-- noBrokenFiles -->

### Requirement: adapter-wraps-external-system · adapters wrap something outside the code

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

An adapter SHALL wrap an external system (a package, a platform module or global, the disk, an API); an adapter that only forwards a function it received SHALL be refused, since another module's operation reaches the consumer through its repository implementation.

#### Scenario Outline: `<example>` breaks adapter-wraps-external-system

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                          |
  | -------------------------- | ----------------------------- |
  | adapter-forwards-callback  | adapter-wraps-external-system |

### Requirement: adapter-interface-paired · adapters implement every adapter interface

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

Every file `infrastructure/adapter-interfaces/<name>.adapter-interface.ts` SHALL export `interface <Name>AdapterInterface`, and at least one file of the same module's `infrastructure/adapters` whose name ends with `<name>.adapter.ts` SHALL implement it: the adapter interface states the methods the system needs from a resource, in the system's own types, and each backend of that resource is an adapter behind it. An adapter interface that declares only another module's operation is not one: that operation reaches the module through a saga.

#### Scenario Outline: `<example>` breaks adapter-interface-paired

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | adapter-interface-without-adapter | adapter-interface-paired |
  | adapter-interface-exports-class | adapter-interface-paired |
  | adapter-interface-declares-port | adapter-interface-paired |

### Requirement: adapter-implements-interface · resource adapters implement an adapter interface

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

Every class exported by a file in a module's `infrastructure/adapters` SHALL declare `implements <Name>AdapterInterface` for an adapter interface of the same module, except in `shared`, whose adapters are the bases the resource adapters compose.

#### Scenario Outline: `<example>` breaks adapter-implements-interface

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                     | rule                   |
  | --------------------------- | ---------------------- |
  | adapter-without-interface         | adapter-implements-interface |
  | implements-other-module-interface | adapter-implements-interface |

### Requirement: adapter-is-a-class · an adapter is a class

`@by:person`

Every file in `infrastructure/adapters` SHALL export its adapter as a class, never as a function or an object of functions.

#### Scenario Outline: `<example>` breaks adapter-is-a-class

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | adapter-as-function | adapter-is-a-class |

### Requirement: adapter-casts-nothing · an adapter parses what it reads instead of asserting its type

`@by:person` [`@origin:2026-11-30-adapters-parse-what-they-read`](https://github.com/aquine-kujaruk/openspec-schemas/issues/232)

An adapter SHALL NOT assert the type of what it reads from outside the code (`JSON.parse(text) as T`, `as Partial<…>`, `as { … }`): it parses it with the response schema its adapter interface declares, and returns the parsed value. The adapter interface's response schema says what the adapter expects.

#### Scenario Outline: `<example>` breaks adapter-casts-nothing

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                  |
  | ------------------------ | --------------------- |
  | adapter-casts-json       | adapter-casts-nothing |
  | adapter-casts-partial    | adapter-casts-nothing |

### Requirement: adapter-file-reads-top-down · an adapter file holds its imports, its declarations, then its class

`@by:person` [`@origin:2026-11-30-adapters-parse-what-they-read`](https://github.com/aquine-kujaruk/openspec-schemas/issues/232)

An adapter file SHALL hold, in this order, its imports, the constants and types its class uses, and its class. Nothing SHALL follow the class: a helper is a private method of the class, and a function another file needs is a method of an adapter it can be given.

#### Scenario Outline: `<example>` breaks adapter-file-reads-top-down

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                        |
  | ------------------------------ | --------------------------- |
  | function-after-class           | adapter-file-reads-top-down |
  | constant-after-class           | adapter-file-reads-top-down |

### Requirement: in-memory-adapter-lives-in-tests · the adapters folder holds no in-memory stand-in

`@by:person` [`@origin:2026-12-25-in-memory-adapters-are-tests`](https://github.com/aquine-kujaruk/openspec-schemas/issues/397)

A file in `infrastructure/adapters` SHALL NOT be named `in-memory-<name>.adapter.ts` nor declare a class named `InMemory…`: an in-memory adapter is a test double and lives in the integration tests of its module.

#### Scenario Outline: `<example>` breaks in-memory-adapter-lives-in-tests

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                             |
  | ------------------------- | -------------------------------- |
  | in-memory-file-in-source  | in-memory-adapter-lives-in-tests |
  | in-memory-class-in-source | in-memory-adapter-lives-in-tests |
