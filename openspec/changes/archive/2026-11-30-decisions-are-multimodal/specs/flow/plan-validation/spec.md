## ADDED Requirements

### Requirement: A decision's spike is a file the change holds

`@by:agent`

A line under the plan's Decisions tagged `@spike` SHALL name a file under the change's `spikes/` folder that exists, in any medium. Validation SHALL report the change as not ready, naming the decision, otherwise.

#### Scenario Outline: a decision whose spike `<spike>` makes the change `<readiness>`

- **GIVEN** a change whose decision names the spike `<path>` that `<spike>` <!-- decisionSpike -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | path                | spike                   | readiness |
  | ------------------- | ----------------------- | --------- |
  | spikes/success.mp3  | exists                  | ready     |
  | spikes/status.html  | exists                  | ready     |
  | spikes/map.png      | is named but missing    | not ready |
  | ../other/status.png | lies outside the change | not ready |
  | none                | is not named            | ready     |
