# factory/planning/fetch-artifacts Specification

## Purpose
Bringing an open change from GitHub into a checkout, so a session on any machine works on the plan as it stands.

## Requirements

### Requirement: A fetched change has the files that were published

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

Fetching a change by its name or by the number of its issue SHALL write its plan, its delta spec files and its records exactly as they were published.

#### Scenario Outline: fetching by `<reference>` in an empty checkout leaves the files `<files>`

- **GIVEN** the change `<change>` published from another checkout as the issue `<issue>` <!-- publishedElsewhere -->
- **WHEN** the change is fetched by `<reference>` <!-- fetchChange -->
- **THEN** the files of `<change>` are `<files>` <!-- fetchedFilesAre -->

##### Examples:

  | change     | issue | reference  | files                  |
  | ---------- | ----- | ---------- | ---------------------- |
  | add-orders | 46    | add-orders | identical to published |
  | add-orders | 46    | 46         | identical to published |

### Requirement: Fetching never loses what this checkout wrote

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Fetching SHALL compare each piece of the change, which is what its plan says outside its phases, each phase, each delta spec and each record, with what this checkout last published or fetched. It SHALL update a piece only GitHub changed and SHALL leave a piece only this checkout changed. When a piece changed in both, it SHALL leave the files of that piece, SHALL write its incoming version in a temporary folder and SHALL name that folder, and SHALL still update the pieces only GitHub changed.

#### Scenario Outline: with changes in GitHub `<remote>` and here `<local>`, the files are `<files>` and the incoming version is `<incoming>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** its plan issue was edited in GitHub since: `<remote>` <!-- planIssueEdited -->
- **AND** its local plan was edited since: `<local>` <!-- localPlanEdited -->
- **WHEN** the change is fetched by `<reference>` <!-- fetchChange -->
- **THEN** the files are `<files>` and the incoming version is `<incoming>` <!-- filesAndIncoming -->

##### Examples:

  | change     | reference  | remote | local | files                 | incoming              |
  | ---------- | ---------- | ------ | ----- | --------------------- | --------------------- |
  | add-orders | add-orders | yes    | no    | the ones in GitHub    | not written           |
  | add-orders | add-orders | no     | yes   | the ones written here | not written           |
  | add-orders | add-orders | yes    | yes   | the ones written here | in a temporary folder |

#### Scenario Outline: with phase 1 changed `<first>` and phase 2 changed `<second>`, fetching leaves phase 1 `<one>`, phase 2 `<two>` and the incoming version `<incoming>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** since then a task of phase 1 was ticked `<first>` <!-- phaseOneTickedIn -->
- **AND** since then a task of phase 2 was ticked `<second>` <!-- phaseTwoTickedIn -->
- **WHEN** the change is fetched by `<change>` <!-- fetchChangeByName -->
- **THEN** phase 1 is `<one>` and phase 2 is `<two>` <!-- phasesAre -->
- **AND** the incoming version is `<incoming>` <!-- incomingIs -->

##### Examples:

  | change     | first              | second    | one                 | two                 | incoming                          |
  | ---------- | ------------------ | --------- | ------------------- | ------------------- | --------------------------------- |
  | add-orders | in GitHub          | here      | as GitHub holds it  | as written here     | not written                       |
  | add-orders | in GitHub          | in GitHub | as GitHub holds it  | as GitHub holds it  | not written                       |
  | add-orders | in GitHub          | nowhere   | as GitHub holds it  | as it was           | not written                       |
  | add-orders | in GitHub and here | in GitHub | as written here     | as GitHub holds it  | of phase 1, in a temporary folder |

### Requirement: Fetching an unknown change writes nothing

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

Fetching a change that has no issue, or an issue that holds no plan, SHALL write no file and SHALL say what it did not find.

#### Scenario Outline: fetching `<reference>` fails because `<reason>`

- **GIVEN** a repository with the issue 12, which holds no plan <!-- issueWithoutPlan -->
- **WHEN** the change is fetched by `<reference>` <!-- fetchChange -->
- **THEN** nothing is written because `<reason>` <!-- nothingWrittenBecause -->

##### Examples:

  | reference   | reason                  |
  | ----------- | ----------------------- |
  | add-refunds | add-refunds has no issue |
  | 12          | issue 12 holds no plan  |

### Requirement: A change published in the former layout is fetched whole

`@by:agent` [`@origin:2026-12-25-specs-are-their-own-issues`](https://github.com/aquine-kujaruk/openspec-schemas/issues/391)

A change published while each delta spec was written inside the sub-issue of a phase, or inside the plan's issue, SHALL be fetched with the files it was published with, and publishing it again SHALL move each delta spec to a sub-issue of its own.

#### Scenario Outline: a change whose spec was published in `<holder>` is fetched `<files>` and published again leaves `<specIssues>` spec sub-issue(s)

- **GIVEN** the change `<change>` published when its delta spec was written in `<holder>` <!-- publishedInFormerLayout -->
- **WHEN** the change is fetched by `<reference>` <!-- fetchChange -->
- **THEN** the files of `<change>` are `<files>` <!-- fetchedFilesAre -->
- **AND** publishing `<change>` again leaves `<specIssues>` spec sub-issue(s) and the same files <!-- republishedLeavesSpecIssues -->

##### Examples:

  | change     | holder                   | reference  | files                  | specIssues |
  | ---------- | ------------------------ | ---------- | ---------------------- | ---------- |
  | add-orders | the sub-issue of phase 1 | add-orders | identical to published | 1          |
  | add-orders | the plan issue           | add-orders | identical to published | 1          |
