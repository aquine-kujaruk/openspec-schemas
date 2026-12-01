## MODIFIED Requirements

### Requirement: A change's own artifacts are writable while it is active

`@by:person`

The guard SHALL allow a write to a file of an active change, whether or not it is in implementation, only when the change's schema declares that file, as an artifact or as a record a phase writes. It SHALL refuse a write to any other file of the change, naming the files the schema declares and telling the agent to ask the person where the new one belongs.

#### Scenario Outline: writing `<path>` of the active change `<change>` is `<verdict>`

- **GIVEN** the active change `<change>` <!-- activeChange -->
- **AND** `<changes>` change(s) in implementation <!-- changesInImplementation -->
- **WHEN** an agent is about to write `<path>` <!-- aboutToWrite -->
- **THEN** the write is `<verdict>` <!-- writeVerdict -->

##### Examples:

  | change     | changes | path                                                         | verdict |
  | ---------- | ------- | ------------------------------------------------------------ | ------- |
  | add-orders | 0       | openspec/changes/add-orders/plan.md                          | allowed |
  | add-orders | 0       | openspec/changes/add-orders/specs/orders/list-orders/spec.md | allowed |
  | add-orders | 1       | openspec/changes/add-orders/plan.md                          | allowed |
  | add-orders | 0       | openspec/changes/add-orders/spikes/orders.html               | allowed |
  | add-orders | 0       | openspec/changes/add-orders/notes.md                         | refused |
  | add-orders | 1       | openspec/changes/add-orders/gate.json                        | refused |
