# Build the infrastructure layer

## Purpose

A repository implementation adapts an application repository interface to the external systems the bounded context uses. The adapter interface, under `infrastructure/adapter-interfaces`, defines the external record schemas and the operations available to the repository. The adapter implements that contract and parses what it returns. The repository maps those records to the props its application expects.

The framework composes the class with its adapters. Each repository implementation can be exercised over an in-memory adapter implementing the same adapter interface.

Every rule is verified against the cases in `schemas/<schema>/workstreams/<workstream>/<layer>.examples.md`: under each rule, one case per way of breaking it, and a `reference` section. What the tools report on each case, file by file with the tools that reported it, is recorded in the case's `expect` block by `factory expect`, and every case is compared with that record. A case prefixed `todo.` is a known gap that the rule does not catch yet. The reference sections of the workstream and of the workstreams it depends on together form a correct module that breaks no rule of that workstream.

## Requirements

### Requirement: infrastructure-vocabulary · infrastructure folders form a closed vocabulary

`@by:person`

Infrastructure SHALL contain only the folders `adapters`, `adapter-interfaces` and `repository-implementations`, plus the emergent folders the architecture configuration declares. Files in `adapter-interfaces` SHALL be named `*.adapter-interface.ts`, files in `repository-implementations` `*.repository-implementation.ts`, and files in an emergent folder with the suffix it declares; the adapters layer names the files of `adapters`.

#### Scenario Outline: `<example>` breaks infrastructure-vocabulary

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | folder-outside-vocabulary | infrastructure-vocabulary |
  | wrong-suffix | infrastructure-vocabulary |
  | emergent-wrong-suffix | infrastructure-vocabulary |

### Requirement: repository-implements-interface · infrastructure repositories implement their interface

Every class in `infrastructure/repository-implementations`, abstract or concrete, SHALL reach a repository interface `XRepositoryInterface`: it declares `implements XRepositoryInterface`, or it extends a class of the same module's `infrastructure/repository-implementations` that reaches one. A concrete class is named `XRepositoryImplementation`.

#### Scenario Outline: `<example>` breaks repository-implements-interface

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                            |
  | ------------------------------ | ------------------------------- |
  | no-implements                  | repository-implements-interface |
  | extends-base-without-interface | repository-implements-interface |
  | named-by-technology            | repository-implements-interface |

### Requirement: infrastructure-imports-only-core · infrastructure imports only application and domain

`@by:person`

A file in infrastructure outside `adapters` SHALL import only infrastructure files outside `adapters`, application and domain files: never the adapters or the entry. The adapter is injected through its adapter interface.

#### Scenario Outline: `<example>` breaks infrastructure-imports-only-core

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule                             |
  | ----------------- | -------------------------------- |
  | imports-entry     | infrastructure-imports-only-core |
  | imports-adapter   | infrastructure-imports-only-core |

### Requirement: no-framework-import · infrastructure files import no framework package

A file in infrastructure outside `adapters` SHALL NOT import a framework package the architecture configuration vetoes for infrastructure. That list may be narrower than the core's.

#### Scenario Outline: `<example>` breaks no-framework-import

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                |
  | ------------------------- | ------------------- |
  | imports-framework-package | no-framework-import |

### Requirement: only-adapters-touch-environment · infrastructure adapters alone talk to the environment

`@by:person`

A file in `infrastructure/repository-implementations` or `infrastructure/adapter-interfaces` SHALL NOT use any global the configured platform provides: a repository composes adapters through their adapter interface, and the adapter is where the environment lives.

#### Scenario Outline: `<example>` breaks only-adapters-touch-environment

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | uses-platform-global | only-adapters-touch-environment |

### Requirement: repository-never-news-adapter · infrastructure repositories construct no adapter

No file in `infrastructure/repository-implementations` SHALL contain `new <Name>Adapter(`, in a constructor default or anywhere else: the adapter is injected, and the composition root is the entry.

#### Scenario Outline: `<example>` breaks repository-never-news-adapter

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                 | rule                          |
  | ----------------------- | ----------------------------- |
  | news-adapter-in-default | repository-never-news-adapter |
  | news-adapter-in-method  | repository-never-news-adapter |

### Requirement: infrastructure-names-the-role · infrastructure names every object by its role

No exported class and no file in infrastructure outside `adapters` SHALL be named with `Service`, `Helper`, `Util`, `Utils`, `Manager` or `Common`: an emergent object says what it does (`Paginator`, `Retrier`) and lives in the folder the configuration declares for its role.

#### Scenario Outline: `<example>` breaks infrastructure-names-the-role

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example            | rule                          |
  | ------------------ | ----------------------------- |
  | class-named-helper | infrastructure-names-the-role |
  | file-named-util    | infrastructure-names-the-role |

### Requirement: infrastructure-throws-domain-exceptions · infrastructure throws only domain exceptions

Every `throw new X(` in infrastructure outside `adapters` SHALL construct a class imported from a `domain/exceptions` file of its own module, or `ValidationException` from `shared`, and SHALL pass the caught error as `cause`: infrastructure translates the resource's failure into the business failure of its module that the client reads.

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

### Requirement: repository-returns-records · infrastructure repositories return records, not domain objects

`@by:person` [`@origin:2026-11-28-use-cases-hydrate-through-the-domain`](https://github.com/aquine-kujaruk/openspec-schemas/issues/204)

A repository implementation SHALL return the records its adapter validated and SHALL NOT construct or import an entity, aggregate or value object; the use case hydrates them through the domain.

#### Scenario Outline: `<example>` breaks repository-returns-records

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | repository-builds-entity | repository-returns-records |
  | repository-imports-entity | repository-returns-records |

### Requirement: repository-depends-on-adapter-interface · infrastructure repositories receive their adapters typed by the adapter interface

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

Every constructor parameter of a class in `infrastructure/repository-implementations` SHALL be typed by an `<Name>AdapterInterface` interface, never by another module's operation, and the file SHALL import nothing from `infrastructure/adapters`: a repository is a pure function of its adapter interfaces, so a test replaces them with fakes.

#### Scenario Outline: `<example>` breaks repository-depends-on-adapter-interface

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | typed-by-adapter-class | repository-depends-on-adapter-interface |
  | imports-adapter-file | repository-depends-on-adapter-interface |
  | imports-adapter-with-extension | repository-depends-on-adapter-interface |
  | typed-by-port | repository-depends-on-adapter-interface |

### Requirement: repository-parses-nothing · an adapter parses what it returns

`@by:person`

A class in `infrastructure/repository-implementations` SHALL call no record schema's `parse`: its adapters return records already parsed with the record schemas of their adapter interfaces, and what another module gives arrives through a saga as the use case's input.

#### Scenario Outline: `<example>` breaks repository-parses-nothing

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example | rule |
  | ------- | ---- |
  | repository-parses-adapter-output | repository-parses-nothing |

### Requirement: adapter-response-ends-in-response · what an adapter interface returns ends in Response

`@by:person` [`@origin:2026-11-30-names-say-what-they-are`](https://github.com/aquine-kujaruk/openspec-schemas/issues/260)

A type or schema an adapter interface declares for what its methods return SHALL end in `Response` (`WriteBoundaryRecordResponse`, `WriteBoundaryRecordResponseSchema`), as a schema-inferred type of the domain ends in `Params`.

#### Scenario Outline: `<example>` breaks adapter-response-ends-in-response

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                              |
  | -------------------------- | --------------------------------- |
  | adapter-returns-record     | adapter-response-ends-in-response |
