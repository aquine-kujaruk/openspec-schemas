## ADDED Requirements

### Requirement: A task that leaves its files unchanged names the command that checks it

`@by:agent`

A task MAY end with the tag `@unchanged` when it may leave every file it names as it is: a check, a read or a run. Such a task SHALL name in backticks a command that a verifier can run. Validation SHALL report the change as not ready when a task tagged `@unchanged` names no command, and SHALL judge a task the same way whether it is ticked or not.

#### Scenario Outline: a task `<task>` that is ticked `<ticked>` makes the change `<readiness>`

- **GIVEN** a change whose plan has a phase whose `<position>` task is `<task>` <!-- phaseTaskAt -->
- **AND** that task is ticked: `<ticked>` <!-- phaseTaskTicked -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | position | task                                                                                    | ticked | readiness |
  | -------- | --------------------------------------------------------------------------------------- | ------ | --------- |
  | first    | app-domain: check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged | no     | ready     |
  | first    | app-domain: check `src/orders/adapter.ts` with `pnpm vitest run test/orders` @unchanged | yes    | ready     |
  | first    | app-domain: check that `src/orders/adapter.ts` reads both traces @unchanged             | no     | not ready |
  | first    | app-domain: check that `src/orders/adapter.ts` reads both traces @unchanged             | yes    | not ready |
  | first    | app-domain: delete `src/desk/system-map.stub.ts`, which nothing reads                   | no     | ready     |
  | first    | app-domain: delete `src/desk/system-map.stub.ts`, which nothing reads                   | yes    | ready     |
