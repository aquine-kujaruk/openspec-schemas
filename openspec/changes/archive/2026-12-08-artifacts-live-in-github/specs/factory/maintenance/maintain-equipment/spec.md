## ADDED Requirements

### Requirement: The working copy of a change in GitHub stays out of the history

`@by:agent`

In a project whose artifacts live in GitHub, the section of the ignore file the package owns SHALL also hold the plan, the delta specs and the records of open changes, and SHALL NOT hold their spikes or the archive. In a project whose artifacts live in the local folder it SHALL hold none of them.

#### Scenario Outline: with artifacts in `<place>`, `<file>` is `<tracked>`

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **WHEN** setup runs with repair <!-- runSetupWithRepair -->
- **THEN** the file `<file>` is `<tracked>` <!-- fileIsTracked -->

##### Examples:

  | place            | file                                                 | tracked          |
  | ---------------- | ---------------------------------------------------- | ---------------- |
  | GitHub           | openspec/changes/add-orders/plan.md                  | ignored          |
  | GitHub           | openspec/changes/add-orders/specs/orders/list/spec.md | ignored         |
  | GitHub           | openspec/changes/add-orders/spikes/orders.html       | in the history   |
  | GitHub           | openspec/changes/archive/2026-12-01-add-orders/plan.md | in the history |
  | the local folder | openspec/changes/add-orders/plan.md                  | in the history   |
