# factory/floor/dispatch-work-order Specification

## Purpose
Handing an approved change to its implementation: the project says where a change is built, in the same session or through a command it names, and the handoff takes it there.

## Requirements

### Requirement: A ready change is handed to the runner the project configures

`@by:person`

The handoff SHALL hand a change that validation reports ready to the runner the project configures. With no runner configured, or with the runner `session`, it SHALL say that the change is built in the same session with the implement phase. With a command as runner, it SHALL run that command with the change's name in place of `{change}`, and SHALL exit with the command's status.

#### Scenario Outline: handing `<change>` to the runner `<runner>` gives `<outcome>`

- **GIVEN** a project whose runner is `<runner>` <!-- projectRunner -->
- **AND** a change `<change>` that validation reports ready <!-- readyChange -->
- **WHEN** the change `<change>` is handed off <!-- handOff -->
- **THEN** the handoff gives `<outcome>` <!-- handoffGives -->
- **AND** it exits with status `<status>` <!-- handoffExitStatus -->

##### Examples:

  | runner                          | change     | outcome                                   | status |
  | ------------------------------- | ---------- | ----------------------------------------- | ------ |
  | none                            | add-orders | build add-orders in this session          | 0      |
  | session                         | add-orders | build add-orders in this session          | 0      |
  | command `remote {change}`       | add-orders | the command received add-orders           | 0      |
  | command `remote {change}; exit 3` | add-orders | the command received add-orders         | 3      |

### Requirement: A change that is not ready is not handed off

`@by:agent`

The handoff SHALL hand off nothing, SHALL exit with status 1 and SHALL name what keeps the change from being ready, when validation does not report it ready.

#### Scenario Outline: handing off a change that is `<state>` hands off `<handed>`

- **GIVEN** a project whose runner is `<runner>` <!-- projectRunner -->
- **AND** a change `<change>` that is `<state>` <!-- changeInState -->
- **WHEN** the change `<change>` is handed off <!-- handOff -->
- **THEN** the runner received `<handed>` <!-- runnerReceived -->
- **AND** it exits with status `<status>` <!-- handoffExitStatus -->

##### Examples:

  | runner                    | state                          | handed     | status | change     |
  | ------------------------- | ------------------------------ | ---------- | ------ | ---------- |
  | command `remote {change}` | ready                          | add-orders | 0      | add-orders |
  | command `remote {change}` | not approved                   | nothing    | 1      | add-orders |
  | command `remote {change}` | listing an open question       | nothing    | 1      | add-orders |
  | session                   | not approved                   | nothing    | 1      | add-orders |

### Requirement: Implementation starts in the checkout that owns the plan

`@by:agent`

A handoff SHALL identify the checkout containing the approved change. A local runner SHALL start there. When the runner launches a new agent session it SHALL bind the session to that checkout before implementation. If the current session belongs to a different checkout, the handoff SHALL direct the launcher to the correct one before any product edit. The receiving agent SHALL confirm the approved change and the project's expected instructions and hooks there.

#### Scenario Outline: handing off from `<session>` to `<checkout>` gives `<action>`

- **GIVEN** the approved change lives in `<checkout>` <!-- approvedCheckout -->
- **AND** the receiving session is attached to `<session>` <!-- receivingSessionCheckout -->
- **WHEN** the checkout for implementation is selected <!-- selectImplementationCheckout -->
- **THEN** the handoff calls for `<action>` <!-- checkoutHandoffAction -->

##### Examples:

  | session         | checkout        | action                                     |
  | --------------- | --------------- | ------------------------------------------ |
  | project root    | project root    | continue in this session                   |
  | change worktree | change worktree | continue in this session                   |
  | project root    | change worktree | bind the implementation to change worktree |

### Requirement: A change is handed off as GitHub holds it

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

In a project whose artifacts live in GitHub, the handoff SHALL hand off nothing while the change has something GitHub lacks, and SHALL say to publish it.

#### Scenario Outline: handing off a change whose artifacts are `<published>` hands off `<handed>`

- **GIVEN** a project whose runner is `<runner>` <!-- projectRunner -->
- **AND** a ready change `<change>` whose artifacts are `<published>` <!-- readyChangePublished -->
- **WHEN** the change `<change>` is handed off <!-- handOff -->
- **THEN** the runner received `<handed>` <!-- runnerReceived -->
- **AND** it exits with status `<status>` <!-- handoffExitStatus -->

##### Examples:

  | runner                    | change     | published               | handed     | status |
  | ------------------------- | ---------- | ----------------------- | ---------- | ------ |
  | command `remote {change}` | add-orders | as GitHub holds them    | add-orders | 0      |
  | command `remote {change}` | add-orders | newer than in GitHub    | nothing    | 1      |
  | command `remote {change}` | add-orders | in the local folder     | add-orders | 0      |

### Requirement: The order that starts a build may name its models

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

`factory work-order dispatch <change> [--models <entries>]` SHALL pass the models it is given on to whoever builds, as they came. With no runner configured, or with the runner `session`, it SHALL say them beside the change, so that the implement skill gives them to the workflow. With a command as runner it SHALL put them in place of `{models}`, and SHALL say that they were not passed when the command has no such place. It SHALL refuse an entry whose key is neither the number of a phase, `<product>/<workstream>`, a kind of builder nor `default`. With no model given it SHALL name none.

#### Scenario Outline: handing off `add-orders` to the runner `<runner>` with the models `<models>` gives `<outcome>`

- **GIVEN** a change that validation reports `ready` <!-- changeValidationReports -->
- **AND** the project configures the runner `<runner>` <!-- projectConfiguresRunner -->
- **WHEN** the change is handed off with the models `<models>` <!-- handOffWithModels -->
- **THEN** the handoff gives `<outcome>` <!-- handoffGives -->

##### Examples:

  | runner                               | models            | outcome                                                    |
  | ------------------------------------ | ----------------- | ---------------------------------------------------------- |
  | session                              | none              | build it here with the implement phase, naming no model    |
  | session                              | default=sonnet    | build it here with the implement phase, with default=sonnet |
  | build {change} --models {models}     | default=sonnet    | the command run with default=sonnet                        |
  | build {change}                       | default=sonnet    | the command run, saying the models were not passed         |
  | session                              | everything=sonnet | refused, naming the key everything                         |
