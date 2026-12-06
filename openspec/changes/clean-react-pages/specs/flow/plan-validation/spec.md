## ADDED Requirements

### Requirement: A web change that lists screens carries the walk of the app

`@by:person`

In a change whose schema declares a spike workstream, a plan that lists at least one screen SHALL carry a procedure tagged `@topic:local-walk` whose `@env` names `local`. Validation SHALL report the change as not ready otherwise, naming the procedure to add. A plan that lists no screen, and a change whose schema declares no spike workstream, SHALL NOT be asked for it.

#### Scenario Outline: a `<schema>` change with `<screens>` screen(s) and a walk `<walk>` is `<readiness>`

- **GIVEN** a change made with the schema `<schema>` <!-- changeWithSchema -->
- **AND** its plan lists `<screens>` approved screen(s) <!-- planScreens -->
- **AND** its plan carries a walk procedure `<walk>` <!-- planWalkProcedure -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | schema        | screens | walk                                  | readiness |
  | ------------- | ------- | ------------------------------------- | --------- |
  | clean-react   | 1       | tagged @topic:local-walk @env:local   | ready     |
  | clean-react   | 2       | tagged @topic:local-walk @env:local   | ready     |
  | clean-react   | 1       | absent                                | not ready |
  | clean-react   | 1       | tagged @topic:local-walk @env:prod    | not ready |
  | clean-react   | 1       | tagged @topic:local-run @env:local    | not ready |
  | clean-react   | 0       | absent                                | ready     |
  | clean-backend | 0       | absent                                | ready     |
