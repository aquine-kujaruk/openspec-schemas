## ADDED Requirements

### Requirement: Archiving a change of GitHub names the issues its pull request closes

`@by:agent`

Archiving a change whose artifacts live in GitHub SHALL publish it as it was finished and SHALL print the line that closes its plan and its phases when the pull request merges. When it cannot be published, the change SHALL stay active with the reason.

#### Scenario Outline: archiving a change whose publication `<publication>` leaves it `<place>` and prints `<line>`

- **GIVEN** a verified change `<change>` in GitHub as the issue 46 with the sub-issues 47 and 48, whose publication `<publication>` <!-- verifiedChangeInGithub -->
- **WHEN** the change `<change>` is archived on `<date>` <!-- archiveChange -->
- **THEN** the change is `<place>` and the report holds `<line>` <!-- changePlaceAndLine -->

##### Examples:

  | change     | publication | date       | place    | line                                  |
  | ---------- | ----------- | ---------- | -------- | ------------------------------------- |
  | add-orders | works       | 2026-12-08 | archived | Closes #46, closes #47, closes #48    |
  | add-orders | fails       | 2026-12-08 | active   | add-orders could not be published     |
