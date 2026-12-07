## ADDED Requirements

### Requirement: The implementer takes the change from where it lives

`@by:person`

In a project whose artifacts live in GitHub, an implementer whose checkout lacks the change SHALL take it from GitHub, SHALL build it on a branch named after the change in a worktree of its own, and SHALL publish the plan each time a phase closes, so its issue shows what is done.

#### Scenario Outline: an implementer whose checkout `<checkout>`, with artifacts in `<place>`, starts from `<start>`

- **GIVEN** an approved change whose artifacts live in `<place>` <!-- approvedChangeIn -->
- **AND** an implementer whose checkout `<checkout>` <!-- implementerCheckout -->
- **WHEN** the implement phase starts <!-- implementStarts -->
- **THEN** it starts from `<start>` <!-- startsFrom -->

##### Examples:

  | place            | checkout         | start                |
  | ---------------- | ---------------- | -------------------- |
  | GitHub           | lacks the change | the plan's issue     |
  | GitHub           | holds the change | the files it has     |
  | the local folder | holds the change | the files it has     |
