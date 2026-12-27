# factory/inspection/await-stage Specification

## Purpose
Declaring what the phase being built waits on: a helper that builds it, or the person, who must take its next task, so that the completion gate stops sending the main agent back to work that is already in hand.

## Requirements

### Requirement: The main agent says what the phase being built waits on

`@by:agent` [`@origin:2026-12-27-tests-by-context`](https://github.com/aquine-kujaruk/openspec-schemas/issues/497)

`factory stage wait <change> --on helper|person` SHALL record, for a change in implementation, that the phase being built waits on a helper or on the person, together with that phase and its first pending task. It SHALL refuse, naming the reason, a change that is not in implementation, a change with no pending task, and a value of `--on` other than `helper` or `person`.

#### Scenario Outline: waiting on `<awaited>` for a change that is `<state>` is `<outcome>`

- **GIVEN** a change that is `<state>` <!-- changeInState -->
- **WHEN** the main agent declares the phase waits on `<awaited>` <!-- declareWait -->
- **THEN** the wait is `<outcome>` <!-- waitOutcome -->

##### Examples:

  | state                     | awaited| outcome                          |
  | ------------------------- | ------ | -------------------------------- |
  | task pending in phase one | helper | recorded on a helper             |
  | task pending in phase one | person | recorded on the person           |
  | task pending in phase one | nobody | refused: helper or person        |
  | not in implementation     | helper | refused: not in implementation   |
  | every task done           | person | refused: no pending task         |
