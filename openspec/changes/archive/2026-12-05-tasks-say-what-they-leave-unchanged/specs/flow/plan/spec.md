## ADDED Requirements

### Requirement: The plan instruction says how verify proves a task

`@by:agent`

The plan instruction SHALL tell the agent that a task names in backticks what it changes and MAY name what it reads, that verify proves a ticked task when one path it names changed, or when every path it names is deleted by the task, ignored by git or outside the repository, and that a task which may change nothing ends with `@unchanged` and names the command that checks it.

#### Scenario: the plan instruction says how verify proves a task

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it says a task may name what it reads and verify needs one named path to change <!-- instructionSaysOneNamedPathChanges -->
- **AND** it says a task that may change nothing ends with `@unchanged` and names its command <!-- instructionSaysUnchangedNamesCommand -->
