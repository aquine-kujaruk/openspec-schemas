## ADDED Requirements

### Requirement: The implementer declares what a phase waits on before it yields

`@by:agent`

The implement skill SHALL tell the agent to run `pnpm exec factory stage wait <change> --on helper` before it ends a turn while a helper builds the phase, and `pnpm exec factory stage wait <change> --on person` before it ends a turn whose next task only the person can take, after asking the person for it. It SHALL say that the gate still reports a failing check during the wait, and that the wait ends when the helper finishes with the checks passing or when the person's task is ticked.

#### Scenario Outline: the implement skill tells the agent to run `<command>` when `<situation>`

- **GIVEN** the implement skill the package installs <!-- implementSkill -->
- **WHEN** the agent is about to end a turn because `<situation>` <!-- agentYieldsBecause -->
- **THEN** the skill tells it to run `<command>` first <!-- skillTellsToRun -->

##### Examples:

  | situation                                  | command                                              |
  | ------------------------------------------ | ---------------------------------------------------- |
  | a helper builds the phase                  | pnpm exec factory stage wait <change> --on helper    |
  | the next task is one only the person takes | pnpm exec factory stage wait <change> --on person    |
