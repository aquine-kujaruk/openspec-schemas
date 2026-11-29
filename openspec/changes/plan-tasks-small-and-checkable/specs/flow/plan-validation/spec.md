## ADDED Requirements

### Requirement: Every task names what it changes

`@by:person`

Every task SHALL name, in backticks, at least one thing a verifier can find: a file or folder path, a symbol, or a command. A phase's last task SHALL name the command that verifies the phase. Validation SHALL report the change as not ready when a task names nothing in backticks, or when the last task of a phase names no command.

#### Scenario Outline: a task written `<task>` as `<position>` makes the change `<readiness>`

- **GIVEN** a change whose plan has a phase whose `<position>` task is `<task>` <!-- phaseTaskAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | position | task                                                                         | readiness |
  | -------- | ---------------------------------------------------------------------------- | --------- |
  | first    | app-domain: write `RestrictedAreaValueObject` with `covers(path)`            | ready     |
  | first    | app-domain: model the plant and its lines                                    | not ready |
  | last     | app-domain: verify the phase: `pnpm run test -- test/unit/change-control`    | ready     |
  | last     | app-domain: verify the phase                                                 | not ready |

### Requirement: The decision model judges whether each task is one checkable step

`@by:person`

When the project configures the key of its decision model, validation SHALL ask that model, for each task, whether it is one step a verifier can check against the repository on its own: it changes one file, one object or one command's behaviour, or runs one command, and says what is true once it is done. Each answer SHALL be recorded in the change with the model that gave it and the text it judged, and the same text SHALL NOT be asked again. Validation SHALL report the change as not ready, naming the task and telling the agent to split it, while the model is less than 90 % sure, or while it could not be asked. Without the key, validation SHALL NOT ask it.

#### Scenario Outline: a task the decision model holds at `<confidence>` with the key `<key>` is `<readiness>`

- **GIVEN** the decision model key is `<key>` <!-- decisionModelKey -->
- **AND** a task `app-domain: write the five sagas` that the decision model holds as one checkable step at `<confidence>` <!-- taskJudgedAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | key        | confidence  | readiness |
  | ---------- | ----------- | --------- |
  | configured | 0.95        | ready     |
  | configured | 0.40        | not ready |
  | configured | unreachable | not ready |
  | absent     | unreachable | ready     |
