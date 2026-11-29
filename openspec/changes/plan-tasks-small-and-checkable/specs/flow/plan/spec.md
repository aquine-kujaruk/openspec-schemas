## ADDED Requirements

### Requirement: A plan lists one task per step a verifier checks

`@by:person`

The plan instruction SHALL tell the agent to write one task per file, object or command a phase changes, each naming in backticks what it changes and saying what is true once it is done, and to close each phase with a task naming the command that verifies it. A task that would change several objects SHALL be split into one task per object. The instruction SHALL show one task that is too broad beside the tasks that replace it.

#### Scenario: the plan instruction teaches small tasks

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it says to write one task per file, object or command, naming it in backticks <!-- instructionSaysOneTaskPerStep -->
- **AND** it shows a broad task split into checkable tasks <!-- instructionShowsSplitExample -->
