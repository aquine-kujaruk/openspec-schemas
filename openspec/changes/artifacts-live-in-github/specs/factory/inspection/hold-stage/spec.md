## ADDED Requirements

### Requirement: A turn does not end with a decision GitHub lacks

`@by:person`

In a project whose artifacts live in GitHub, the gate SHALL refuse the main agent's finish while an open change of its checkout, planned or in implementation, has something GitHub lacks, and SHALL name the change to publish. A helper SHALL NOT be held by it. In a project whose artifacts live in the local folder the gate SHALL NOT look at it.

#### Scenario Outline: the `<agentKind>` agent finishing with a `<state>` change that is `<published>` in `<place>` is `<verdict>`

- **GIVEN** an open change `<state>` whose artifacts live in `<place>` and are `<published>` <!-- openChangePublished -->
- **WHEN** the `<agentKind>` agent is about to finish <!-- aboutToFinish -->
- **THEN** finishing is `<verdict>` <!-- finishVerdict -->

##### Examples:

  | state         | place            | published   | agentKind | verdict |
  | ------------- | ---------------- | ----------- | --------- | ------- |
  | being planned | GitHub           | published   | main      | allowed |
  | being planned | GitHub           | unpublished | main      | refused |
  | being planned | GitHub           | unpublished | helper    | allowed |
  | being planned | the local folder | unpublished | main      | allowed |
