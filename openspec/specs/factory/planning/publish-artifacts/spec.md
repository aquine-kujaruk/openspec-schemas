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

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @by:agent -->

Publishing SHALL compare each issue of the change with what this checkout last published or fetched. It SHALL write an issue only this checkout changed, and SHALL leave an issue only GitHub changed as GitHub holds it, saying that a fetch brings it. When an issue changed both in GitHub and here, publishing SHALL write nothing and SHALL say to fetch the change. Once the person or the agent merged both versions, publishing with that said SHALL write the merged one.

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

#### Scenario Outline: with phase 1 changed `<first>` and phase 2 changed `<second>`, publishing writes `<written>` and leaves phase 1 `<left>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** since then a task of phase 1 was ticked `<first>` <!-- phaseOneTickedIn -->
- **AND** since then a task of phase 2 was ticked `<second>` <!-- phaseTwoTickedIn -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** it writes `<written>` <!-- publicationWrote -->
- **AND** phase 1 is left `<left>` in GitHub <!-- phaseOneLeft -->

##### Examples:

  | change     | first              | second | written          | left                    |
  | ---------- | ------------------ | ------ | ---------------- | ----------------------- |
  | add-orders | in GitHub          | here   | phase 2          | as GitHub holds it      |
  | add-orders | here               | here   | phase 1, phase 2 | as it is written here   |
  | add-orders | nowhere            | here   | phase 2          | as GitHub holds it      |
  | add-orders | in GitHub and here | here   | nothing          | as GitHub holds it      |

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

`@by:person` [`@origin:2026-12-26-phases-hold-what-they-use`](https://github.com/aquine-kujaruk/openspec-schemas/issues/471)

The issue of a plan SHALL list its phases, in order, and its delta specs, each with a link to the sub-issue that holds it, so that whoever reads the plan reaches every part from it. The list SHALL stand right after the opening of the plan, before its first section. The list SHALL NOT be part of any file of the change.

#### Scenario Outline: the plan of a change with `<phases>` phase(s) and `<specs>` links `<links>`

- **GIVEN** the change `<change>` has `<phases>` phase(s) and the delta specs `<specs>` <!-- changeWithPhasesAndSpecs -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its plan issue links the sub-issues `<links>` <!-- planLinks -->
- **AND** the list stands before the section `<section>` <!-- listStandsBefore -->

##### Examples:

  | change     | phases | specs              | links                                                      | section   |
  | ---------- | ------ | ------------------ | ---------------------------------------------------------- | --------- |
  | add-orders | 2      | orders/list-orders | Phase 1: Step 1, Phase 2: Step 2, Spec: orders/list-orders | Decisions |
  | add-orders | 0      | orders/list-orders | Spec: orders/list-orders                                   | Decisions |

### Requirement: A link of a published change leads to what it names

`@by:person` [`@origin:2026-12-26-phases-hold-what-they-use`](https://github.com/aquine-kujaruk/openspec-schemas/issues/471)

In the issues of a change, a link written for its files SHALL lead to the issue that holds what it names: a delta spec, the plan, a heading of a phase, or the plan of another change that is published. A link to a file of the repository SHALL lead to that file on the default branch. A link whose target cannot be found SHALL stay as it was written. Fetching the change SHALL give back every link as it was written.

#### Scenario Outline: the link `<link>` in `<place>` leads to `<target>`

- **GIVEN** the change `<change>`, with two phases and a delta spec, links `<link>` in `<place>` <!-- changeLinking -->
- **AND** another change `<published>` is published and `<unpublished>` is not <!-- otherChanges -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** in GitHub that link leads to `<target>` <!-- linkLeadsTo -->
- **AND** its issues give the link `<link>` back as it was written <!-- linkGivenBack -->

##### Examples:

  | change     | link                             | place    | published  | unpublished | target                           |
  | ---------- | -------------------------------- | -------- | ---------- | ----------- | -------------------------------- |
  | add-orders | specs/orders/list-orders/spec.md | the plan | pay-orders | ship-orders | the issue of the delta spec      |
  | add-orders | #phase-2-step-2                  | the plan | pay-orders | ship-orders | the issue of phase 2             |
  | add-orders | #phase-1-step-1                  | phase 2  | pay-orders | ship-orders | the issue of phase 1             |
  | add-orders | plan.md                          | phase 2  | pay-orders | ship-orders | the issue of the plan            |
  | add-orders | ../pay-orders/plan.md            | the plan | pay-orders | ship-orders | the issue of the plan pay-orders |
  | add-orders | ../ship-orders/plan.md           | the plan | pay-orders | ship-orders | nowhere new                      |
  | add-orders | ../../../docs/orders.md          | the plan | pay-orders | ship-orders | docs/orders.md on main           |
  | add-orders | https://example.com/orders       | the plan | pay-orders | ship-orders | nowhere new                      |
  | add-orders | #nowhere                         | the plan | pay-orders | ship-orders | nowhere new                      |

### Requirement: A file that is not in GitHub is named and not linked

`@by:person` [`@origin:2026-12-26-phases-hold-what-they-use`](https://github.com/aquine-kujaruk/openspec-schemas/issues/471)

The issue of an open plan SHALL link each file it cannot hold, such as a spike, only when GitHub holds it, and SHALL show a picture the text embeds. A file that is not in GitHub yet SHALL be named without a link, and publishing SHALL name it, so that it is pushed before anybody has to open it.

#### Scenario Outline: the picture `<file>`, which is `<state>`, is shown as `<shown>`

- **GIVEN** the plan of the change `<change>` embeds the picture `<file>`, which is `<state>` <!-- changeEmbedding -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** its plan issue shows the picture as `<shown>` <!-- pictureShown -->
- **AND** publishing names `<missing>` as missing from GitHub <!-- missingFromGithub -->

##### Examples:

  | change     | file              | state     | shown    | missing           |
  | ---------- | ----------------- | --------- | -------- | ----------------- |
  | add-orders | spikes/orders.png | pushed    | an image | nothing           |
  | add-orders | spikes/orders.png | only here | its name | spikes/orders.png |

### Requirement: A published delta spec names the standing spec it goes to

`@by:person` [`@origin:2026-12-27-links-open-before-archive`](https://github.com/aquine-kujaruk/openspec-schemas/issues/489)

The sub-issue of each delta spec SHALL be titled with its path, which names its product, its module and its use case, and SHALL name the standing spec of that path. That name SHALL be a link when the default branch in GitHub has the standing spec, and when the change is published as it is archived, because its merge takes the spec there. Otherwise it SHALL be no link and SHALL say that the standing spec is not in GitHub yet.

#### Scenario Outline: the delta spec `<spec>`, published `<moment>` with `<held>` on the default branch, says `<said>`

- **GIVEN** the change `<change>` has `<phases>` phase(s) and its only delta spec is `<spec>` <!-- changeWithPhases -->
- **AND** the default branch in GitHub has the standing spec `<held>` <!-- standingHeld -->
- **WHEN** the change `<change>` is published `<moment>` <!-- publishChangeAt -->
- **THEN** the delta spec `<spec>` is titled with its path and names `<standing>` <!-- specNamesStanding -->
- **AND** that name is `<said>` <!-- standingSaid -->

##### Examples:

  | change     | phases | spec                   | held                   | moment           | standing                                      | said                    |
  | ---------- | ------ | ---------------------- | ---------------------- | ---------------- | --------------------------------------------- | ----------------------- |
  | add-orders | 2      | api/orders/list-orders | api/orders/list-orders | while open       | openspec/specs/api/orders/list-orders/spec.md | a link                  |
  | add-orders | 0      | orders/list-orders     | orders/list-orders     | while open       | openspec/specs/orders/list-orders/spec.md     | a link                  |
  | add-orders | 2      | api/orders/list-orders | none                   | while open       | openspec/specs/api/orders/list-orders/spec.md | text, not in GitHub yet |
  | add-orders | 2      | api/orders/list-orders | web/orders/list-orders | while open       | openspec/specs/api/orders/list-orders/spec.md | text, not in GitHub yet |
  | add-orders | 2      | api/orders/list-orders | none                   | as it is archived | openspec/specs/api/orders/list-orders/spec.md | a link                  |

### Requirement: The issue of a phase says when the phase is closed

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @by:person -->

When publishing writes the issue of a phase, it SHALL take the label `closed` off an issue whose tasks it writes with one pending, and SHALL leave every other label of the issue as it holds it. It SHALL never put `closed`: the closing commit of the phase marks it.

#### Scenario Outline: publishing phase 1 with its tasks `<tasks>` on an issue marked `<before>` leaves it marked `<after>`

- **GIVEN** a published change `<change>` with two phases <!-- publishedChange -->
- **AND** the issue of phase 1 is marked `<before>` <!-- phaseOneIssueMarked -->
- **AND** since then the tasks of phase 1 were left `<tasks>` here <!-- phaseOneTasksLeft -->
- **WHEN** the change `<change>` is published <!-- publishChange -->
- **THEN** the issue of phase 1 is left marked `<after>` <!-- phaseOneIssueLeft -->

##### Examples:

  | change     | before   | tasks       | after    |
  | ---------- | -------- | ----------- | -------- |
  | add-orders | building | all ticked  | building |
  | add-orders | building | one pending | building |
  | add-orders | closed   | one pending | nothing  |
  | add-orders | closed   | all ticked  | closed   |
  | add-orders | nothing  | all ticked  | nothing  |
