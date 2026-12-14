## ADDED Requirements

### Requirement: The report names each ticked task that keeps a change not verified

`@by:person`

When verify cannot prove a ticked task, the report of `factory work-order inspect` SHALL name that task and the paths it names that did not change. It SHALL NOT name a task it proved. The verdict, the exit code and every other reason the report gives SHALL stay as they are.

#### Scenario Outline: `<pending>` unproved and `<closed>` proved ticked task(s) make the change `<verdict>` and the report names `<named>`

- **GIVEN** a built change with `<scenarios>` scenario(s) <!-- builtChangeWithScenarios -->
- **AND** every check of its workstreams passes <!-- everyCheckPasses -->
- **AND** its plan has `<pending>` ticked task(s) whose paths did not change and `<closed>` whose paths changed <!-- tickedTasksByState -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the change is reported `<verdict>` <!-- changeReportedAs -->
- **AND** the report names `<named>` unproved task(s) and no proved one <!-- reportNamesUnprovedTasks -->

##### Examples:

  | scenarios | pending | closed | verdict      | named |
  | --------- | ------- | ------ | ------------ | ----- |
  | 0         | 2       | 1      | not verified | 2     |
  | 0         | 0       | 1      | verified     | 0     |
  | 0         | 0       | 0      | verified     | 0     |
