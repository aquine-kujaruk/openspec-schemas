## ADDED Requirements

### Requirement: A change holds only the files its schema declares

`@by:person`

Every file of an open change SHALL be one its schema declares, as an artifact or as a record a phase writes. Validation SHALL report the change as not ready, naming each undeclared file and telling the agent to ask the person where it belongs.

#### Scenario Outline: a change holding `<file>` is `<readiness>`

- **GIVEN** a change that holds the file `<file>` <!-- changeHoldsFile -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | file                      | readiness |
  | ------------------------- | --------- |
  | .openspec.yaml            | ready     |
  | spikes/orders.html        | ready     |
  | feedback.json             | ready     |
  | notes.md                  | not ready |
  | gate.json                 | not ready |
  | judgements.json           | not ready |
  | evidence.md               | not ready |

### Requirement: Every delta spec is proved by one phase

`@by:person`

Each phase of a plan MAY name, on a `**Proves**` line, the delta specs of the change it makes pass, as `<module>/<use-case>`. Every delta spec of a change that has phases SHALL be proved by exactly one phase, and a phase SHALL name only delta specs the change holds. Validation SHALL report the change as not ready, naming the spec, otherwise.

#### Scenario Outline: a delta spec proved by `<phases>` phase(s) makes the change `<readiness>`

- **GIVEN** a change whose delta spec `<spec>` is proved by `<phases>` phase(s) <!-- phaseProves -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | spec         | phases | readiness |
  | ------------ | ------ | --------- |
  | orders/list  | 1      | ready     |
  | orders/list  | 0      | not ready |
  | orders/list  | 2      | not ready |
