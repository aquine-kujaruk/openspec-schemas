# flow/commit Specification

## Purpose
How the package keeps an agent's commits and pushes to what the project has a place for: the guard every agent's shell commands pass, and what the flow instruction tells an agent to do when the guard refuses.

## Requirements

### Requirement: Every agent's git commands pass the commit guard

`@by:agent` [`@origin:2026-12-06-install-commit-guard`](https://github.com/aquine-kujaruk/openspec-schemas/issues/337)

The guards the package installs SHALL call `factory commit authorize` before each shell command of every agent the package names. Where the agent can filter a hook by the command it is about to run, the guards SHALL call it for every command that names git, including one wrapped in a shell; where it cannot, they SHALL call it for every shell command. The guards SHALL keep the write guard and the completion gate as they are.

#### Scenario Outline: the guards for `<agent>` call `<guard>` on `<tool>`

- **GIVEN** the guards the package installs <!-- installedGuards -->
- **WHEN** they are read for the agent `<agent>` <!-- guardsReadForAgent -->
- **THEN** they call `<guard>` before the agent's `<tool>` tool <!-- guardsCallBeforeTool -->

##### Examples:

  | agent  | guard                    | tool  |
  | ------ | ------------------------ | ----- |
  | claude | factory commit authorize | shell |
  | codex  | factory commit authorize | shell |
  | claude | factory write authorize  | edit  |
  | codex  | factory write authorize  | edit  |

### Requirement: The flow instruction says what to do when the commit guard refuses

`@by:agent` [`@origin:2026-12-06-install-commit-guard`](https://github.com/aquine-kujaruk/openspec-schemas/issues/337)

The flow instruction the package installs SHALL name the commit guard beside the write guard and the completion gate, SHALL say that a commit or a push carries only files the project has a place for and never tool scratch output, and SHALL tell the agent, when it refuses, to leave the file out of the commit or delete it, or to ask the person where it belongs, and never to bypass the guard.

#### Scenario: the flow instruction tells the agent what to do with a refused file

- **GIVEN** the flow instruction the package installs <!-- installedFlowInstruction -->
- **WHEN** the instruction is read <!-- readFlowInstruction -->
- **THEN** it names the commit guard and what it lets into a commit <!-- instructionNamesCommitGuard -->
- **AND** it says to leave a refused file out or ask the person where it belongs, and never to bypass the guard <!-- instructionSaysWhatToDoWhenRefused -->
