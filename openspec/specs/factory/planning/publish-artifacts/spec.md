# factory/planning/publish-artifacts Specification

## Purpose
Writing an open change to the place its project configures, so the person and whoever builds it read the same plan from anywhere while it is being decided.

## Requirements

### Requirement: Publishing again writes only what changed

`@by:agent` [`@origin:2026-12-25-specs-are-their-own-issues`](https://github.com/aquine-kujaruk/openspec-schemas/issues/391)

Publishing a change already in GitHub SHALL write only the issues whose text differs, SHALL create the sub-issue of a new phase or a new delta spec, and SHALL close the sub-issue of a phase or a delta spec the change no longer has. It SHALL never create a second issue for the same plan.

#### Scenario Outline: after `<edit>`, publishing writes `<written>`, creates `<created>` and closes `<closed>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** since then `<edit>` <!-- editSincePublished -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** it writes `<written>`, creates `<created>` and closes `<closed>` <!-- publicationDid -->

##### Examples:

  | change     | edit                         | written                     | created                 | closed                  |
  | ---------- | ---------------------------- | --------------------------- | ----------------------- | ----------------------- |
  | add-orders | nothing changed              | nothing                     | nothing                 | nothing                 |
  | add-orders | a decision was added         | the plan issue              | nothing                 | nothing                 |
  | add-orders | a task of phase 2 is ticked  | phase 2                     | nothing                 | nothing                 |
  | add-orders | a third phase was added      | the plan issue              | phase 3                 | nothing                 |
  | add-orders | the second phase was removed | the plan issue              | nothing                 | phase 2                 |
  | add-orders | a delta spec was added       | the plan issue              | spec orders/get-order   | nothing                 |
  | add-orders | a delta spec was edited      | spec orders/list-orders     | nothing                 | nothing                 |
  | add-orders | its delta spec was removed   | the plan issue              | nothing                 | spec orders/list-orders |

### Requirement: An edit made in GitHub is never overwritten

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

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

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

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

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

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

### Requirement: The plan's issue is found by the modules its specs belong to

`@by:person` [`@origin:2026-12-08-archive-lives-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/339)

The issue of a plan SHALL be marked with the module of each delta spec it holds, which is the path of the spec without its use case. It SHALL carry one mark per module, exactly while the change has a delta spec of it. A spec that belongs to no module SHALL add no mark.

#### Scenario Outline: a change with the specs `<specs>` is marked `<marks>`

- **GIVEN** the change `<change>` whose delta specs are `<before>` is published <!-- publishedWithSpecs -->
- **AND** since then its delta specs are `<specs>` <!-- specsSince -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its issue is marked with the modules `<marks>` <!-- issueMarkedWithModules -->

##### Examples:

  | change     | before               | specs                                       | marks                       |
  | ---------- | -------------------- | ------------------------------------------- | --------------------------- |
  | add-orders | api/orders/get-order | api/orders/get-order                        | spec:api/orders             |
  | add-orders | api/orders/get-order | api/orders/get-order, api/orders/list-orders | spec:api/orders            |
  | add-orders | api/orders/get-order | api/orders/get-order, web/orders/read-orders | spec:api/orders, spec:web/orders |
  | add-orders | api/orders/get-order | api/refunds/ask-refund                      | spec:api/refunds            |
  | add-orders | api/orders/get-order | glossary                                    | none                        |

### Requirement: A published delta spec links the standing spec it goes to

`@by:person` [`@origin:2026-12-25-specs-are-their-own-issues`](https://github.com/aquine-kujaruk/openspec-schemas/issues/391)

The sub-issue of each delta spec SHALL be titled with its path, which names its product, its module and its use case, and SHALL link the standing spec of that path.

#### Scenario Outline: the delta spec `<spec>` links `<standing>`

- **GIVEN** the change `<change>` has `<phases>` phase(s) and its only delta spec is `<spec>` <!-- changeWithPhases -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** the delta spec `<spec>` is titled with its path and links `<standing>` <!-- specLinksStanding -->

##### Examples:

  | change     | phases | spec                   | standing                                      |
  | ---------- | ------ | ---------------------- | --------------------------------------------- |
  | add-orders | 2      | api/orders/list-orders | openspec/specs/api/orders/list-orders/spec.md |
  | add-orders | 0      | orders/list-orders     | openspec/specs/orders/list-orders/spec.md     |

### Requirement: A change is published as one issue whose sub-issues are its phases and its specs

`@by:person` [`@origin:2026-12-25-specs-are-their-own-issues`](https://github.com/aquine-kujaruk/openspec-schemas/issues/391)

In a project whose artifacts live in GitHub, publishing a change SHALL write its plan as one issue, each phase as a sub-issue of it, in order, and each delta spec as a sub-issue of it too, after the phases. A phase SHALL hold no delta spec, whether or not its text names one. In a project whose artifacts live in the local folder, publishing SHALL write nothing and say so.

#### Scenario Outline: a change with `<phases>` phase(s) and `<specs>` whose artifacts live in `<place>` leaves `<plans>` plan issue(s), `<phaseIssues>` phase(s) and `<specIssues>` spec(s)

- **GIVEN** a project whose artifacts live in `<place>` <!-- artifactsLiveIn -->
- **AND** the change `<change>` has `<phases>` phase(s) and the delta specs `<specs>` <!-- changeWithPhasesAndSpecs -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** there are `<plans>` plan issue(s) with `<phaseIssues>` phase sub-issue(s) and `<specIssues>` spec sub-issue(s) <!-- issuesWritten -->
- **AND** each of the delta specs `<specs>` is alone in its own sub-issue <!-- specsStandAlone -->

##### Examples:

  | place            | change     | phases | specs                                | plans | phaseIssues | specIssues |
  | ---------------- | ---------- | ------ | ------------------------------------ | ----- | ----------- | ---------- |
  | GitHub           | add-orders | 2      | orders/list-orders                   | 1     | 2           | 1          |
  | GitHub           | add-orders | 1      | orders/list-orders, orders/get-order | 1     | 1           | 2          |
  | GitHub           | add-orders | 0      | orders/list-orders                   | 1     | 0           | 1          |
  | the local folder | add-orders | 2      | orders/list-orders                   | 0     | 0           | 0          |

### Requirement: The plan's issue links its phases and its specs

`@by:person` [`@origin:2026-12-25-specs-are-their-own-issues`](https://github.com/aquine-kujaruk/openspec-schemas/issues/391)

The issue of a plan SHALL list its phases, in order, and its delta specs, each with a link to the sub-issue that holds it, so that whoever reads the plan reaches every part from it. The list SHALL NOT be part of any file of the change.

#### Scenario Outline: the plan of a change with `<phases>` phase(s) and `<specs>` links `<links>`

- **GIVEN** the change `<change>` has `<phases>` phase(s) and the delta specs `<specs>` <!-- changeWithPhasesAndSpecs -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its plan issue links the sub-issues `<links>` <!-- planLinks -->

##### Examples:

  | change     | phases | specs              | links                                                         |
  | ---------- | ------ | ------------------ | ------------------------------------------------------------- |
  | add-orders | 2      | orders/list-orders | Phase 1: Step 1, Phase 2: Step 2, Spec: orders/list-orders     |
  | add-orders | 0      | orders/list-orders | Spec: orders/list-orders                                      |
