## ADDED Requirements

### Requirement: A removed requirement holds only its name

`@by:person`

A requirement a delta spec lists under `## REMOVED Requirements` SHALL hold only its `### Requirement:` heading, with its tags on a line above the heading. Verify cannot read a delta spec whose removed requirement holds any text under its heading: a reason, a migration note, a comment, a scenario or a tag line. Validation SHALL report the change as not ready for each removed requirement that holds text, naming the requirement and the delta spec and saying that a REMOVED requirement holds only its name, and SHALL judge the requirements a delta spec adds or modifies as before.

#### Scenario Outline: a removed requirement `<name>` written `<written>` makes the change `<readiness>`

- **GIVEN** a delta spec that removes the requirement `<name>`, written `<written>` <!-- deltaSpecRemovingRequirement -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `removed-requirement-holds-only-its-name` name `<name>` and say that a REMOVED requirement holds only its name <!-- removedRequirementFindings -->

##### Examples:

  | name          | written                                                     | readiness | findings |
  | ------------- | ----------------------------------------------------------- | --------- | -------- |
  | List orders   | with its heading alone                                      | ready     | 0        |
  | List orders   | with a tag line above its heading                           | ready     | 0        |
  | List orders   | with a reason under its heading                             | not ready | 1        |
  | List orders   | with a reason and a migration under its heading             | not ready | 1        |
  | List orders   | with a tag line under its heading                           | not ready | 1        |
  | List orders   | with a comment under its heading                            | not ready | 1        |
  | List orders   | with a scenario under its heading                           | not ready | 1        |
  | List orders   | with a reason, after an added requirement                   | not ready | 1        |
  | Cancel orders | with a reason, after a removed requirement that holds none  | not ready | 1        |
