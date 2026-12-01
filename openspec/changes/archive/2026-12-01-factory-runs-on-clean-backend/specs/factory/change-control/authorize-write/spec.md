## MODIFIED Requirements

### Requirement: An agent never writes the harness

`@by:agent`

`@by:agent`

The guard SHALL refuse a write to the harness whatever the state of the project, naming the part of the harness the path belongs to. The harness is the project's factory configuration, the generated tests, the installed schemas, the agents' installed skills and guards, the consolidated specs, decisions and procedures, the archived changes, and the installed command. Where each part lives is read from the layout the command installs, not from the guard's rules: another specification tool or another agent moves the paths, not the parts.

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
  | src/* | 1       | .agents/skills/plan/SKILL.md                          | refused | agent skills            |
  | src/* | 1       | node_modules/factory/factory/main.js                  | refused | installed command       |

### Requirement: Product code opens only to a change whose schema builds it

`@by:agent`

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

### Requirement: A write the policy already resolved reads no work order

`@by:agent`

`@by:agent`

When the write policy resolves a path as harness or as outside every product and every restricted area, the guard SHALL decide without reading the work orders in implementation. It SHALL read them only for a path that belongs to a product or to a restricted area.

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

### Requirement: A project restricts parts of its tree to a change in implementation

`@by:agent`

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
