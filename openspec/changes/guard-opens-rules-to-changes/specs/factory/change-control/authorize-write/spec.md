## ADDED Requirements

### Requirement: A project restricts parts of its tree to a change in implementation

`@by:person`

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
  | factory/* | rules at schemas            | 0       | none      | schemas/clean-cli/schema.ts            | refused |
  | factory/* | rules at schemas            | 1       | spec-plan | schemas/clean-cli/schema.ts            | allowed |
  | factory/* | rules at schemas            | 1       | clean-cli | schemas/clean-cli/schema.ts            | allowed |
  | factory/* | rules at schemas            | 0       | none      | README.md                              | allowed |
  | factory/* | skills at .claude/skills    | 1       | clean-cli | .claude/skills/plan/SKILL.md           | refused |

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
  | factory/* | rules at schemas | 0       | schemas/clean-cli/schema.ts | rules | plan  |

## MODIFIED Requirements

### Requirement: A write the policy already resolved reads no work order

`@by:person`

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
  | factory/* | rules at schemas | 1       | schemas/clean-cli/schema.ts | allowed | 1     |
  | factory/* | rules at schemas | 1       | README.md                   | allowed | 0     |
