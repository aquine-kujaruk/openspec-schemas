## MODIFIED Requirements

### Requirement: Each session works its change in a worktree of its own

`@by:person`

The flow instruction the package installs SHALL tell the agent to plan and build each change in a git worktree of its own, on the change's own branch, and to work only there. It SHALL tell the agent never to switch the branch of a checkout another session may be using, and to create a worktree instead when the checkout it started in is not on its change's branch, at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it. It SHALL tell the agent to run `pnpm install` and `pnpm exec factory equipment inspect --fix` in a new worktree, which restore what git does not carry. It SHALL tell the agent to remove the worktree and its branch once the change is archived and its pull request merged into `main`, and to update the original checkout.

#### Scenario: the flow instruction keeps each session in its own worktree

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it says to plan and build each change in a worktree of its own, on its own branch <!-- instructionSaysOwnWorktree -->
- **AND** it says never to switch the branch of a checkout another session may be using <!-- instructionForbidsSwitchingSharedCheckout -->
- **AND** it says to create the worktree at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it <!-- instructionSaysWorktreeOutsideProjects -->
- **AND** it says to run `pnpm install` and `pnpm exec factory equipment inspect --fix` in a new worktree <!-- instructionSaysPrepareWorktree -->
- **AND** it says to remove the worktree and its branch once the change is merged into `main` <!-- instructionSaysRemoveMergedWorktree -->
