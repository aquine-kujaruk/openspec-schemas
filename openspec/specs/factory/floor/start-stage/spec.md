# factory/floor/start-stage Specification

## Purpose
Starting a stage of a change: what the implementer is told to build next and, in a product whose modules are packages, which modules it touches and the command that checks each of them after every task.

## Requirements

### Requirement: A stage names the module packages it touches and how to check them

`@by:person`

When `factory stage start` starts a phase of a change whose product has module packages, it SHALL print, after the tasks, each module the phase touches, with the command that checks that module and every module that depends on it: `pnpm exec vp run --filter "...@<scope>/<module>" check`. A module is touched when the phase's `**Proves**` line names one of its use cases or a task names a path under that module's folder. For a product without module packages it SHALL print no module check.

#### Scenario Outline: a phase proving `<proves>` with a task on `<path>` prints `<checks>`

- **GIVEN** a ready change of a product whose module packages setting is `<packages>` <!-- changeProductModulePackages -->
- **AND** its next phase proves `<proves>` and has a task on `<path>` <!-- phaseProvesWithTask -->
- **WHEN** the stage is started <!-- stageStarted -->
- **THEN** it prints the module checks `<checks>` <!-- printsModuleChecks -->

##### Examples:

  | packages | proves              | path                                                  | checks                       |
  | on       | billing/pay-invoice | apps/api/src/billing/domain/entities/invoice.entity.ts | ...@api/billing              |
  | on       | billing/pay-invoice | apps/api/src/shared/domain/exceptions/api.exceptions.ts | ...@api/billing, ...@api/shared |
  | off      | billing/pay-invoice | src/billing/domain/entities/invoice.entity.ts          | none                         |
