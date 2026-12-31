# factory/change-control/authorize-write Specification

## Purpose
Judging a write before an agent makes it: product code may be written only while a change is in implementation, a change's own artifacts may be written while it is active, and the harness may never be written by an agent.

## Requirements

### Requirement: Product code is writable only while a change is in implementation

`@by:agent`

A change is in implementation from the moment the implement phase starts building one of its phases, which it does only for a ready change, until the checks of that phase let the agent finish. The guard SHALL refuse a write under a configured product root when no change is in implementation, and SHALL allow it when one is. A path outside the product roots and outside the harness SHALL be allowed.

#### Scenario Outline: writing `<path>` with `<changes>` change(s) in implementation is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | roots                 | changes | path                                    | verdict |
  | --------------------- | ------- | --------------------------------------- | ------- |
  | src/*                 | 0       | src/orders/domain/order.entity.ts       | refused |
  | src/*                 | 1       | src/orders/domain/order.entity.ts       | allowed |
  | src/*, test/acceptance | 0      | test/acceptance/orders/orders.steps.ts  | refused |
  | src/*, test/acceptance | 1      | test/acceptance/orders/orders.steps.ts  | allowed |
  | src/*                 | 0       | README.md                               | allowed |

### Requirement: A refused write says how to proceed

`@by:agent`

When the guard refuses a write to product code, it SHALL name the phase through which the write becomes possible.

#### Scenario Outline: a refused write to `<path>` names the `<phase>` phase

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the refusal names the `<phase>` phase <!-- refusalNamesPhase -->

##### Examples:

  | roots | changes | path                              | phase |
  | ----- | ------- | --------------------------------- | ----- |
  | src/* | 0       | src/orders/domain/order.entity.ts | plan  |

### Requirement: An agent never writes the harness

From the plan [2026-12-30-only-claude](https://github.com/aquine-kujaruk/openspec-schemas/issues/558). <!-- @origin:2026-12-30-only-claude @by:agent -->

The guard SHALL refuse a write to the harness whatever the state of the project, naming the part of the harness the path belongs to. The harness is the project's factory configuration, the generated tests, the installed schemas, the skills and guards installed for Claude Code, the consolidated specs, decisions and procedures, the archived changes, and the installed command. Where each part lives is read from the layout the command installs, not from the guard's rules: another specification tool moves the paths, not the parts.

#### Scenario Outline: writing `<path>` is refused as `<part>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->
- **AND** the refusal names the harness part `<part>` <!-- refusalNamesHarnessPart -->

##### Examples:

  | roots | changes | path                                                  | verdict | part                    |
  | ----- | ------- | ----------------------------------------------------- | ------- | ----------------------- |
  | src/* | 1       | factory.config.ts                                     | refused | factory configuration   |
  | src/* | 1       | test/acceptance/orders/list-orders.feature.test.ts    | refused | generated tests         |
  | src/* | 1       | openspec/schemas/clean-backend/schema.yaml            | refused | installed schemas       |
  | src/* | 1       | openspec/specs/orders/list-orders/spec.md             | refused | consolidated specs      |
  | src/* | 1       | openspec/adr/product/money.md                         | refused | consolidated decisions  |
  | src/* | 1       | openspec/runbooks/diagnose/logs.md                    | refused | consolidated procedures |
  | src/* | 1       | openspec/changes/archive/2026-11-13-add-orders/plan.md | refused | archived changes        |
  | src/* | 0       | .claude/settings.json                                 | refused | agent guards            |
  | src/* | 1       | .claude/skills/plan/SKILL.md                          | refused | agent skills            |
  | src/* | 1       | node_modules/factory/factory/main.js                  | refused | installed command       |

### Requirement: A write that touches several files is refused when any of them is

`@by:agent`

When one write touches several files, the guard SHALL judge each file by the rules above and SHALL refuse the whole write when it would refuse any of them.

#### Scenario Outline: one write touching `<paths>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write the files `<paths>` in one write <!-- aboutToWriteSeveral -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | roots | changes | paths                                                  | verdict |
  | ----- | ------- | ------------------------------------------------------ | ------- |
  | src/* | 1       | src/orders/domain/order.entity.ts, src/orders/index.ts | allowed |
  | src/* | 1       | src/orders/domain/order.entity.ts, factory.config.ts   | refused |
  | src/* | 0       | README.md, src/orders/domain/order.entity.ts           | refused |

### Requirement: A change's own artifacts are writable while it is active

`@by:person` [`@origin:2026-12-01-artifacts-are-declared`](https://github.com/aquine-kujaruk/openspec-schemas/issues/272)

The guard SHALL allow a write to a file of an active change, whether or not it is in implementation, only when the change's schema declares that file, as an artifact or as a record a phase writes. It SHALL refuse a write to any other file of the change, naming the files the schema declares and telling the agent to ask the person where the new one belongs.

#### Scenario Outline: writing `<path>` of the active change `<change>` is `<verdict>`

- **GIVEN** the active change `<change>` <!-- activeChange -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | change     | changes | path                                                         | verdict |
  | ---------- | ------- | ------------------------------------------------------------ | ------- |
  | add-orders | 0       | openspec/changes/add-orders/plan.md                          | allowed |
  | add-orders | 0       | openspec/changes/add-orders/specs/orders/list-orders/spec.md | allowed |
  | add-orders | 1       | openspec/changes/add-orders/plan.md                          | allowed |
  | add-orders | 0       | openspec/changes/add-orders/spikes/orders.html               | allowed |
  | add-orders | 0       | openspec/changes/add-orders/notes.md                         | refused |
  | add-orders | 1       | openspec/changes/add-orders/gate.json                        | refused |

### Requirement: Product code opens only to a change whose schema builds it

`@by:agent` [`@origin:2026-12-01-factory-runs-on-clean-backend`](https://github.com/aquine-kujaruk/openspec-schemas/issues/283)

`@by:agent`

A product path SHALL be writable only while a change is in implementation whose schema has workstreams. A change in implementation whose schema has none SHALL open no product path.

#### Scenario Outline: with a `<schema>` change in implementation, writing `<path>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** a change in implementation made with the schema `<schema>` <!-- changeInImplementationWithSchema -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | roots | schema        | path                              | verdict |
  | ----- | ------------- | --------------------------------- | ------- |
  | src/* | clean-backend | src/orders/domain/order.entity.ts | allowed |
  | src/* | spec-plan     | src/orders/domain/order.entity.ts | refused |
  | src/* | spec-plan     | docs/outage.md                    | allowed |

### Requirement: A product's folder opens only to that product's change

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

In a project with products, a path inside a product's folder SHALL be writable only while a change of that product is in implementation, whatever that product's schema. A change that names several products SHALL open the folder of each one. A change in implementation SHALL open no folder of a product it does not name.

#### Scenario Outline: with a change of `<changeProduct>` in implementation, writing `<path>` is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | products                                                                       | changeProduct | path                                          | verdict |
  | ------------------------------------------------------------------------------ | ------------- | --------------------------------------------- | ------- |
  | api at apps/api, worker at apps/worker                                         | api           | apps/api/src/orders/domain/order.entity.ts    | allowed |
  | api at apps/api, worker at apps/worker                                         | api           | apps/worker/src/billing/domain/charge.entity.ts | refused |
  | api at apps/api, contracts at packages/contracts with the schema spec-plan     | contracts     | packages/contracts/src/orders.ts              | allowed |
  | api at apps/api, contracts at packages/contracts with the schema spec-plan     | contracts     | apps/api/src/orders/domain/order.entity.ts    | refused |
  | api at apps/api, web at apps/web, worker at apps/worker | api, web | apps/api/src/orders/domain/order.entity.ts | allowed |
  | api at apps/api, web at apps/web, worker at apps/worker | api, web | apps/web/src/orders/domain/order.entity.ts | allowed |
  | api at apps/api, web at apps/web, worker at apps/worker | api, web | apps/worker/src/billing/domain/charge.entity.ts | refused |

### Requirement: A write the policy already resolved reads no work order

From the plan [2026-12-31-suites-outside-the-product](https://github.com/aquine-kujaruk/openspec-schemas/issues/653). <!-- @origin:2026-12-31-suites-outside-the-product @by:agent -->

When the write policy resolves a path as harness or as outside every product and every restricted area, the guard SHALL decide without reading the work orders in implementation. It SHALL read them only for a path that belongs to a product or to a restricted area, or for a test in a path the product ignores.

#### Scenario Outline: a write to `<path>` reads the work orders `<reads>` time(s)

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->
- **AND** the work orders are read `<reads>` time(s) <!-- workOrdersRead -->

##### Examples:

  | roots  | changes | path                              | verdict | reads |
  | ------ | ------- | --------------------------------- | ------- | ----- |
  | src/*  | 1       | openspec/specs/a.md               | refused | 0     |
  | src/*  | 1       | README.md                         | allowed | 0     |
  | src/*  | 1       | src/orders/domain/order.entity.ts | allowed | 1     |

#### Scenario Outline: with `<restricted>` restricted, a write to `<path>` reads the work orders `<reads>` time(s)

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project restricts the area `<restricted>` <!-- projectRestrictsArea -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->
- **AND** the work orders are read `<reads>` time(s) <!-- workOrdersRead -->

##### Examples:

  | roots     | restricted       | changes | path                        | verdict | reads |
  | --------- | ---------------- | ------- | --------------------------- | ------- | ----- |
  | factory/* | rules at schemas | 1       | schemas/clean-backend/schema.ts | allowed | 1     |
  | factory/* | rules at schemas | 1       | README.md                   | allowed | 0     |

#### Scenario Outline: in a product that ignores `<ignored>`, a write to `<path>` reads the work orders `<reads>` time(s)

- **GIVEN** a product with module packages that ignores `<ignored>` <!-- productIgnores -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->
- **AND** the work orders are read `<reads>` time(s) <!-- workOrdersRead -->

##### Examples:

  | ignored         | changes | path                             | verdict | reads |
  | --------------- | ------- | -------------------------------- | ------- | ----- |
  | test/schemas/** | 1       | test/schemas/flow/commit.test.ts | allowed | 1     |
  | test/schemas/** | 1       | test/schemas/README.md           | allowed | 0     |

### Requirement: A project protects more of its tree and unprotects none

`@by:person`

A project MAY add protected areas in its factory configuration, each with a name, its paths and what to do instead; the guard SHALL refuse a write to them as to any part of the harness. A project SHALL NOT remove a part of the harness: an entry that tries is ignored and the part stays protected.

#### Scenario Outline: with `<added>` added, writing `<path>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project adds the protected area `<added>` <!-- projectAddsProtectedArea -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | roots | added           | changes | path                    | verdict |
  | ----- | --------------- | ------- | ----------------------- | ------- |
  | src/* | infra/terraform | 1       | infra/terraform/main.tf | refused |
  | src/* | nothing         | 1       | infra/terraform/main.tf | allowed |

#### Scenario Outline: removing `<removed>` leaves `<path>` `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project removes the harness part `<removed>` <!-- projectRemovesHarnessPart -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | roots | removed                 | changes | path                               | verdict |
  | ----- | ----------------------- | ------- | ---------------------------------- | ------- |
  | src/* | consolidated procedures | 1       | openspec/runbooks/diagnose/logs.md | refused |

### Requirement: A project restricts parts of its tree to a change in implementation

`@by:agent` [`@origin:2026-12-01-factory-runs-on-clean-backend`](https://github.com/aquine-kujaruk/openspec-schemas/issues/283)

`@by:agent`

A project MAY name restricted areas in its factory configuration, each with a name, its paths and what to do instead. A path in a restricted area SHALL be writable only while some change is in implementation, whatever its schema or product. With no change in implementation, the guard SHALL refuse it, naming the area and the `plan` phase. A restricted area SHALL NOT open a part of the harness: a path that is both stays refused as harness.

#### Scenario Outline: with `<restricted>` restricted and `<changes>` change(s) of `<schema>` in implementation, writing `<path>` is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project restricts the area `<restricted>` <!-- projectRestrictsArea -->
- **AND** `<changes>` change(s) in implementation made with the schema `<schema>` <!-- changesInImplementationWithSchema -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | roots     | restricted                  | changes | schema    | path                                   | verdict |
  | --------- | --------------------------- | ------- | --------- | -------------------------------------- | ------- |
  | factory/* | rules at schemas            | 0       | none      | schemas/clean-backend/schema.ts            | refused |
  | factory/* | rules at schemas            | 1       | spec-plan | schemas/clean-backend/schema.ts            | allowed |
  | factory/* | rules at schemas            | 1       | clean-backend | schemas/clean-backend/schema.ts            | allowed |
  | factory/* | rules at schemas            | 0       | none      | README.md                              | allowed |
  | factory/* | skills at .claude/skills    | 1       | clean-backend | .claude/skills/plan/SKILL.md           | refused |

#### Scenario Outline: a refused write to the restricted `<path>` names `<area>` and the `<phase>` phase

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** the project restricts the area `<restricted>` <!-- projectRestrictsArea -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the refusal names the area `<area>` <!-- refusalNamesArea -->
- **AND** the refusal names the `<phase>` phase <!-- refusalNamesPhase -->

##### Examples:

  | roots     | restricted       | changes | path                        | area  | phase |
  | --------- | ---------------- | ------- | --------------------------- | ----- | ----- |
  | factory/* | rules at schemas | 0       | schemas/clean-backend/schema.ts | rules | plan  |

### Requirement: A legacy product's folder opens only to a change that names it and builds no product code

`@by:agent` [`@origin:2026-12-01-legacy-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/287)

In a project that declares a product as legacy, a path inside that product's folder SHALL be writable only while a change that names that product, made with a schema that builds no product code, is in implementation. A change of any other product SHALL NOT open it, and a change of the legacy product SHALL open no other product's folder. A refusal SHALL say that the product is legacy and that its migration ends by deleting it.

#### Scenario Outline: with a change of `<changeProduct>` in implementation, writing `<path>` is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | products                                                   | changeProduct | path                                       | verdict |
  | ---------------------------------------------------------- | ------------- | ------------------------------------------ | ------- |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api           | apps/api-legacy/src/main.ts                | refused |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api-legacy    | apps/api-legacy/src/main.ts                | allowed |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api-legacy    | apps/api/src/desk/domain/desk.entity.ts    | refused |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api           | apps/api/src/desk/domain/desk.entity.ts    | allowed |

#### Scenario Outline: a refused write to `<path>` says the product is legacy

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the refusal names `<words>` <!-- refusalNames -->

##### Examples:

  | products                                                   | changeProduct | path                        | words                |
  | ---------------------------------------------------------- | ------------- | --------------------------- | -------------------- |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy | api           | apps/api-legacy/src/main.ts | api-legacy is legacy |

### Requirement: A test outside the declared kinds is never written

From the plan [2026-12-31-suites-outside-the-product](https://github.com/aquine-kujaruk/openspec-schemas/issues/653). <!-- @origin:2026-12-31-suites-outside-the-product @by:person -->

In a product with module packages the guard SHALL refuse the write of a file whose name or folder marks it as a test, or as what supports one, and that has the place and the form of no declared kind: a unit, acceptance, integration or end-to-end test in the test root of its kind inside a module, a fixture of one of them, an in-memory repository in the acceptance root or an in-memory adapter in the integration root. It SHALL refuse it whatever change is in implementation, before the file exists. It SHALL refuse the same way the configuration of a test runner the product does not use. The refusal SHALL tell the agent not to move the file or rename it to pass, to say what it was trying to prove and which kind proves it, and, when no kind does, to stop, have a separate agent review what took the work outside the design, and ask the person only if that reason stands. A product whose modules are folders, a legacy product and a path outside every product SHALL be judged as before.

A test in a path the product ignores in its configuration belongs to no kind, because the product does not read it, so the guard SHALL NOT refuse it for its place or its form. It SHALL be writable only while a change is in implementation: any change, or one of the product where the project declares its products. Without one, the refusal SHALL name the `plan` phase. An ignored path SHALL open neither the harness nor the configuration of a test runner the product does not use.

#### Scenario Outline: with module packages `<packages>` in `<changeProduct>`, writing `<path>` is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** the product `<changeProduct>` has module packages `<packages>` <!-- productHasModulePackages -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | products        | changeProduct | packages | path                                                               | verdict |
  | --------------- | ------------- | -------- | ------------------------------------------------------------------ | ------- |
  | api at apps/api | api           | on       | apps/api/src/orders/domain/entities/order.entity.test.ts           | refused |
  | api at apps/api | api           | on       | apps/api/src/orders/domain/entities/order.entity.spec.ts           | refused |
  | api at apps/api | api           | on       | apps/api/src/orders/test/contract/orders.test.ts                   | refused |
  | api at apps/api | api           | on       | apps/api/src/orders/test/unit/domain/entities/helper.ts            | refused |
  | api at apps/api | api           | on       | apps/api/src/orders/test/e2e/orders.test.ts                        | refused |
  | api at apps/api | api           | on       | apps/api/scripts/smoke.test.ts                                     | refused |
  | api at apps/api | api           | on       | apps/api/tests/smoke.ts                                            | refused |
  | api at apps/api | api           | on       | apps/api/jest.config.ts                                            | refused |
  | api at apps/api | api           | on       | apps/api/src/orders/test/unit/domain/entities/order.entity.test.ts | allowed |
  | api at apps/api | api           | on       | apps/api/src/orders/test/unit/domain/entities/order.fixture.ts     | allowed |
  | api at apps/api | api           | on       | apps/api/src/orders/test/integration/orders-repository.test.ts     | allowed |
  | api at apps/api | api           | on       | apps/api/src/orders/test/integration/adapters/in-memory-order.adapter.ts | allowed |
  | api at apps/api | api           | on       | apps/api/src/orders/test/integration/adapters/order.adapter.ts     | refused |
  | api at apps/api | api           | on       | apps/api/src/orders/test/e2e/create-order.e2e.ts                   | allowed |
  | api at apps/api | api           | on       | apps/api/src/shared/test/e2e/http.fixture.ts                       | allowed |
  | api at apps/api | api           | on       | apps/api/e2e.config.ts                                             | allowed |
  | api at apps/api | api           | on       | apps/api/src/orders/domain/entities/order.entity.ts                | allowed |
  | api at apps/api | api           | off      | apps/api/src/orders/test/contract/orders.test.ts                   | allowed |

#### Scenario Outline: the refused write of `<path>` tells the agent `<instruction>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** the product `<changeProduct>` has module packages `<packages>` <!-- productHasModulePackages -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the refusal tells the agent `<instruction>` <!-- refusalTells -->

##### Examples:

  | products        | changeProduct | packages | path                                             | instruction                                         |
  | --------------- | ------------- | -------- | ------------------------------------------------ | --------------------------------------------------- |
  | api at apps/api | api           | on       | apps/api/src/orders/test/contract/orders.test.ts | not to move the file or rename it to pass           |
  | api at apps/api | api           | on       | apps/api/src/orders/test/contract/orders.test.ts | to say what it was proving and which kind proves it |
  | api at apps/api | api           | on       | apps/api/src/orders/test/contract/orders.test.ts | to stop and have a separate agent review its reason |
  | api at apps/api | api           | on       | apps/api/src/orders/test/contract/orders.test.ts | to ask the person only if the reason stands         |
  | api at apps/api | api           | on       | apps/api/jest.config.ts                          | not to move the file or rename it to pass           |

#### Scenario Outline: in a product that ignores `<ignored>`, with `<changes>` change(s) in implementation, writing `<path>` is `<verdict>`

- **GIVEN** a product with module packages that ignores `<ignored>` <!-- productIgnores -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | ignored                   | changes | path                                         | verdict |
  | ------------------------- | ------- | -------------------------------------------- | ------- |
  | test/schemas/**           | 1       | test/schemas/flow/commit.test.ts             | allowed |
  | test/schemas/**           | 1       | test/schemas/support/factory-fixtures.ts     | allowed |
  | test/schemas              | 1       | test/schemas/flow/commit.test.ts             | allowed |
  | test/schemas/**, tools/** | 1       | tools/build.feature.steps.ts                 | allowed |
  | test/schemas/**           | 0       | test/schemas/flow/commit.test.ts             | refused |
  | test/schemas/**           | 0       | test/schemas/support/factory-fixtures.ts     | refused |
  | test/schemas/**           | 1       | test/flow/commit.test.ts                     | refused |
  | test/schemas/**           | 1       | src/orders/domain/order.entity.test.ts       | refused |
  | test/schemas/**           | 1       | src/orders/test/contract/orders.test.ts      | refused |
  | test/schemas/**           | 1       | test/schemas/jest.config.ts                  | refused |
  | openspec/**               | 1       | openspec/specs/orders/create-order.test.ts   | refused |
  | test/schemas/**           | 1       | factory.config.ts                            | refused |

#### Scenario Outline: a test at `<path>` that the product ignores opens to a change made with the schema `<schema>`

- **GIVEN** a product with module packages that ignores `<ignored>` <!-- productIgnores -->
- **AND** a change in implementation made with the schema `<schema>` <!-- changeInImplementationWithSchema -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | ignored         | schema        | path                             | verdict |
  | --------------- | ------------- | -------------------------------- | ------- |
  | test/schemas/** | clean-backend | test/schemas/flow/commit.test.ts | allowed |
  | test/schemas/** | spec-plan     | test/schemas/flow/commit.test.ts | allowed |

#### Scenario Outline: with no change in implementation, the refused write of the ignored test `<path>` names the `<phase>` phase

- **GIVEN** a product with module packages that ignores `<ignored>` <!-- productIgnores -->
- **AND** the project restricts the area `<restricted>` <!-- projectRestrictsArea -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the refusal names the `<phase>` phase <!-- refusalNamesPhase -->

##### Examples:

  | ignored                   | restricted           | changes | path                             | phase |
  | ------------------------- | -------------------- | ------- | -------------------------------- | ----- |
  | test/schemas/**, tools/** | build-tools at tools | 0       | test/schemas/flow/commit.test.ts | plan  |
  | test/schemas/**, tools/** | build-tools at tools | 0       | tools/build.feature.steps.ts     | plan  |

#### Scenario Outline: with a change of `<changeProduct>` in implementation, writing `<path>` in a product that ignores `<ignored>` is `<verdict>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** the product `<ignoring>` has module packages and ignores `<ignored>` <!-- declaredProductIgnores -->
- **AND** a change of the product `<changeProduct>` in implementation <!-- changeOfProductInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | products                         | ignoring | ignored             | changeProduct | path                           | verdict |
  | -------------------------------- | -------- | ------------------- | ------------- | ------------------------------ | ------- |
  | api at apps/api, web at apps/web | api      | apps/api/scripts/** | api           | apps/api/scripts/smoke.test.ts | allowed |
  | api at apps/api, web at apps/web | api      | apps/api/scripts/** | web           | apps/api/scripts/smoke.test.ts | refused |
  | api at apps/api, web at apps/web | api      | apps/api/scripts/** | api           | apps/api/checks/smoke.test.ts  | refused |

### Requirement: A write is judged by the project its path stands in

`@by:person` [`@origin:2026-12-25-nothing-passes-unjudged`](https://github.com/aquine-kujaruk/openspec-schemas/issues/386)

The guard SHALL judge each file by the project its path stands in, whatever folder the session started in. A path's project is the nearest folder above it that holds `openspec/` together with `factory.config.ts` or an installed factory. When that project installs another version of the factory than the one that started, the installed one SHALL judge the file. When it installs none, the same version, or one that fails to answer, the factory that started SHALL judge the file over that project's configuration and its changes in implementation. A refusal for a path in another project than the session's SHALL name that project. A path that stands in no such project SHALL be allowed, as before.

#### Scenario Outline: from a session started in another checkout, writing `<path>` in a checkout with `<installed>` installed is `<verdict>`

- **GIVEN** a session started in a checkout of a project <!-- sessionStartedInCheckout -->
- **AND** another checkout of the project with `<installed>` installed <!-- checkoutWithInstalled -->
- **WHEN** an agent is about to write `<path>` in that checkout <!-- aboutToWriteThere -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->
- **AND** it is judged by `<judge>` <!-- writeJudgedBy -->

##### Examples:

  | installed                                | path                              | verdict | judge                       |
  | ---------------------------------------- | --------------------------------- | ------- | --------------------------- |
  | no factory                               | src/orders/domain/order.entity.ts | refused | the session's factory       |
  | no factory                               | README.md                         | allowed | the session's factory       |
  | no factory                               | factory.config.ts                 | refused | the session's factory       |
  | the session's version                    | src/orders/domain/order.entity.ts | refused | the session's factory       |
  | another version that refuses every write | README.md                         | refused | the factory installed there |
  | another version that allows every write  | src/orders/domain/order.entity.ts | allowed | the factory installed there |
  | another version that fails               | src/orders/domain/order.entity.ts | refused | the session's factory       |

#### Scenario Outline: the refused write of `<path>` in a checkout with `<installed>` installed names that checkout

- **GIVEN** a session started in a checkout of a project <!-- sessionStartedInCheckout -->
- **AND** another checkout of the project with `<installed>` installed <!-- checkoutWithInstalled -->
- **WHEN** an agent is about to write `<path>` in that checkout <!-- aboutToWriteThere -->
- **THEN** the refusal names that checkout <!-- refusalNamesThatCheckout -->

##### Examples:

  | installed                                | path                              |
  | ---------------------------------------- | --------------------------------- |
  | no factory                               | src/orders/domain/order.entity.ts |
  | another version that refuses every write | README.md                         |

#### Scenario Outline: writing `<path>` in a folder that is `<folder>` is `<verdict>`

- **GIVEN** a session started in a checkout of a project <!-- sessionStartedInCheckout -->
- **AND** a folder that is `<folder>` <!-- folderThatIs -->
- **WHEN** an agent is about to write `<path>` in that checkout <!-- aboutToWriteThere -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | folder                                    | path                              | verdict |
  | ----------------------------------------- | --------------------------------- | ------- |
  | no project                                | src/orders/domain/order.entity.ts | allowed |
  | a project that does not use the factory   | src/orders/domain/order.entity.ts | allowed |
  | the session's own checkout                | src/orders/domain/order.entity.ts | refused |
  | the session's own checkout                | README.md                         | allowed |

### Requirement: An agent never writes a builder or a saved workflow of the package

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

The guard SHALL refuse a write to a builder or to a saved workflow whose name starts with `factory-`, whatever the state of the project, naming it as the part `builders` or `saved workflows` of the harness and the command that writes it. It SHALL judge an agent type or a workflow of another name as any other file of the project. Where they live SHALL be read from the layout the command installs.

#### Scenario Outline: writing `<path>` with `<changes>` change(s) in implementation is `<verdict>`

- **GIVEN** the product roots `<roots>` <!-- productRoots -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->
- **AND** the refusal names the harness part `<part>` <!-- refusalNamesHarnessPart -->

##### Examples:

  | roots | changes | path                                    | verdict | part            |
  | ----- | ------- | --------------------------------------- | ------- | --------------- |
  | src/* | 1       | .claude/agents/factory-app-domain.md    | refused | builders        |
  | src/* | 0       | .claude/agents/factory-step.md          | refused | builders        |
  | src/* | 1       | .claude/workflows/factory-implement.js  | refused | saved workflows |
  | src/* | 0       | .claude/agents/reviewer.md              | allowed | none            |
  | src/* | 0       | .claude/workflows/nightly.js            | allowed | none            |
