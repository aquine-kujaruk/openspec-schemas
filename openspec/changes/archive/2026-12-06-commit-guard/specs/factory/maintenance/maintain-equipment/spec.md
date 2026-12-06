## MODIFIED Requirements

### Requirement: Setup repairs only what the package owns

`@by:agent`

When setup runs with repair, it SHALL repair the pinned command, the schema links, the consolidated roots, the flow instruction's section and the scratch ignore block, and SHALL still report as missing what the project must supply itself: its test runner, its type checker and the type definitions the package declares.

#### Scenario Outline: `<requirement>` is `<report>` after setup with repair

- **GIVEN** a project lacking `<requirement>` <!-- projectLacking -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->
- **AND** it exits with status `<status>` <!-- setupExitStatus -->

##### Examples:

  | requirement              | report   | status |
  | ------------------------ | -------- | ------ |
  | the pinned command       | repaired | 0      |
  | a schema link            | repaired | 0      |
  | the consolidated roots   | repaired | 0      |
  | the scratch ignore block | repaired | 0      |
  | a test runner            | missing  | 1      |
  | a type checker           | missing  | 1      |
  | the type definitions     | missing  | 1      |

## ADDED Requirements

### Requirement: Setup keeps tool scratch output out of the history through the project's ignore file

`@by:agent`

The project's ignore file SHALL hold, as one marked section the package owns, every place the package names as tool scratch output. Setup without repair SHALL report the section as missing when the file lacks it, and as drift when it differs from the package's list. Setup with repair SHALL write the section, creating the file when the project has none, SHALL keep every line the project wrote outside it, and running it again SHALL NOT add the section a second time.

#### Scenario Outline: an ignore file with `<ownLines>` own line(s) and a `<section>` section holds `<copies>` current section(s)

- **GIVEN** a project whose ignore file holds `<ownLines>` line(s) of its own <!-- ignoreFileWithOwnLines -->
- **AND** its scratch ignore block is `<section>` <!-- scratchBlockIs -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the ignore file holds the current scratch ignore block `<copies>` time(s) <!-- ignoreFileHoldsScratchBlock -->
- **AND** the ignore file holds `<ownLinesAfter>` line(s) of the project's own <!-- ignoreFileOwnLines -->

##### Examples:

  | ownLines | section  | copies | ownLinesAfter |
  | -------- | -------- | ------ | ------------- |
  | 0        | absent   | 1      | 0             |
  | 4        | absent   | 1      | 4             |
  | 4        | current  | 1      | 4             |
  | 4        | outdated | 1      | 4             |

#### Scenario Outline: `<requirement>` in a `<section>` state is reported as `<report>`

- **GIVEN** a project whose ignore file holds `<ownLines>` line(s) of its own <!-- ignoreFileWithOwnLines -->
- **AND** its scratch ignore block is `<section>` <!-- scratchBlockIs -->
- **WHEN** setup runs without repair <!-- runSetupWithoutRepair -->
- **THEN** it reports `<requirement>` as `<report>` <!-- reportsRequirementAs -->

##### Examples:

  | ownLines | section  | requirement              | report  |
  | -------- | -------- | ------------------------ | ------- |
  | 4        | absent   | the scratch ignore block | missing |
  | 4        | outdated | the scratch ignore block | drift   |
