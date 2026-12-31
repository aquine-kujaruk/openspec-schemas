# factory/planning/raise-feedback Specification

## Purpose
Taking in feedback: a finding about a change, whoever raises it, goes back into that same change. Its artifacts are updated, only what the finding invalidates is reopened, and the flow goes on from implementation.

## Requirements

### Requirement: Feedback updates the change it is about

`@by:agent`

Feedback SHALL update the affected change regardless of its source. Ordinary findings SHALL stay in that change. For a reproducible defect in the reviewer, a separately tracked repair MAY proceed under a repair plan explicitly approved for that reviewer and rule when a standing spec uniquely determines the outcome and the reviewer is within scope. The repair SHALL prove the failing case and continued rejection of a genuine violation. An ambiguous rule, a change of policy or a repair outside that authorization SHALL go to the person. The original change SHALL resume after the corrected reviewer passes the same cases.

#### Scenario Outline: feedback from `<source>` about `<change>` leaves `<activeAfter>` active change(s)

- **GIVEN** a project with `<activeBefore>` active change(s), `<change>` among them <!-- activeChangesAmong -->
- **AND** the plan of `<change>` holds `<entriesBefore>` feedback entr(ies) <!-- planFeedbackEntriesBefore -->
- **WHEN** feedback from `<source>` about `<change>` is taken in <!-- takeInFeedback -->
- **THEN** the project has `<activeAfter>` active change(s) <!-- activeChangesAfter -->
- **AND** the plan of `<change>` holds `<entriesAfter>` feedback entr(ies) <!-- planFeedbackEntriesAfter -->

##### Examples:

  | activeBefore | change     | entriesBefore | source              | activeAfter | entriesAfter |
  | ------------ | ---------- | ------------- | ------------------- | ----------- | ------------ |
  | 1            | add-orders | 0             | the person          | 1           | 1            |
  | 1            | add-orders | 0             | the completion gate | 1           | 1            |
  | 2            | add-orders | 1             | the verify phase    | 2           | 2            |
  | 1            | add-orders | 0             | the archive         | 1           | 1            |

#### Scenario Outline: a reviewer finding with `<authority>` and `<rule>` leads to `<next>`

- **GIVEN** the approved repair scope grants `<authority>` for reviewer repairs <!-- reviewerRepairAuthority -->
- **AND** the standing rule gives `<rule>` for the reproduced case <!-- standingRuleGives -->
- **WHEN** the reviewer finding is taken in <!-- takeReviewerFinding -->
- **THEN** the next action is `<next>` <!-- reviewerFindingAction -->

##### Examples:

  | authority                | rule                  | next                            |
  | ------------------------ | --------------------- | ------------------------------- |
  | repair in the owned repo | one specified outcome | track and test a separate repair |
  | repair in the owned repo | two plausible outcomes | ask which outcome to require    |
  | no authority             | one specified outcome | ask for the repair decision     |

### Requirement: Feedback the agent cannot settle becomes an open question

`@by:agent`

When feedback needs a decision only the person can take, the feedback phase SHALL list it in the plan as an open question, which leaves the change not ready until the person answers. Feedback the agent can settle SHALL leave no open question.

#### Scenario Outline: feedback needing `<open>` decision(s) from the person leaves the change `<readiness>`

- **GIVEN** a project with `<activeBefore>` active change(s), `<change>` among them <!-- activeChangesAmong -->
- **AND** the feedback needs `<open>` decision(s) only the person can take <!-- feedbackNeedsDecisions -->
- **WHEN** feedback from `<source>` about `<change>` is taken in <!-- takeInFeedback -->
- **THEN** the plan of `<change>` lists `<open>` open question(s) <!-- planListsOpenQuestions -->
- **AND** validation reports the change `<readiness>` <!-- validationReportsChange -->

##### Examples:

  | activeBefore | change     | open | source           | readiness |
  | ------------ | ---------- | ---- | ---------------- | --------- |
  | 1            | add-orders | 1    | the verify phase | not ready |
  | 1            | add-orders | 0    | the verify phase | ready     |

### Requirement: Feedback reopens the phase it names and the phases that wait for it

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

When feedback names a phase of the plan, the feedback phase SHALL reopen that phase and each phase that waits for it in the route of the change, directly or through others, and SHALL leave every other phase as it was. Reopening a phase SHALL uncheck its tasks, unless the feedback carries findings of verification.

#### Scenario Outline: feedback naming phase `<phase>` turns the done phases `<doneBefore>` into `<doneAfter>`

- **GIVEN** a change whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters`, 4 `backend-framework`, which waits for the first three, and 5 `modules`, which waits for the other four <!-- changeOfFivePhases -->
- **AND** the phases of its plan that are done are `<doneBefore>` <!-- phasesDoneBefore -->
- **AND** the feedback names the phase `<phase>` <!-- feedbackNamesPhase -->
- **WHEN** feedback from `<source>` about the change is taken in <!-- takeInFeedbackAbout -->
- **THEN** the phases of its plan that are done are `<doneAfter>` <!-- phasesDoneAfter -->

##### Examples:

  | doneBefore    | phase | source           | doneAfter  |
  | ------------- | ----- | ---------------- | ---------- |
  | 1, 2, 3, 4, 5 | 2     | the verify phase | 1, 3       |
  | 1, 2, 3, 4, 5 | 4     | the verify phase | 1, 2, 3    |
  | 1, 2, 3, 4, 5 | 5     | the verify phase | 1, 2, 3, 4 |
  | 1, 2, 3       | 4     | the person       | 1, 2, 3    |

### Requirement: A finding of verification becomes a task of the phase that owns its file

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

When feedback from the verify phase carries findings, the feedback phase SHALL add one task per finding to the phase it names, before the task that verifies that phase. The task SHALL name the file of the finding and the finding, and SHALL ask for a test that fails without the repair. The tasks that were ticked in that phase SHALL stay ticked, except the one that verifies it; in each phase that waits for it, only the task that verifies it SHALL be unchecked.

#### Scenario Outline: feedback with `<findings>` finding(s) on phase 2 leaves `<added>` new task(s) there and `<unchecked>` task(s) unchecked in phase 4

- **GIVEN** a change whose phases are 1 `app-domain`, 2 `infrastructure`, 3 `adapters`, 4 `backend-framework`, which waits for the first three, and 5 `modules`, which waits for the other four <!-- changeOfFivePhases -->
- **AND** every task of its plan is ticked <!-- everyTaskTicked -->
- **WHEN** feedback from the verify phase with `<findings>` finding(s) on phase 2 is taken in <!-- takeInFindingsOnPhaseTwo -->
- **THEN** phase 2 holds `<added>` new task(s), each naming the file of its finding <!-- phaseTwoHoldsNewTasks -->
- **AND** phase 4 has `<unchecked>` task(s) unchecked <!-- phaseFourUnchecked -->

##### Examples:

  | findings | added | unchecked |
  | -------- | ----- | --------- |
  | 1        | 1     | 1         |
  | 3        | 3     | 1         |
