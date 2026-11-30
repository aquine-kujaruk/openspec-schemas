## MODIFIED Requirements

### Requirement: The decision model judges whether each task is one checkable step

`@by:person`

When the project configures the key of its decision model, validation SHALL ask that model, for each task, whether it is one step a verifier can check against the repository on its own: it changes one file, one object or one command's behaviour, or runs one command, and says what is true once it is done. Each answer SHALL be recorded in the change with the model that gave it and the text it judged, and the same text SHALL NOT be asked again. Validation SHALL list as advice, naming the task and telling the agent to split it, every task the model is less than 90 % sure of, or could not be asked about. The advice SHALL NOT make the change not ready. Without the key, validation SHALL NOT ask it.

#### Scenario Outline: a task the decision model holds at `<confidence>` with the key `<key>` is `<readiness>` with `<advice>` advice

- **GIVEN** the decision model key is `<key>` <!-- decisionModelKey -->
- **AND** a task `app-domain: write the five sagas` that the decision model holds as one checkable step at `<confidence>` <!-- taskJudgedAt -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<advice>` advice is listed <!-- adviceListed -->

##### Examples:

  | key        | confidence  | readiness | advice |
  | ---------- | ----------- | --------- | ------ |
  | configured | 0.95        | ready     | 0      |
  | configured | 0.40        | ready     | 1      |
  | configured | unreachable | ready     | 1      |
  | absent     | unreachable | ready     | 0      |
