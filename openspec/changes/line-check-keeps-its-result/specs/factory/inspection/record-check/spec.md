## ADDED Requirements

### Requirement: A line check keeps the result of its own process

`@by:person`

Each run of `factory line check` SHALL record, before it exits, its exit status, the product it checked and the revision it ran on: the commit and a fingerprint of the working tree. The record SHALL be written by the check process itself, so that what an agent does with the output afterwards (a pipe to `tail`, a summary) cannot change it. `factory line check --last` SHALL report the recorded result, naming the product and the commit, and SHALL exit 0 only when the recorded check passed on the tree as it is now.

#### Scenario Outline: a line check that `<check>` and whose output is summarised is reported `<verdict>`

- **GIVEN** a product under git <!-- productUnderGit -->
- **AND** the product's line check `<check>` <!-- lineCheckWould -->
- **WHEN** the line check runs with its output summarised by `tail` <!-- lineCheckSummarised -->
- **AND** the last line check is read <!-- lastCheckRead -->
- **THEN** it is reported `<verdict>`, naming the product and the commit <!-- lastCheckReportedAs -->
- **AND** reading it exits with status `<status>` <!-- lastCheckExitsWith -->

##### Examples:

  | check  | verdict | status |
  | ------ | ------- | ------ |
  | passes | passed  | 0      |
  | fails  | failed  | 1      |

### Requirement: A summary with no record of the check is not verified

`@by:person`

`factory line check --last` SHALL report the check `not verified` and exit 1 when no line check of the product was recorded, and when the working tree changed after the recorded check ran, because then no result of a check process covers the tree.

#### Scenario Outline: reading the last line check when `<state>` reports `not verified`

- **GIVEN** a product under git <!-- productUnderGit -->
- **AND** `<state>` <!-- lastCheckState -->
- **WHEN** the last line check is read <!-- lastCheckRead -->
- **THEN** it is reported `not verified`, saying `<reason>` <!-- lastCheckNotVerified -->
- **AND** reading it exits with status `1` <!-- lastCheckExitsWith -->

##### Examples:

  | state                                         | reason             |
  | --------------------------------------------- | ------------------ |
  | no line check has run                         | no line check ran  |
  | a file changed after a passing line check ran | the tree changed   |
