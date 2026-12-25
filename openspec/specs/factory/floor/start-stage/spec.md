# factory/floor/start-stage Specification

## Purpose
Starting a stage of a change: what the implementer is told to build next and, in a product whose modules are packages, which modules it touches and the command that checks each of them after every task.

## Requirements

### Requirement: A stage names the module packages it touches and how to check them

`@by:agent` [`@origin:2026-12-25-specs-are-their-own-issues`](https://github.com/aquine-kujaruk/openspec-schemas/issues/391)

When `factory stage start` starts a phase of a change whose product has module packages, it SHALL print, after the tasks, each module the phase touches, with the command that checks that module and every module that depends on it: `pnpm exec vp run --filter "...@<scope>/<module>" check`. A module is touched when a task of the phase names a path under that module's folder, or when a delta spec of the change is of one of its use cases. A phase that carries a `**Proves**` line, as plans did before the specs stood on their own, SHALL count only the delta specs that line names. For a product without module packages it SHALL print no module check.

#### Scenario Outline: a phase proving `<proves>` with a task on `<path>` prints `<checks>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** its next phase proves `<proves>` and has a task on `<path>` <!-- phaseProvesWithTask -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the module checks `<checks>` <!-- printsModuleChecks -->

##### Examples:

  | packages | proves              | path                                                    | checks                          |
  | on       | billing/pay-invoice | apps/api/src/billing/domain/entities/invoice.entity.ts  | ...@api/billing                 |
  | on       | billing/pay-invoice | apps/api/src/shared/domain/exceptions/api.exceptions.ts | ...@api/billing, ...@api/shared |
  | off      | billing/pay-invoice | src/billing/domain/entities/invoice.entity.ts           | none                            |

#### Scenario Outline: a phase that names no spec, of a change with the spec `<spec>` and a task on `<path>`, prints `<checks>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** its delta spec is `<spec>` and its next phase names no spec and has a task on `<path>` <!-- phaseWithoutProvesWithTask -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the module checks `<checks>` <!-- printsModuleChecks -->

##### Examples:

  | packages | spec                | path                                                    | checks                          |
  | on       | billing/pay-invoice | apps/api/src/shared/domain/exceptions/api.exceptions.ts | ...@api/billing, ...@api/shared |

### Requirement: A stage records the session that starts it

`@by:agent` [`@origin:2026-12-05-gate-waits-on-work-in-flight`](https://github.com/aquine-kujaruk/openspec-schemas/issues/315)

When the agent running `factory stage start` exposes its session, starting the stage SHALL record that session as the stage's owner, in the factory state of the checkout and outside the repository. When the agent exposes none, the stage SHALL record no owner.

#### Scenario Outline: starting a stage while the agent exposes `<exposed>` records `<owner>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** the agent exposes `<exposed>` <!-- agentExposesSession -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** the stage records the owner `<owner>` <!-- stageRecordsOwner -->

##### Examples:

  | packages | exposed     | owner  |
  | -------- | ----------- | ------ |
  | off      | session s-1 | s-1    |
  | off      | nothing     | nobody |

### Requirement: A stage of a change of several products prepares each one

`@by:person` [`@origin:2026-12-25-one-change-crosses-products`](https://github.com/aquine-kujaruk/openspec-schemas/issues/411)

When `factory stage start` starts a phase of a change that names several products, it SHALL prepare every one of them, generate the tests of each product's delta specs in that product, and print the products it opened. It SHALL print the module checks of the products the phase builds, or of all of them when the phase names no workstream.

#### Scenario Outline: a phase that builds `<workstream>` in a change of `<products>` prints `<checks>`

- **GIVEN** a ready change of the products `<products>`, each with a delta spec of its module `billing` <!-- changeOfProducts -->
- **AND** its next phase builds `<workstream>` <!-- phaseBuilds -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the products `<products>` <!-- printsProducts -->
- **AND** it prints the module checks `<checks>` <!-- printsModuleChecks -->
- **AND** each product of `<products>` holds the generated tests of its own spec <!-- productsHoldTests -->

##### Examples:

  | products | workstream     | checks                          |
  | -------- | -------------- | ------------------------------- |
  | api, web | api/app-domain | ...@api/billing                 |
  | api, web | web/app-domain | ...@web/billing                 |
  | api, web | none           | ...@api/billing, ...@web/billing |
