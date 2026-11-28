## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: An agent never writes the harness

`@by:person`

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
