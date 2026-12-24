## ADDED Requirements

### Requirement: What serves one run is deleted when that run ends

`@by:person`

The flow instruction the package installs SHALL tell the agent to delete, on a person's machine, whatever it created for one run or one investigation, in the turn that stops needing it and also when the run fails. It SHALL say that a file git ignores is still left behind. It SHALL tell the agent to delete, together with the worktree of a merged change, what the command kept for that change under the system's temporary folder. It SHALL tell the agent to ask before deleting what a person provided, what another session uses or what exists nowhere else.

#### Scenario: the flow instruction leaves nothing behind

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says to delete what served one run or one investigation in the turn that stops needing it <!-- instructionSaysDeleteLeftovers -->
- **AND** it says that a file git ignores is still left behind <!-- instructionSaysIgnoredIsLeft -->
- **AND** it says to delete what the command kept for a merged change under the temporary folder <!-- instructionSaysDeleteFactoryState -->
- **AND** it says to ask before deleting what a person provided, another session uses or exists nowhere else <!-- instructionSaysAskBeforeDeleting -->
