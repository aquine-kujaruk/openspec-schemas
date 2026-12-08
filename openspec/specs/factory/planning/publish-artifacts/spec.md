# factory/planning/publish-artifacts Specification

## Purpose
Writing an open change to the place its project configures, so the person and whoever builds it read the same plan from anywhere while it is being decided.

## Requirements

### Requirement: A change is published as one issue with one sub-issue per phase

`@by:person`

In a project whose artifacts live in GitHub, publishing a change SHALL write its plan as one issue, SHALL write each phase as a sub-issue of it, in order, and SHALL write each delta spec inside the sub-issue of the phase that proves it. A delta spec no phase proves SHALL go in the plan's issue. In a project whose artifacts live in the local folder, publishing SHALL write nothing and say so.

#### Scenario Outline: a change with `<phases>` phase(s) whose artifacts live in `<place>` leaves `<plans>` plan issue(s) and `<subIssues>` sub-issue(s)

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **AND** the change `<change>` has `<phases>` phase(s) and the first one proves `<spec>` <!-- changeWithPhases -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** there are `<plans>` plan issue(s) with `<subIssues>` sub-issue(s) <!-- issuesWritten -->
- **AND** the spec `<spec>` is in `<holder>` <!-- specIsIn -->

##### Examples:

  | place            | change     | phases | spec               | plans | subIssues | holder                   |
  | ---------------- | ---------- | ------ | ------------------ | ----- | --------- | ------------------------ |
  | GitHub           | add-orders | 2      | orders/list-orders | 1     | 2         | the sub-issue of phase 1 |
  | GitHub           | add-orders | 0      | orders/list-orders | 1     | 0         | the plan issue           |
  | the local folder | add-orders | 2      | orders/list-orders | 0     | 0         | no issue                 |

### Requirement: Publishing again writes only what changed

`@by:agent`

Publishing a change already in GitHub SHALL write only the issues whose text differs, SHALL create the sub-issue of a new phase, and SHALL close the sub-issue of a phase the plan no longer has. It SHALL never create a second issue for the same plan.

#### Scenario Outline: after `<edit>`, publishing writes `<written>`, creates `<created>` and closes `<closed>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** since then `<edit>` <!-- editSincePublished -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** it writes `<written>`, creates `<created>` and closes `<closed>` <!-- publicationDid -->

##### Examples:

  | change     | edit                        | written        | created | closed  |
  | ---------- | --------------------------- | -------------- | ------- | ------- |
  | add-orders | nothing changed             | nothing        | nothing | nothing |
  | add-orders | a decision was added        | the plan issue | nothing | nothing |
  | add-orders | a task of phase 2 is ticked | phase 2        | nothing | nothing |
  | add-orders | a third phase was added     | the plan issue | phase 3 | nothing |
  | add-orders | the second phase was removed | the plan issue | nothing | phase 2 |

### Requirement: An edit made in GitHub is never overwritten

`@by:agent`

When an issue of the change was edited in GitHub after the last publication or fetch of this checkout, publishing SHALL write nothing and SHALL say to fetch the change. Once the person or the agent merged both versions, publishing with that said SHALL write the merged one.

#### Scenario Outline: an issue edited in GitHub `<edited>` and published `<how>` is `<outcome>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** its plan issue was edited in GitHub since: `<edited>` <!-- planIssueEdited -->
- **AND** a decision was added to the local plan <!-- localDecisionAdded -->
- **WHEN** the change `<change>` is published `<how>` <!-- publishChangeHow -->
- **THEN** the publication is `<outcome>` <!-- publicationIs -->

##### Examples:

  | change     | edited | how       | outcome |
  | ---------- | ------ | --------- | ------- |
  | add-orders | no     | plainly   | written |
  | add-orders | yes    | plainly   | refused |
  | add-orders | yes    | as merged | written |

### Requirement: Publishing mentions nobody and links nothing by accident

`@by:agent`

A tag or a number in the text of an artifact SHALL read in GitHub as it is written, and SHALL NOT mention an account or link another issue.

#### Scenario Outline: `<text>` reads as `<text>` and mentions `<mentioned>`

- **GIVEN** the change `<change>` whose plan says `<text>` <!-- planSays -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its issue reads `<text>` and mentions `<mentioned>` <!-- issueReadsAndMentions -->

##### Examples:

  | change     | text         | mentioned |
  | ---------- | ------------ | --------- |
  | add-orders | `@by:person` | nobody    |
  | add-orders | pull request #12 | nobody |

### Requirement: The plan's issue says whether it is approved

`@by:agent`

The issue of a plan SHALL be marked as a plan, and as approved exactly while the plan records the person's approval.

#### Scenario Outline: a plan whose approval is `<approval>` is marked `<marks>`

- **GIVEN** the change `<change>` whose plan's approval is `<approval>` <!-- planApproval -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its issue is marked `<marks>` <!-- issueMarked -->

##### Examples:

  | change     | approval | marks          |
  | ---------- | -------- | -------------- |
  | add-orders | missing  | plan           |
  | add-orders | recorded | plan, approved |
