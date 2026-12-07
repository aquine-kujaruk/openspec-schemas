## ADDED Requirements

### Requirement: A change is handed off as GitHub holds it

`@by:agent`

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
