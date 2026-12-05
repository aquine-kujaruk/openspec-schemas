## ADDED Requirements

### Requirement: The plan instruction names a delta spec by its path

`@by:agent`

The plan instruction and the plan template SHALL tell the agent to name, on a phase's `**Proves**` line, each delta spec by its path under the change's `specs/` folder without `/spec.md`, `<product>/<module>/<use-case>` in a project with products, and to leave the line out when the phase proves no delta spec.

#### Scenario: the plan instruction names a delta spec by its path

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the plan's instruction is read <!-- readPlanInstruction -->
- **THEN** it says to name each delta spec by its path under `specs/` without `/spec.md` <!-- instructionNamesSpecByPath -->
- **AND** it says to leave the line out when the phase proves no delta spec <!-- instructionSaysLeaveProvesOut -->
