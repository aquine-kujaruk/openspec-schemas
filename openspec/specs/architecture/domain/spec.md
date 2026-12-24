# Build the domain layer

## Purpose

Entity, aggregate, value object, schema, exception and service. The domain is the business knowledge: rules, validation and the canonical representation of the concepts. It imports nothing from outside itself or the domain of `shared`. An aggregate is optional and born by need: it exists when several entities and value objects form a higher-order concept, never by obligation. A service is a stateless rule that crosses entities, named by the policy it implements, and the last resort after an instance method and a static one.

It receives the business problem (which concepts exist and which rules they obey) and, from `shared/domain`, the common value objects with their schemas, the validation helper (`validateSchema`) and the exception base (`DomainException`). It delivers to application the entities, aggregates and value objects with their methods, the schemas (`XSchema`, `XProps` and the enums of its closed sets), the services and the business exceptions (`XException`, each extending `DomainException` and carrying its cause); the outer layers read those same types and never mutate them.

Every rule is verified against the cases in `schemas/<schema>/workstreams/<workstream>/<layer>.examples.md`: under each rule, one case per way of breaking it, and a `reference` section. What the tools report on each case, file by file with the tools that reported it, is recorded in the case's `expect` block by `factory expect`, and every case is compared with that record. A case prefixed `todo.` is a known gap that the rule does not catch yet. The reference sections of the workstream and of the workstreams it depends on together form a correct module that breaks no rule of that workstream.

## Requirements

### Requirement: domain-vocabulary · domain is a closed vocabulary

The domain SHALL contain only the folders `entities`, `aggregates`, `value-objects`, `schemas`, `exceptions` and `services`, and every file in them SHALL carry its folder's suffix: `.entity.ts`, `.aggregate.ts`, `.value-object.ts`, `.schema.ts`, `.exceptions.ts`, `.service.ts`.

#### Scenario Outline: `<example>` breaks domain-vocabulary

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule              |
  | ------------------------- | ----------------- |
  | folder-outside-vocabulary | domain-vocabulary |
  | wrong-suffix              | domain-vocabulary |
  | rules-folder              | domain-vocabulary |

### Requirement: entity-validates-with-schema · domain entities, aggregates and value objects validate with their schema

`@by:person` [`@origin:2026-11-17-accept-explicit-import-extensions`](https://github.com/aquine-kujaruk/openspec-schemas/issues/117)

Every file in `entities`, `aggregates` or `value-objects` SHALL import its schema from `../schemas/<name>.schema` with or without a source extension and validate its props in the constructor with `validateSchema(this, XSchema, props)` from `shared/domain/schemas`: one validation path, one common validation exception that names the object and carries the schema error.

#### Scenario Outline: `<example>` breaks entity-validates-with-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example             | rule                         |
  | ------------------- | ---------------------------- |
  | no-schema           | entity-validates-with-schema |
  | parses-directly     | entity-validates-with-schema |
  | validates-elsewhere | entity-validates-with-schema |

### Requirement: domain-imports-only-domain · domain imports no other layer

A domain file SHALL import only domain files: never application, infrastructure or the entry.

#### Scenario Outline: `<example>` breaks domain-imports-only-domain

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule                       |
  | ---------------------- | -------------------------- |
  | imports-infrastructure | domain-imports-only-domain |

### Requirement: no-framework-import · domain imports no framework package

A domain file SHALL NOT import a framework package: any package, or subpath of one, that the architecture configuration vetoes for the core.

#### Scenario Outline: `<example>` breaks no-framework-import

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                |
  | ------------------------- | ------------------- |
  | imports-framework-package | no-framework-import |

### Requirement: no-environment · domain never touches the environment

A domain file SHALL NOT use any global the configured platform provides: the domain never touches the environment.

#### Scenario Outline: `<example>` breaks no-environment

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule           |
  | ----------------- | -------------- |
  | calls-environment | no-environment |

### Requirement: aggregate-composes-domain-objects · domain aggregates compose entities or value objects

Every file in `aggregates` SHALL import at least one entity or value object of its module or of `shared` and hold it as a property: an aggregate is a higher-order object born by need, never a renamed entity.

#### Scenario Outline: `<example>` breaks aggregate-composes-domain-objects

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule                              |
  | ---------------------- | --------------------------------- |
  | composes-nothing       | aggregate-composes-domain-objects |
  | imports-but-holds-none | aggregate-composes-domain-objects |

### Requirement: exception-extends-domain-exception · domain exceptions extend the common base

In every module, exactly one class across `domain/exceptions/*.exceptions.ts` SHALL extend `DomainException` from `shared/domain/exceptions`: the module's base. Every other class in those files SHALL reach the base through `extends`. Only `shared` declares `DomainException` itself. The exceptions of a module are its contract with the domain's client: one per business failure, the technical error in `cause`.

#### Scenario Outline: `<example>` breaks exception-extends-domain-exception

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example          | rule                               |
  | ---------------- | ---------------------------------- |
  | extends-error    | exception-extends-domain-exception |
  | extends-nothing  | exception-extends-domain-exception |
  | redeclares-base  | exception-extends-domain-exception |
  | two-module-bases | exception-extends-domain-exception |

### Requirement: closed-set-lives-in-schema · domain closed sets are enums declared in schemas

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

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

### Requirement: no-magic-closed-set-strings · domain compares closed sets through their enum

No core file SHALL compare a property named `status`, `type`, `kind`, `mode`, `state` or `code` with a string literal, nor switch over it with literal cases: the comparison names the enum member, so every branch is checkable.

#### Scenario Outline: `<example>` breaks no-magic-closed-set-strings

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                        |
  | ------------------------ | --------------------------- |
  | compares-status-literal  | no-magic-closed-set-strings |
  | switches-on-type-literal | no-magic-closed-set-strings |

### Requirement: domain-service-named-by-policy · domain services are named by the policy they implement

Every file in `services` SHALL export one class named `XService` where `X` names a business policy, never `Helper`, `Util`, `Manager`, `Common`, `Rules` or `Filters`: a domain service is a stateless rule that crosses entities, not a drawer of functions.

#### Scenario Outline: `<example>` breaks domain-service-named-by-policy

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example          | rule                           |
  | ---------------- | ------------------------------ |
  | named-helper     | domain-service-named-by-policy |
  | exports-no-class | domain-service-named-by-policy |

### Requirement: A reference module satisfies the whole layer

The reference module of the workstream that owns this layer, assembled from the `## reference` sections of its example files and of the workstreams it depends on, SHALL break no rule of that workstream.

#### Scenario: `reference` breaks no rule

- **GIVEN** the example `reference` <!-- referenceFolder -->
- **WHEN** every rule of the workstream is checked <!-- workstreamChecked -->
- **THEN** no file breaks any rule <!-- noBrokenFiles -->

### Requirement: class-name-carries-role · domain classes carry their role in their exported name

`@by:person` [`@origin:2026-11-27-domain-contracts-and-topology`](https://github.com/aquine-kujaruk/openspec-schemas/issues/177)

Every class exported from a file in `entities`, `aggregates` or `value-objects` SHALL end in the role its folder names: `XEntity`, `XAggregate`, `XValueObject`. The file name and the class name say the same thing, so a reader never has to open the file to know what the class is.

#### Scenario Outline: `<example>` breaks class-name-carries-role

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                    |
  | ------------------------- | ----------------------- |
  | entity-without-role       | class-name-carries-role |
  | aggregate-without-role    | class-name-carries-role |
  | value-object-without-role | class-name-carries-role |

### Requirement: schema-validates-at-runtime · domain schemas declare a runtime schema

`@by:agent` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

Every file in `schemas` SHALL declare at least one runtime schema, a constant named `XSchema`, and infer its types from it where the shapes match; the schema is exported only when another file uses it. A type that describes a function may stay hand-written next to it. The shared validation helper that exports `validateSchema` is exempt. A file of TypeScript types alone validates nothing, though its name says it does.

#### Scenario Outline: `<example>` breaks schema-validates-at-runtime

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example          | rule                        |
  | ---------------- | --------------------------- |
  | type-only-schema | schema-validates-at-runtime |
  | interface-schema | schema-validates-at-runtime |

### Requirement: value-object-holds-several-values · value objects hold a coherent set of values

`@by:person` [`@origin:2026-11-27-domain-contracts-and-topology`](https://github.com/aquine-kujaruk/openspec-schemas/issues/177)

The schema a value object validates with SHALL NOT be a `z.object` of exactly one key. A value of one field is a validated field of its owner's schema, not a class that wraps it; an empty `z.object({})` is a scaffold not yet filled in.

#### Scenario Outline: `<example>` breaks value-object-holds-several-values

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example              | rule                              |
  | -------------------- | --------------------------------- |
  | single-value-wrapper | value-object-holds-several-values |

### Requirement: domain-helpers-are-private · a domain file declares only its class

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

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

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

A closed set a file of `domain/schemas` declares as a constant object (`export const PathKind = { … } as const`) SHALL be validated in the same file by the schema package's enum form built from it (`z.enum(PathKind)`).

#### Scenario Outline: `<example>` breaks closed-set-validated-by-schema

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                           |
  | ------------------------------ | ------------------------------ |
  | closed-set-without-enum-schema | closed-set-validated-by-schema |

### Requirement: inferred-type-ends-in-params · a type inferred from a schema ends in Params

`@by:person` [`@origin:2026-11-30-names-say-what-they-are`](https://github.com/aquine-kujaruk/openspec-schemas/issues/260)

A type declared with `z.infer`, `z.input` or `z.output` SHALL end in `Params`, so that a reader knows at a glance it comes from a schema: `WriteRequestParams`, `ReleaseWorkOrderParams`. The variable that holds it stays `props` in a constructor.

#### Scenario Outline: `<example>` breaks inferred-type-ends-in-params

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                 | rule                         |
  | ----------------------- | ---------------------------- |
  | inferred-type-props     | inferred-type-ends-in-params |
  | inferred-type-bare-name | inferred-type-ends-in-params |

### Requirement: constructor-takes-only-props · a domain object is built from its props alone

`@by:person` [`@origin:2026-11-30-domain-rules-catch-corruption`](https://github.com/aquine-kujaruk/openspec-schemas/issues/251)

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

`@by:person` [`@origin:2026-11-30-domain-rules-catch-corruption`](https://github.com/aquine-kujaruk/openspec-schemas/issues/251)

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
