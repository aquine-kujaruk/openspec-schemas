# implementer Specification

## Purpose

The implementer of a schema: the phase that generates the product's code and checks it while generating. It is split into workstreams, units of change that can be built and tested in isolation. Which workstream waits for which is configuration. By default, map workstreams run in parallel and reduce workstreams integrate the ones they depend on, and a project may chain them in sequence instead. Each workstream owns the rules, examples, step adapters, generated tests and skill of its layers. The implementer reads the dependency graph from its configuration and its defaults from the schema, which a project configuration may override.

## Requirements

### Requirement: The implementer declares its workstreams and their dependencies

[`@origin:2026-11-16-e2e-and-spikes-for-the-web`](https://github.com/aquine-kujaruk/openspec-schemas/issues/107)

Every workstream SHALL declare its layers in the `workstream.ts` of its folder, `workstreams/<workstream>/` under the schema that names it or under the core that lists it, and the configuration's `workstreams` section SHALL list every workstream with the workstreams it depends on. Loading the implementer SHALL fail, naming the workstreams involved, when the configuration and the folders disagree, when a dependency names no declared workstream, or when the dependencies form a cycle.

#### Scenario Outline: a dependency on the unknown workstream `<dependency>` is rejected

- **GIVEN** workstream `<workstream>` depends on `<dependency>` <!-- workstreamDependsOn -->
- **AND** no workstream is named `<dependency>` <!-- noWorkstreamNamed -->
- **WHEN** the implementer is loaded <!-- implementerLoaded -->
- **THEN** loading fails naming `<workstream>` and `<dependency>` <!-- loadingFailsNaming -->

##### Examples:

  | workstream | dependency |
  | ---------- | ---------- |
  | modules    | adaptres   |

#### Scenario Outline: the workstream folder `<workstream>` missing from the configuration is rejected

- **GIVEN** the folder of workstream `<workstream>` exists <!-- workstreamFolderExists -->
- **AND** the configuration's `workstreams` section does not list `<workstream>` <!-- configurationOmitsWorkstream -->
- **WHEN** the implementer is loaded <!-- implementerLoaded -->
- **THEN** loading fails naming workstream `<workstream>` <!-- loadingFailsNamingWorkstream -->

##### Examples:

  | workstream |
  | ---------- |
  | adapters   |

#### Scenario Outline: workstreams `<workstream>` and `<dependency>` that depend on each other are rejected

- **GIVEN** workstreams `<workstream>` and `<dependency>` depend on each other <!-- mutualDependency -->
- **WHEN** the implementer is loaded <!-- implementerLoaded -->
- **THEN** loading fails naming the cycle `<cycle>` <!-- loadingFailsNamingCycle -->

##### Examples:

  | workstream | dependency | cycle                         |
  | ---------- | ---------- | ----------------------------- |
  | adapters   | modules    | adapters → modules → adapters |

### Requirement: Workstreams run in dependency order

[`@origin:2026-11-16-e2e-and-spikes-for-the-web`](https://github.com/aquine-kujaruk/openspec-schemas/issues/107)

A workstream SHALL start only after every workstream it depends on in the configured topology has finished. Workstreams with no dependency path between them MAY run at the same time.

#### Scenario Outline: `<workstream>` waits for `<dependency>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** the implementer orders them for a change <!-- workstreamsOrdered -->
- **THEN** `<workstream>` starts only after `<dependency>` has finished <!-- startsAfter -->

##### Examples:

  | workstream | dependency     |
  | ---------- | -------------- |
  | modules    | app-domain     |
  | modules    | infrastructure |
  | modules    | adapters       |

#### Scenario Outline: `<workstream>` and `<other>` may run at the same time

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** the implementer orders them for a change <!-- workstreamsOrdered -->
- **THEN** `<workstream>` and `<other>` may run at the same time <!-- mayRunTogether -->

##### Examples:

  | workstream     | other          |
  | -------------- | -------------- |
  | app-domain     | infrastructure |
  | infrastructure | adapters       |

#### Scenario Outline: a project configuration in sequence makes `<workstream>` wait for `<dependency>`

- **GIVEN** the project configuration chains the workstreams `<sequence>` <!-- projectChainsWorkstreams -->
- **WHEN** the implementer orders them for a change <!-- workstreamsOrdered -->
- **THEN** `<workstream>` starts only after `<dependency>` has finished <!-- startsAfter -->

##### Examples:

  | sequence                                                 | workstream     | dependency     |
  | -------------------------------------------------------- | -------------- | -------------- |
  | app-domain, infrastructure, adapters, modules            | infrastructure | app-domain     |
  | app-domain, infrastructure, adapters, modules            | adapters       | infrastructure |

### Requirement: Every layer belongs to exactly one workstream

[`@origin:2026-11-15-share-the-clean-core`](https://github.com/aquine-kujaruk/openspec-schemas/issues/102)

Every layer of the architecture SHALL be owned by exactly one workstream. Loading the implementer SHALL fail, naming the layer, when no workstream or more than one workstream claims it.

#### Scenario Outline: layer `<layer>` claimed by `<claimants>` is rejected

- **GIVEN** layer `<layer>` is claimed by `<claimants>` <!-- layerClaimedBy -->
- **WHEN** the implementer is loaded <!-- implementerLoaded -->
- **THEN** loading fails naming layer `<layer>` <!-- loadingFailsNamingLayer -->

##### Examples:

  | layer   | claimants                  |
  | ------- | -------------------------- |
  | domain  | app-domain, infrastructure |
  | modules | no workstream              |

#### Scenario Outline: layer `<layer>` belongs to `<workstream>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** the owner of layer `<layer>` is looked up <!-- layerOwnerLookedUp -->
- **THEN** its owner is workstream `<workstream>` <!-- layerOwner -->

##### Examples:

  | layer          | workstream     |
  | -------------- | -------------- |
  | acceptance     | app-domain     |
  | application    | app-domain     |
  | domain         | app-domain     |
  | infrastructure | infrastructure |
  | adapters       | adapters       |
  | modules        | modules        |

### Requirement: A workstream folder holds everything its agent reads

[`@origin:2026-11-16-e2e-and-spikes-for-the-web`](https://github.com/aquine-kujaruk/openspec-schemas/issues/107)

For every layer a workstream owns, the workstream's folder (`workstreams/<workstream>/` under its schema or under its core) SHALL hold that layer's rules (`<layer>.rules.ts`), examples (`<layer>.examples.md`), step adapter (`<layer>.feature.steps.ts`) and generated tests (`<layer>.feature.test.ts`). Every workstream folder SHALL hold the workstream's declaration (`workstream.ts`) and its skill (`SKILL.md`). This repository's tests SHALL fail naming the path of a missing file.

#### Scenario Outline: `<path>` is missing

- **GIVEN** workstream `<workstream>` owns layer `<layer>` <!-- workstreamOwnsLayer -->
- **AND** its folder lacks `<file>` <!-- folderLacks -->
- **WHEN** this repository's tests run <!-- archTestRuns -->
- **THEN** it fails naming `<path>` <!-- failsNamingPath -->

##### Examples:

  | workstream | layer  | file               | path                                                                      |
  | ---------- | ------ | ------------------ | ------------------------------------------------------------------------- |
  | app-domain | domain | domain.examples.md | schemas/shared/cores/clean-core/workstreams/app-domain/domain.examples.md |

#### Scenario Outline: workstream `<workstream>` without a skill

- **GIVEN** workstream `<workstream>` has no skill in its folder <!-- workstreamWithoutSkill -->
- **WHEN** this repository's tests run <!-- archTestRuns -->
- **THEN** it fails naming `<path>` <!-- failsNamingPath -->

##### Examples:

  | workstream | path                                                           |
  | ---------- | -------------------------------------------------------------- |
  | modules    | schemas/shared/cores/clean-core/workstreams/modules/SKILL.md   |

### Requirement: A workstream can be checked alone

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

`factory line check --workstream <workstream> [--module <module>]` SHALL evaluate the rules of the layers that workstream owns, its own whole-product rules and the checks of every workstream it depends on, transitively, and no other rule. When a module is given, it SHALL report only files of that module. When the workstream is unknown, it SHALL exit with status 2 and list the declared workstreams.

#### Scenario Outline: `<workstream>` evaluates `<rule>`

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `factory line check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** rule `<rule>` is evaluated <!-- ruleEvaluated -->

##### Examples:

  | workstream     | rule                         |
  | -------------- | ---------------------------- |
  | app-domain     | entity-validates-with-schema |
  | infrastructure | repository-depends-on-adapter-interface    |
  | adapters       | adapter-implements-interface       |
  | modules        | modules-are-isolated         |
  | modules        | entity-validates-with-schema |

#### Scenario Outline: `<workstream>` leaves `<rule>` out

- **GIVEN** the default workstreams of the implementer <!-- defaultWorkstreams -->
- **WHEN** `factory line check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** rule `<rule>` is not evaluated <!-- ruleNotEvaluated -->

##### Examples:

  | workstream     | rule                            |
  | -------------- | ------------------------------- |
  | app-domain     | repository-implements-interface |
  | infrastructure | use-case-is-class-with-execute  |
  | infrastructure | adapter-implements-interface          |
  | adapters       | repository-depends-on-adapter-interface       |

#### Scenario Outline: `<workstream>` checked on module `<module>`

- **WHEN** `factory line check --workstream <workstream> --module <module>` runs <!-- workstreamCheckRunsOnModule -->
- **THEN** only files of module `<module>` are reported <!-- filesReportedOfModule -->

##### Examples:

  | workstream | module  |
  | ---------- | ------- |
  | app-domain | billing |

#### Scenario Outline: the unknown workstream `<workstream>`

- **WHEN** `factory line check --workstream <workstream>` runs <!-- workstreamCheckRuns -->
- **THEN** it exits with status `<status>` listing `<declared>` <!-- exitsListing -->

##### Examples:

  | workstream | status | declared                                                 |
  | ---------- | ------ | -------------------------------------------------------- |
  | nothing    | 2      | app-domain, infrastructure, adapters, modules            |

### Requirement: Project configuration overrides the implementer's defaults

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @by:person -->

The implementer SHALL read its defaults from the definition of the schema (`schemas/<schema>/schema.ts`). When the repository root holds `factory.config.ts`, the implementer SHALL apply that file over the defaults:

- a value the file sets SHALL replace the default
- a section the file sets SHALL be merged key by key
- a value the file leaves out SHALL keep its default

#### Scenario Outline: the project sets `<setting>` to `<override>`

- **GIVEN** the default of `<setting>` is `<default>` <!-- settingDefault -->
- **AND** the project configuration sets `<setting>` to `<override>` <!-- projectSets -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<setting>` is `<resolved>` <!-- settingResolved -->

##### Examples:

  | setting          | default | override | resolved |
  | ---------------- | ------- | -------- | -------- |
  | modules          | src/*   | src/v3/* | src/v3/* |
  | review.threshold | 0.53    | 0.9      | 0.9      |

#### Scenario Outline: `<setting>` keeps its default when the project sets only `<changed>`

- **GIVEN** the default of `<setting>` is `<default>` <!-- settingDefault -->
- **AND** the project configuration sets only `<changed>` to `<override>` <!-- projectSetsOnly -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<setting>` keeps its default `<default>` <!-- settingKeepsDefault -->

##### Examples:

  | setting          | default | changed          | override |
  | ---------------- | ------- | ---------------- | -------- |
  | review.spanLines | 40      | review.threshold | 0.9      |

#### Scenario Outline: without a project configuration `<setting>` is `<default>`

- **GIVEN** the default of `<setting>` is `<default>` <!-- settingDefault -->
- **AND** the repository root holds no project configuration <!-- noProjectConfiguration -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<setting>` keeps its default `<default>` <!-- settingKeepsDefault -->

##### Examples:

  | setting | default |
  | ------- | ------- |
  | modules | src/*   |

### Requirement: Acceptance tests are generated from the product specs

`@by:person`

For every product spec under the configured product specs root (`productSpecs`, by default `openspec/specs/<module>/<use-case>/spec.md`), `factory gauge make` SHALL do three things. It SHALL convert the spec to plain Gherkin, run feat2test into the configured acceptance root writing `<module>/<use-case>.feature.test.ts`, and keep `<module>/<use-case>.feature.steps.ts`. `factory gauge make --check` SHALL fail when a generated acceptance test is older than its spec.

#### Scenario Outline: the product spec `<spec>` generates `<tests>` tests

- **GIVEN** the product specs root `<root>` <!-- productSpecsRoot -->
- **AND** the product spec `<spec>` with `<tests>` Examples rows <!-- productSpecWithRows -->
- **WHEN** `factory gauge make` runs <!-- generateRuns -->
- **THEN** `<test>` holds `<tests>` tests <!-- generatedTestHolds -->
- **AND** the step adapter `<steps>` exists <!-- stepAdapterExists -->

##### Examples:

  | root                                | spec                                          | tests | test                                          | steps                                          |
  | ----------------------------------- | --------------------------------------------- | ----- | --------------------------------------------- | ---------------------------------------------- |
  | openspec/specs/*/*/spec.md          | openspec/specs/demo/do-thing/spec.md          | 2     | test/acceptance/demo/do-thing.feature.test.ts | test/acceptance/demo/do-thing.feature.steps.ts |
  | openspec/specs/examples/*/*/spec.md | openspec/specs/examples/demo/do-thing/spec.md | 2     | test/acceptance/demo/do-thing.feature.test.ts | test/acceptance/demo/do-thing.feature.steps.ts |

#### Scenario: a product spec changed after generation is stale

- **GIVEN** the product spec `openspec/specs/demo/do-thing/spec.md` was generated <!-- productSpecGenerated -->
- **AND** an Examples row is added to it <!-- examplesRowAdded -->
- **WHEN** `factory gauge make --check` runs <!-- generateCheckRuns -->
- **THEN** it exits non-zero <!-- exitsNonZero -->

### Requirement: The implementer prepares the configured roots before any workstream

`@by:agent` [`@origin:2026-11-17-unit-test-zone`](https://github.com/aquine-kujaruk/openspec-schemas/issues/155)

The configuration SHALL name the roots the product lives in (`modules`, `acceptance`, `integration`, `unit`, `entry`), and `factory line prepare` SHALL create every configured root that does not exist. The implementer skill SHALL make prepare its first step, before seams and workstreams.

#### Scenario Outline: the missing root `<root>` is created from `<setting>`

- **GIVEN** the configuration sets `<setting>` to `<value>` <!-- configurationSets -->
- **AND** the directory `<root>` does not exist <!-- directoryMissing -->
- **WHEN** `factory line prepare` runs <!-- prepareRuns -->
- **THEN** the directory `<root>` exists <!-- directoryExists -->

##### Examples:

  | setting     | value            | root             |
  | ----------- | ---------------- | ---------------- |
  | modules     | src/*            | src              |
  | modules     | packages/*       | packages         |
  | acceptance  | test/acceptance  | test/acceptance  |
  | integration | test/integration | test/integration |
  | unit        | test/unit        | test/unit        |

### Requirement: Prepare lays the agreed base and touches nothing that exists

`@by:person`

When it creates the module root, `factory line prepare` SHALL lay the base the configuration declares (`base`, directories under the module root) or, without one, a `shared` module with `domain`, `application` and `infrastructure`. It SHALL touch no directory that exists, so running it twice changes nothing.

#### Scenario Outline: the module root `<root>` gets the base `<base>`

- **GIVEN** the configuration sets `modules` to `<value>` and `base` to `<base>` <!-- configurationSetsBase -->
- **AND** the directory `<root>` does not exist <!-- directoryMissing -->
- **WHEN** `factory line prepare` runs <!-- prepareRuns -->
- **THEN** the directories `<created>` exist under `<root>` <!-- directoriesExistUnder -->

##### Examples:

  | value      | base                     | root     | created                                             |
  | ---------- | ------------------------ | -------- | --------------------------------------------------- |
  | src/*      | default                  | src      | shared/domain, shared/application, shared/infrastructure |
  | modules/*  | shared/domain, core/lib  | modules  | shared/domain, core/lib                             |

#### Scenario Outline: an existing root `<root>` is left as it is

- **GIVEN** the directory `<root>` exists with the file `<file>` <!-- directoryExistsWith -->
- **WHEN** `factory line prepare` runs <!-- prepareRuns -->
- **THEN** `<root>` holds exactly `<file>` <!-- directoryHoldsExactly -->

##### Examples:

  | root | file         |
  | ---- | ------------ |
  | src  | src/main.ts  |

### Requirement: Module rules hold whatever the module root contains

`@by:person`

The rules that relate modules to one another (`modules-are-isolated`, `shared-imports-no-module`) SHALL be defined over the configured module root as patterns, not by enumerating the directories present when the implementer loads, so that `factory line check` reports the same rule ids with an empty root, with one module and with many.

#### Scenario Outline: the module rules exist with `<modules>` modules

- **GIVEN** the module root holds `<modules>` module directories <!-- moduleRootHolds -->
- **WHEN** the rule ids of the implementer are listed <!-- ruleIdsListed -->
- **THEN** the list includes `modules-are-isolated` and `shared-imports-no-module` <!-- listIncludesModuleRules -->

##### Examples:

  | modules |
  | ------- |
  | 0       |
  | 1       |
  | 3       |

### Requirement: The command's own tests are generated from its specs as changes in implementation leave them

`@by:person` [`@origin:2026-12-01-artifacts-are-declared`](https://github.com/aquine-kujaruk/openspec-schemas/issues/272)

In the repository the command is developed in, generation SHALL write the tests of each spec as that spec will stand once the changes in implementation are archived, so that a delta spec of a change being built has its tests without being copied into the consolidated specs. A change in implementation SHALL contribute only the delta specs proved by its phases up to the one it is building, so that a delta spec a later phase proves waits for that phase. A change that is ready but whose implementation has not started SHALL NOT change the generated tests.

#### Scenario Outline: a `<readiness>` change adding `<added>` scenario(s) to `<spec>` leaves `<generated>` generated for it

- **GIVEN** the command's repository with `<standing>` scenario(s) in the spec `<spec>` <!-- repositorySpecWithScenarios -->
- **AND** a `<readiness>` change whose delta adds `<added>` scenario(s) to `<spec>` <!-- changeAddingScenarios -->
- **WHEN** the tests are generated <!-- generateTests -->
- **THEN** `<generated>` scenario(s) are generated for `<spec>` <!-- scenariosGeneratedFor -->

##### Examples:

  | standing | readiness                                      | added | spec        | generated |
  | -------- | ---------------------------------------------- | ----- | ----------- | --------- |
  | 2        | in implementation                              | 1     | flow/verify | 3         |
  | 2        | in implementation, its delta proved by a later phase | 1     | flow/verify | 2         |
  | 2        | ready, not started                             | 1     | flow/verify | 2         |
  | 2        | not ready                                      | 1     | flow/verify | 2         |

### Requirement: Every scaffold renders into a file its layer accepts

`@by:person` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

A layer's examples MAY hold scaffolds, one per kind, in a section of their own. For every scaffold, this repository's tests SHALL render it with a sample name and module, and SHALL fail naming the scaffold when the rendered file is not at the path its layer's vocabulary gives that kind, or breaks a rule of its layer that reads that file alone.

#### Scenario Outline: the `<kind>` scaffold of `<layer>` renders `<path>`

- **GIVEN** the scaffold of kind `<kind>` in the examples of layer `<layer>` <!-- scaffoldOfKind -->
- **WHEN** it is rendered with name `<name>` in module `<module>` <!-- scaffoldRendered -->
- **THEN** the file `<path>` passes rule `<rule>` <!-- renderedFilePasses -->

##### Examples:

  | kind                 | layer          | name       | module  | path                                                               | rule                         |
  | -------------------- | -------------- | ---------- | ------- | ------------------------------------------------------------------ | ---------------------------- |
  | schema               | domain         | Invoice    | billing | src/billing/domain/schemas/invoice.schema.ts                       | domain-vocabulary            |
  | entity               | domain         | Invoice    | billing | src/billing/domain/entities/invoice.entity.ts                      | entity-validates-with-schema |
  | repository-interface | application    | Invoice    | billing | src/billing/application/repository-interfaces/invoice.repository-interface.ts | application-vocabulary |
  | adapter-interface    | infrastructure | Invoice    | billing | src/billing/infrastructure/adapter-interfaces/invoice.adapter-interface.ts                      | infrastructure-vocabulary    |
  | mutation             | framework      | PayInvoice | billing | src/billing/framework/mutations/pay-invoice.mutation.ts            | query-bridges-use-case       |

#### Scenario Outline: a `<kind>` scaffold that breaks `<rule>` fails the tests

- **GIVEN** the scaffold of kind `<kind>` in the examples of layer `<layer>` renders a file that breaks rule `<rule>` <!-- scaffoldBreaksRule -->
- **WHEN** this repository's tests run <!-- archTestRuns -->
- **THEN** it fails naming the `<kind>` scaffold of `<layer>` <!-- failsNamingScaffold -->

##### Examples:

  | kind   | layer  | rule                         |
  | ------ | ------ | ---------------------------- |
  | entity | domain | entity-validates-with-schema |

### Requirement: A project declares its products by folder

`@by:person` [`@origin:2026-12-06-e2e-inside-the-product`](https://github.com/aquine-kujaruk/openspec-schemas/issues/335)

Each entry of `products` in `factory.config.ts` SHALL declare one product with its folder (`root`), its schema and its own settings. A product's configuration SHALL resolve from its schema's defaults, then the project's top level, then its own entry, with its roots relative to its folder, the end-to-end root among them. Without `products`, the project SHALL have one product at the repository root.

#### Scenario Outline: the product `<product>` resolves `<setting>` to `<resolved>`

- **GIVEN** the project declares the product `<product>` at `<root>` with the schema `<schema>` <!-- projectDeclaresProduct -->
- **AND** the product `<product>` sets `<setting>` to `<override>` <!-- productSets -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<setting>` of the product `<product>` is `<resolved>` <!-- productSettingResolved -->

##### Examples:

  | product | root        | schema        | setting    | override        | resolved                     |
  | ------- | ----------- | ------------- | ---------- | --------------- | ---------------------------- |
  | api     | apps/api    | clean-backend | modules    | src/*           | apps/api/src/*               |
  | worker  | apps/worker | clean-backend | modules    | lib/*           | apps/worker/lib/*            |
  | api     | apps/api    | clean-backend | acceptance | test/acceptance | apps/api/test/acceptance     |
  | web     | apps/web    | clean-react   | e2e        | test/e2e        | apps/web/test/e2e            |
  | shop    | apps/shop   | clean-react   | e2e        | journeys        | apps/shop/journeys           |

#### Scenario Outline: without products the project has the one product `<root>`

- **GIVEN** the project configuration declares no products <!-- noProductsDeclared -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** the project has one product at `<root>` whose `<setting>` is `<resolved>` <!-- singleProductAt -->

##### Examples:

  | root | setting | resolved |
  | ---- | ------- | -------- |
  | .    | modules | src/*    |

### Requirement: Each product's specs and acceptance tests live under that product

`@by:agent` [`@origin:2026-12-01-factory-runs-on-clean-backend`](https://github.com/aquine-kujaruk/openspec-schemas/issues/283)

`@by:agent`

In a project with products, the product specs root of a product SHALL default to `openspec/specs/<product>/<module>/<use-case>/spec.md`, and `factory gauge make` SHALL write the acceptance tests of a product's specs into that product's acceptance root, never into another product's.

#### Scenario Outline: the spec `<spec>` of `<product>` generates `<test>`

- **GIVEN** the project declares the product `<product>` at `<root>` with the schema `<schema>` <!-- projectDeclaresProduct -->
- **AND** the product spec `<spec>` with `<tests>` Examples rows <!-- productSpecWithRows -->
- **WHEN** `factory gauge make` runs <!-- generateRuns -->
- **THEN** `<test>` holds `<tests>` tests <!-- generatedTestHolds -->

##### Examples:

  | product | root        | schema        | spec                                         | tests | test                                                      |
  | ------- | ----------- | ------------- | -------------------------------------------- | ----- | --------------------------------------------------------- |
  | api     | apps/api    | clean-backend | openspec/specs/api/orders/list/spec.md       | 2     | apps/api/test/acceptance/orders/list.feature.test.ts      |
  | worker  | apps/worker | clean-backend | openspec/specs/worker/billing/charge/spec.md | 1     | apps/worker/test/acceptance/billing/charge.feature.test.ts |

### Requirement: Checks run over each product alone

`@by:person` [`@origin:2026-11-15-products-per-folder`](https://github.com/aquine-kujaruk/openspec-schemas/issues/94)

`factory line check` SHALL run each product's rules over that product's folder with that product's schema, and a rule broken in one product SHALL fail only that product.

#### Scenario Outline: a rule broken in `<broken>` fails `<failing>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a file in the product `<broken>` breaks one of its rules <!-- productBreaksRule -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** the products that fail are `<failing>` <!-- failingProducts -->

##### Examples:

  | products    | broken | failing |
  | ----------- | ------ | ------- |
  | api, worker | api    | api     |
  | api, worker | worker | worker  |

### Requirement: A schema picks the platform whose globals are the environment

[`@origin:2026-11-15-share-the-clean-core`](https://github.com/aquine-kujaruk/openspec-schemas/issues/102)

The defaults of a schema SHALL name one platform, and the globals that platform lists SHALL be the environment the rules keep out of every layer that may not reach it. The command SHALL know the platforms `node` and `web`, and a project configuration MAY name either.

#### Scenario Outline: on the platform `<platform>` the global `<global>` is `<environment>`

- **GIVEN** a schema whose platform is `<platform>` <!-- schemaPlatform -->
- **WHEN** the environment rules are composed <!-- environmentRulesComposed -->
- **THEN** the global `<global>` is `<environment>` <!-- globalIsEnvironment -->

##### Examples:

  | platform | global   | environment                 |
  | -------- | -------- | --------------------------- |
  | node     | process  | part of the environment     |
  | web      | document | part of the environment     |
  | web      | process  | not part of the environment |
  | node     | document | not part of the environment |

### Requirement: A schema's own workstreams join its core's in one topology

`@by:person` [`@origin:2026-11-21-one-react-workstream`](https://github.com/aquine-kujaruk/openspec-schemas/issues/170)

The workstreams a schema adds SHALL be ordered together with the workstreams of its core: each one waits for the workstreams the schema's defaults name, and a workstream of the core waits, besides its own dependencies, for the ones the schema adds to it. Every layer a schema adds SHALL be owned by exactly one of the schema's own workstreams, and a schema that adds a framework SHALL add it as one workstream that owns every layer of it.

#### Scenario Outline: in `<schema>`, `<workstream>` waits for `<dependency>`

- **GIVEN** the default workstreams of the schema `<schema>` <!-- defaultWorkstreamsOfSchema -->
- **WHEN** the implementer orders them for a change <!-- workstreamsOrdered -->
- **THEN** `<workstream>` starts only after `<dependency>` has finished <!-- startsAfter -->

##### Examples:

  | schema      | workstream  | dependency  |
  | ----------- | ----------- | ----------- |
  | clean-react | modules     | app-domain  |

#### Scenario Outline: in `<schema>`, `<workstream>` and `<other>` may run at the same time

- **GIVEN** the default workstreams of the schema `<schema>` <!-- defaultWorkstreamsOfSchema -->
- **WHEN** the implementer orders them for a change <!-- workstreamsOrdered -->
- **THEN** `<workstream>` and `<other>` may run at the same time <!-- mayRunTogether -->

##### Examples:

  | schema      | workstream | other          |
  | ----------- | ---------- | -------------- |
  | clean-react | react      | app-domain     |
  | clean-react | react      | infrastructure |
  | clean-react | react      | adapters       |
  | clean-react | react      | modules        |

#### Scenario Outline: in `<schema>`, layer `<layer>` belongs to `<workstream>`

- **GIVEN** the default workstreams of the schema `<schema>` <!-- defaultWorkstreamsOfSchema -->
- **WHEN** the owner of layer `<layer>` is looked up <!-- layerOwnerLookedUp -->
- **THEN** its owner is workstream `<workstream>` <!-- layerOwner -->

##### Examples:

  | schema      | layer     | workstream  |
  | ----------- | --------- | ----------- |
  | clean-react | ui        | react       |
  | clean-react | framework | react       |
  | clean-react | domain    | app-domain  |
  | clean-react | modules   | modules     |

### Requirement: Whole-product checks belong to no workstream

`@by:person` [`@origin:2026-12-04-type-check-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/309)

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

### Requirement: The end-to-end tests of a web product run through the command

`@by:person` [`@origin:2026-12-24-e2e-proves-the-server`](https://github.com/aquine-kujaruk/openspec-schemas/issues/369)

For a product of any platform, `factory gauge run e2e [--module <module>] [--report <file>]` SHALL run the pinned test tool with telemetry off. It SHALL run the tool in the product's folder, where its `e2e.config.ts` sits, over the product's end-to-end tests: the end-to-end root, `test/e2e` inside that folder by default, in a product whose modules are folders, and the end-to-end tests of every module, `<modules>/<module>/test/e2e` by default, in a product with module packages. With `--module` it SHALL run only that module's end-to-end root. It SHALL exit 0 on success, 1 on test failure, or 2 with the cause when the run cannot start. A product that is not `web` and holds no end-to-end test SHALL print that it has none and exit 0 without the tool; a `web` product SHALL run the tool even then. When the tool is missing it SHALL exit 2 naming the packages to add: `e2e` alone for a product that is not `web`, since a server needs no browser engine and no model.

#### Scenario Outline: on a `<platform>` product, the tool exiting `<tool>` makes `factory gauge run e2e` exit `<status>`

- **GIVEN** a product of platform `<platform>` with end-to-end tests <!-- productOfPlatformWithE2e -->
- **AND** the end-to-end tool exits with `<tool>` <!-- e2eToolExits -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** it exits with status `<status>` <!-- e2eCommandExit -->

##### Examples:

  | platform | tool | status |
  | -------- | ---- | ------ |
  | web      | 0    | 0      |
  | web      | 1    | 1      |
  | web      | 2    | 2      |
  | web      | 3    | 2      |
  | node     | 0    | 0      |
  | node     | 1    | 1      |
  | node     | 3    | 2      |

#### Scenario Outline: the web product at `<root>` with its end-to-end root at `<setting>` runs the tool over `<folder>`

- **GIVEN** a web product at `<root>` whose `e2e` is `<setting>` <!-- webProductWithE2eRoot -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** the tool runs in `<root>` over `<folder>` <!-- toolRunsIn -->

##### Examples:

  | root     | setting  | folder   |
  | -------- | -------- | -------- |
  | .        | test/e2e | test/e2e |
  | apps/web | test/e2e | test/e2e |
  | apps/web | journeys | journeys |

#### Scenario Outline: the web product at `<root>` with module packages `<packages>` runs `<command>` over `<selection>`

- **GIVEN** a web product at `<root>` with module packages `<packages>` <!-- webProductWithModulePackages -->
- **WHEN** `factory <command>` runs <!-- gaugeCommandRuns -->
- **THEN** the tool runs in `<root>` over `<selection>` <!-- toolRunsIn -->

##### Examples:

  | root     | packages | command                       | selection                  |
  | -------- | -------- | ----------------------------- | -------------------------- |
  | apps/web | on       | gauge run e2e                 | src/*/test/e2e/**/*.e2e.ts |
  | apps/web | on       | gauge run e2e --module orders | src/orders/test/e2e        |
  | .        | on       | gauge run e2e --module orders | src/orders/test/e2e        |
  | apps/web | off      | gauge run e2e --module orders | test/e2e/orders            |

#### Scenario Outline: a `<platform>` product with no end-to-end test makes `factory gauge run e2e` `<outcome>`

- **GIVEN** a product of platform `<platform>` with no end-to-end test <!-- productOfPlatformWithoutE2e -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** it `<outcome>` <!-- e2eCommandOutcome -->

##### Examples:

  | platform | outcome                                             |
  | -------- | --------------------------------------------------- |
  | node     | exits 0 without running the tool                    |
  | web      | runs the tool and exits with what the tool decides  |

#### Scenario Outline: a `<platform>` product with end-to-end tests and no tool is told to add `<packages>`

- **GIVEN** a product of platform `<platform>` with end-to-end tests <!-- productOfPlatformWithE2e -->
- **AND** a project without the end-to-end tool <!-- projectWithoutE2eTool -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** it exits 2 naming `<packages>` <!-- e2eCommandNamesPackages -->

##### Examples:

  | platform | packages                          |
  | -------- | --------------------------------- |
  | node     | e2e                               |
  | web      | e2e, @e2e-dev/web, @e2e-dev/acp   |

### Requirement: Whole-product checks see the same product the zones see

`@by:agent` [`@origin:2026-11-28-change-control-review-fixes`](https://github.com/aquine-kujaruk/openspec-schemas/issues/185)

`no-unused-files`, `no-unused-exports` and `duplication-below-threshold` SHALL leave out every path the configuration lists under `ignore`, as the zones of the workstreams do, and `no-unused-files` and `no-unused-exports` SHALL count every test under the configured acceptance, unit and integration roots as reached. `no-unused-exports` SHALL report an exported value or type no other file imports, and SHALL treat the configured entry files as the product's public surface.

#### Scenario Outline: `<path>` is reported by `<rule>` as `<reported>`

- **GIVEN** the configuration ignores `<ignore>` <!-- configurationIgnores -->
- **AND** the unreached or duplicated file `<path>` <!-- unreachedFile -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** rule `<rule>` reports `<path>` as `<reported>` <!-- ruleReports -->

##### Examples:

  | ignore       | path                                          | rule                        | reported |
  | ------------ | --------------------------------------------- | --------------------------- | -------- |
  | tools/**     | tools/build.ts                                | no-unused-files             | no       |
  | tools/**     | tools/build.ts                                | no-unused-exports           | no       |
  | tools/**     | tools/build.ts                                | duplication-below-threshold | no       |
  | nothing      | tools/build.ts                                | no-unused-files             | yes      |
  | nothing      | test/unit/orders/domain/order.entity.test.ts  | no-unused-files             | no       |

### Requirement: Duplication counts code with the same shape

`@by:person` [`@origin:2026-12-24-e2e-outside-duplication`](https://github.com/aquine-kujaruk/openspec-schemas/issues/375)

`duplication-below-threshold` SHALL detect structural clones, where names and literals differ but the code has the same shape, and SHALL fail when more than 2 % of the product's lines are duplicated. It SHALL leave out every end-to-end test, a file named `*.e2e.ts`, of a product of any platform: an end-to-end test is written whole in its own file, one test per call or per journey. It SHALL count every other file under an end-to-end root like the rest of the product, the fixtures those tests share (`*.fixture.ts`) among them.

#### Scenario Outline: `<duplication>` makes `duplication-below-threshold` `<result>`

- **GIVEN** a product where `<duplication>` <!-- productWithDuplication -->
- **WHEN** the whole-product checks run <!-- wholeProductChecksRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | duplication                                                           | result |
  | --------------------------------------------------------------------- | ------ |
  | two controllers repeat the same 12-line wiring with different names   | broken |
  | nothing is repeated                                                   | kept   |

#### Scenario Outline: clones in `<file>` of the `<platform>` product make `duplication-below-threshold` `<result>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** the file `<file>` repeats the same steps in several clone groups <!-- fileWithClones -->
- **WHEN** the whole-product checks of the `<platform>` product run <!-- wholeProductChecksOfPlatformRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | platform | file                                              | result |
  | -------- | ------------------------------------------------- | ------ |
  | node     | apps/api/src/orders/test/e2e/create-order.e2e.ts  | kept   |
  | node     | apps/api/src/shared/test/e2e/http.fixture.ts      | broken |
  | web      | apps/web/src/desk/test/e2e/morning.e2e.ts         | kept   |
  | web      | apps/web/src/shared/test/e2e/journey.fixture.ts   | broken |

### Requirement: The check sees every error the editor shows

`@by:person` [`@origin:2026-11-30-checks-see-what-the-editor-sees`](https://github.com/aquine-kujaruk/openspec-schemas/issues/239)

`pnpm run check` SHALL type-check with the TypeScript version the project pins for its editor, and with the same configuration. An error the editor shows on a file of the product SHALL make the check fail.

#### Scenario Outline: a type error the editor shows in `<file>` makes the check `<result>`

- **GIVEN** a product whose `<file>` has a type error the editor shows <!-- editorShowsTypeError -->
- **WHEN** the product's check runs <!-- productCheckRuns -->
- **THEN** the check is `<result>` <!-- checkResult -->

##### Examples:

  | file                                             | result |
  | ------------------------------------------------ | ------ |
  | src/orders/framework/orders.composition.ts       | failed |

### Requirement: A legacy product is declared by its folder alone and no check runs over it

`@by:person` [`@origin:2026-12-01-legacy-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/287)

An entry of `products` in `factory.config.ts` marked `legacy: true` SHALL declare a legacy product with its folder (`root`) and no schema. The command SHALL run no check, no generation and no test over a legacy product, and its folder SHALL stay outside every other product's zones. `factory line check` SHALL name each legacy product as unchecked and SHALL fail only on the products it checks.

#### Scenario Outline: with the products `<products>`, `factory line check` checks `<checked>` and names `<unchecked>` as legacy

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** the products checked are `<checked>` <!-- checkedProducts -->
- **AND** the products named as legacy and unchecked are `<unchecked>` <!-- legacyProductsNamed -->

##### Examples:

  | products                                                       | checked     | unchecked  |
  | -------------------------------------------------------------- | ----------- | ---------- |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy   | api         | api-legacy |
  | api at apps/api, worker at apps/worker                         | api, worker | none       |

#### Scenario Outline: a product declared `<declaration>` is `<outcome>`

- **GIVEN** the project declares a product `<declaration>` <!-- projectDeclaresOneProduct -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** the declaration is `<outcome>` <!-- declarationOutcome -->

##### Examples:

  | declaration                                          | outcome                                   |
  | ---------------------------------------------------- | ----------------------------------------- |
  | api-legacy at apps/api-legacy marked legacy          | accepted                                  |
  | api-legacy at apps/api-legacy with no schema         | refused, naming the root and the schema   |

### Requirement: Type errors fail the whole-product check

`@by:person` [`@origin:2026-12-04-type-check-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/309)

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

`@by:agent` [`@origin:2026-12-04-type-check-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/309)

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

### Requirement: The end-to-end tests of a web product count only in its own checks

`@by:person` [`@origin:2026-12-24-e2e-outside-duplication`](https://github.com/aquine-kujaruk/openspec-schemas/issues/375)

The end-to-end tests of a web product, their helpers and their `e2e.config.ts` SHALL live in that product's folder and SHALL count only in its whole-product checks. `no-unused-files` and `no-unused-exports` of a web product SHALL count its end-to-end tests and its `e2e.config.ts` as reached, and SHALL report an end-to-end test left at the repository root of a project with products. The whole-product checks of any other product, `duplication-below-threshold` among them, SHALL leave the web product's end-to-end files out. `duplication-below-threshold` of the web product itself SHALL count the helpers of its end-to-end tests and SHALL leave the tests out.

#### Scenario Outline: clones in an end-to-end test of the web product make `duplication-below-threshold` of the `<platform>` product `<result>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** an end-to-end test of `web` that repeats the same steps in several clone groups <!-- webEndToEndTestWithClones -->
- **WHEN** the whole-product checks of the `<platform>` product run <!-- wholeProductChecksOfPlatformRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | platform | result |
  | -------- | ------ |
  | node     | kept   |
  | web      | kept   |

#### Scenario Outline: clones in a helper of the end-to-end tests of the web product make `duplication-below-threshold` of the `<platform>` product `<result>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** a helper of the end-to-end tests of `web` that repeats the same steps in several clone groups <!-- webEndToEndHelperWithClones -->
- **WHEN** the whole-product checks of the `<platform>` product run <!-- wholeProductChecksOfPlatformRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | platform | result |
  | -------- | ------ |
  | node     | kept   |
  | web      | broken |

#### Scenario Outline: `no-unused-files` of the web product at `apps/web` reports `<path>` as `<reported>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** the end-to-end file `<path>` <!-- endToEndFile -->
- **WHEN** the whole-product checks of the web product run <!-- wholeProductChecksOfWebRun -->
- **THEN** `no-unused-files` reports `<path>` as `<reported>` <!-- unusedFilesReports -->

##### Examples:

  | path                                  | reported |
  | ------------------------------------- | -------- |
  | apps/web/test/e2e/desk/morning.e2e.ts | no       |
  | apps/web/e2e.config.ts                | no       |
  | apps/web/test/e2e/forgotten.ts        | yes      |
  | test/e2e/desk/morning.e2e.ts          | yes      |

### Requirement: With module packages the end-to-end root sits inside each module

`@by:person` [`@origin:2026-12-24-tests-live-in-their-module`](https://github.com/aquine-kujaruk/openspec-schemas/issues/364)

In a product with module packages, the end-to-end root SHALL resolve inside each module like the acceptance, integration and unit roots: `<modules>/{module}/<e2e>`, which is `<modules>/{module}/test/e2e` by default. A root the project writes with `{module}` SHALL be kept as written, under the product's folder.

#### Scenario Outline: the web product at `<root>` with module packages and its `e2e` at `<setting>` resolves it to `<resolved>`

- **GIVEN** a web product at `<root>` with module packages whose `e2e` is `<setting>` <!-- packagedWebProductWithE2eRoot -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** its `e2e` is `<resolved>` <!-- e2eResolved -->

##### Examples:

  | root      | setting        | resolved                         |
  | --------- | -------------- | -------------------------------- |
  | apps/web  | test/e2e       | apps/web/src/{module}/test/e2e   |
  | apps/shop | journeys       | apps/shop/src/{module}/journeys  |
  | apps/desk | flows/{module} | apps/desk/flows/{module}         |

### Requirement: With module packages the product's own test folder is no place

`@by:person` [`@origin:2026-12-24-e2e-proves-the-server`](https://github.com/aquine-kujaruk/openspec-schemas/issues/369)

In a product with module packages, the patterns that may stay outside every zone SHALL leave out the folder its test roots shared while its modules were folders (`test/e2e/**`, `test/*.ts` and `test/**/*.md` at the defaults). They SHALL include the end-to-end root of each module, for a product of any platform: the framework of a server is proved by end-to-end tests too. A product whose modules are folders SHALL keep the patterns it had.

#### Scenario Outline: the `<schema>` product at `<root>` with module packages `<packages>` lets `<pattern>` stay outside every zone: `<allowed>`

- **GIVEN** a `<schema>` product at `<root>` with module packages `<packages>` <!-- productWithModulePackagesSetting -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<pattern>` may stay outside every zone: `<allowed>` <!-- patternAllowedUnmatched -->

##### Examples:

  | schema        | root     | packages | pattern                    | allowed |
  | ------------- | -------- | -------- | -------------------------- | ------- |
  | clean-react   | apps/web | on       | apps/web/test/e2e/**       | no      |
  | clean-react   | apps/web | on       | apps/web/test/*.ts         | no      |
  | clean-react   | apps/web | on       | apps/web/test/**/*.md      | no      |
  | clean-react   | apps/web | on       | apps/web/src/*/test/e2e/** | yes     |
  | clean-backend | apps/api | on       | apps/api/src/*/test/e2e/** | yes     |
  | clean-backend | apps/api | on       | apps/api/test/*.ts         | no      |
  | clean-backend | apps/api | off      | apps/api/test/*.ts         | yes     |
  | clean-react   | apps/web | off      | apps/web/test/e2e/**       | yes     |

### Requirement: With module packages the end-to-end tests of a module are reached from its folder

`@by:person` [`@origin:2026-12-24-tests-live-in-their-module`](https://github.com/aquine-kujaruk/openspec-schemas/issues/364)

In a web product with module packages, `no-unused-files` SHALL count as reached every end-to-end test under a module's end-to-end root and every fixture those tests import, the fixtures of `shared`'s end-to-end root among them. It SHALL report a fixture no test imports, and an end-to-end test left in the product's own `test/e2e` folder.

#### Scenario Outline: `no-unused-files` of the web product with module packages at `apps/web` reports `<path>` as `<reported>`

- **GIVEN** a project with a web product `web` with module packages whose journey `apps/web/src/desk/test/e2e/morning.e2e.ts` imports `apps/web/src/shared/test/e2e/journey.fixture.ts` <!-- packagedWebProductWithJourney -->
- **AND** the end-to-end file `<path>` <!-- endToEndFile -->
- **WHEN** the whole-product checks of the web product run <!-- wholeProductChecksOfWebRun -->
- **THEN** `no-unused-files` reports `<path>` as `<reported>` <!-- unusedFilesReports -->

##### Examples:

  | path                                              | reported |
  | ------------------------------------------------- | -------- |
  | apps/web/src/desk/test/e2e/morning.e2e.ts         | no       |
  | apps/web/src/shared/test/e2e/journey.fixture.ts   | no       |
  | apps/web/src/desk/test/e2e/forgotten.fixture.ts   | yes      |
  | apps/web/test/e2e/desk/evening.e2e.ts             | yes      |

### Requirement: Runs at once answer as they would alone

`@by:agent` [`@origin:2026-12-25-parallel-runs-keep-apart`](https://github.com/aquine-kujaruk/openspec-schemas/issues/439)

Any runs of the command at the same time in one checkout, of any command, product, kind of test, module or workstream, also the same one twice, SHALL each judge only what they were asked and SHALL give the answer and the exit status they give alone. A run SHALL write what serves only it where no other run writes.

#### Scenario Outline: `<first>` and `<second>` at once each answer as they do alone

- **GIVEN** a project of two products where the tests of one fail <!-- projectWithAFailingProduct -->
- **WHEN** `<first>` and `<second>` run at the same time <!-- runAtOnce -->
- **THEN** each one gives the answer and the status it gives alone <!-- answerAsAlone -->

##### Examples:

  | first                                  | second                                 |
  | -------------------------------------- | -------------------------------------- |
  | gauge run unit --product api           | gauge run unit --product worker        |
  | gauge run unit --product worker        | gauge run integration --product worker |
  | gauge run unit --product worker        | gauge run unit --product worker        |
  | line check --whole --product api       | line check --whole --product worker    |
  | line check --whole --product api       | line check --whole --product api       |
  | module check orders --product worker   | gauge run acceptance --product api     |

### Requirement: What cannot be shared is used in turns

`@by:agent` [`@origin:2026-12-25-parallel-runs-keep-apart`](https://github.com/aquine-kujaruk/openspec-schemas/issues/439)

A command that writes the project SHALL go alone, and those that only judge it SHALL go together. The runs of the end-to-end tool SHALL go one at a time in a checkout, whatever their product, and so SHALL those that write the GitHub issues. A run that waits SHALL say which run it waits for. When its turn does not come in the time it has, it SHALL exit 2 naming that run, and SHALL NOT answer. A command that another run starts SHALL belong to the turn of that run.

#### Scenario Outline: while `<first>` runs, `<second>` `<does>`

- **GIVEN** `<first>` is running in the checkout <!-- runInTheCheckout -->
- **WHEN** `<second>` starts <!-- secondRunStarts -->
- **THEN** it `<does>` <!-- secondRunDoes -->

##### Examples:

  | first                       | second                        | does                |
  | --------------------------- | ----------------------------- | ------------------- |
  | gauge run unit              | line check                    | goes with it        |
  | gauge make                  | gauge run unit                | waits for it to end |
  | gauge run unit              | gauge make                    | waits for it to end |
  | gauge make                  | gauge make --check            | waits for it to end |
  | gauge run e2e --product web | gauge run e2e --product admin | waits for it to end |
  | artifact publish            | artifact publish              | waits for it to end |

#### Scenario: A turn that does not come is refused

- **GIVEN** a run that writes the project and does not end <!-- runThatDoesNotEnd -->
- **WHEN** another run waits all the time it has <!-- waitsAllItsTime -->
- **THEN** it exits 2, naming the command and the process it waited for <!-- refusedNamingTheRun -->

### Requirement: A run leaves none of its files behind

`@by:agent` [`@origin:2026-12-25-parallel-runs-keep-apart`](https://github.com/aquine-kujaruk/openspec-schemas/issues/439)

A run SHALL delete what it wrote for itself when it ends, whether it passes or fails. What a run that was killed left SHALL be deleted by the next run that writes, and what a run still going wrote SHALL NOT be touched.

#### Scenario Outline: a run that `<ends>` leaves `<left>`

- **GIVEN** a run that wrote files for itself <!-- runWithFiles -->
- **WHEN** it `<ends>` <!-- runEnds -->
- **THEN** the checkout holds `<left>` <!-- filesLeft -->

##### Examples:

  | ends                              | left              |
  | --------------------------------- | ----------------- |
  | passes                            | none of its files |
  | fails                             | none of its files |
  | is killed, and another run starts | none of its files |
