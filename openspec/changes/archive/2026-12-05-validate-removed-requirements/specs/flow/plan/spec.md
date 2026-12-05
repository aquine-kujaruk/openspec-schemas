## ADDED Requirements

### Requirement: The delta spec instruction says what a removed requirement holds

`@by:person`

The instruction and the template of the delta specs SHALL tell the agent that a requirement under `## REMOVED Requirements` holds only its `### Requirement:` heading, with its tags on a line above it, and that the reason it is removed goes in the plan. The instruction SHALL ask for the line that says who decided a requirement only on the requirements a delta spec adds or modifies.

#### Scenario: the delta spec instruction says what a removed requirement holds

- **GIVEN** each schema the package builds <!-- eachBuiltSchema -->
- **WHEN** the delta spec's instruction and template are read <!-- readSpecsInstructionAndTemplate -->
- **THEN** they say a removed requirement holds only its `### Requirement:` heading, with its tags above it <!-- instructionSaysRemovedHoldsOnlyItsName -->
- **AND** they say the reason a requirement is removed goes in the plan <!-- instructionSaysRemovalReasonGoesInPlan -->
- **AND** the instruction says only an added or modified requirement starts with who decided it <!-- instructionScopesWhoDecided -->
