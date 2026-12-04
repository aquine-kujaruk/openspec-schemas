## MODIFIED Requirements

### Requirement: Setup without repair reports and changes nothing

`@by:agent`

When setup runs without repair, it SHALL report each thing the flow needs and the project lacks, SHALL exit with status 1 when it reports any, and SHALL change no file of the project.

#### Scenario Outline: a project lacking `<requirement>` is reported and left as it was

- **GIVEN** a project lacking `<requirement>` <!-- projectLacking -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->
- **AND** `<changedFiles>` file(s) of the project changed <!-- projectFilesChanged -->

##### Examples:

  | requirement        | report  | status | changedFiles |
  | ------------------ | ------- | ------ | ------------ |
  | the pinned command | missing | 1      | 0            |
  | a schema link      | missing | 1      | 0            |
  | a test runner      | missing | 1      | 0            |
  | a type checker     | missing | 1      | 0            |
  | the type definitions | missing | 1    | 0            |

### Requirement: Setup repairs only what the package owns

`@by:agent`

When setup runs with repair, it SHALL repair the pinned command, the schema links, the consolidated roots and the flow instruction's section, and SHALL still report as missing what the project must supply itself: its test runner, its type checker and the type definitions the package declares.

#### Scenario Outline: `<requirement>` is `<report>` after setup with repair

- **GIVEN** a project lacking `<requirement>` <!-- projectLacking -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | requirement            | report   | status |
  | ---------------------- | -------- | ------ |
  | the pinned command     | repaired | 0      |
  | a schema link          | repaired | 0      |
  | the consolidated roots | repaired | 0      |
  | a test runner          | missing  | 1      |
  | a type checker         | missing  | 1      |
  | the type definitions   | missing  | 1      |
