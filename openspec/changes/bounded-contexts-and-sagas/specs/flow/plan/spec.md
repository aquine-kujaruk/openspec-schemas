## ADDED Requirements

### Requirement: A backend change draws its sagas in Mermaid while planning

`@by:person`

When a change adds or changes a saga of a backend product, the plan SHALL draw it in Mermaid, whole or the part the change touches: a `flowchart` for a saga, with its happy path, its error edges dashed and its compensations in a table beside it, and a `stateDiagram-v2` for a state machine. The first saga of a product SHALL be an open question that names the engine the plan proposes to run it. A frontend state machine is not a saga.

#### Scenario Outline: a change that `<touches>` draws `<diagram>` and asks `<open>` question(s) about the engine

- **GIVEN** a backend product with `<sagas>` saga(s) <!-- productWithSagas -->
- **WHEN** the plan phase writes a change that `<touches>` <!-- planWritesChangeTouching -->
- **THEN** the plan draws `<diagram>` <!-- planDraws -->
- **AND** the plan lists `<open>` open question(s) about the saga engine <!-- planAsksSagaEngine -->

##### Examples:

  | sagas | touches                       | diagram                            | open |
  | ----- | ----------------------------- | ---------------------------------- | ---- |
  | 0     | adds a saga                   | a Mermaid flowchart                | 1    |
  | 1     | changes a saga's compensation | a Mermaid flowchart of that part   | 0    |
  | 1     | changes no saga               | nothing                            | 0    |
