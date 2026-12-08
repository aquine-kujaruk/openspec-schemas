## ADDED Requirements

### Requirement: An intention with several parts is decided in one session before any change opens

`@by:person`

When an intention has several parts to resolve, so that it would open more than one change, the plan phase SHALL take every decision of every part with the person in one `hash-it-out` session before it opens any change. It SHALL NOT plan one part and leave the others for another session. It SHALL save one synthesis that covers every part, and SHALL then open the changes from it, each linking the synthesis and the other changes, to be built in the background as `work-order dispatch` says. An intention with one part SHALL keep the flow it has, and this rule SHALL NOT turn on any runner.

#### Scenario Outline: an intention with the parts `<parts>` is decided in `<sessions>` session(s) and opens `<opened>` change(s) linked to `<linkedTo>`

- **GIVEN** an intention with the parts `<parts>` <!-- intentionWithParts -->
- **WHEN** the plan phase takes it to the person <!-- planPhaseTakesIntention -->
- **THEN** the person decides it in `<sessions>` session(s) <!-- decidedInSessions -->
- **AND** `<openBefore>` change(s) are open before the session ends <!-- changesOpenBeforeSessionEnds -->
- **AND** `<opened>` change(s) are opened, each linked to `<linkedTo>` <!-- changesOpenedLinkedTo -->

##### Examples:

  | parts                                  | sessions | openBefore | opened | linkedTo           |
  | -------------------------------------- | -------- | ---------- | ------ | ------------------ |
  | a bug, a redesign, tests and telemetry | 1        | 0          | 4      | the same synthesis |
  | a new behaviour                        | 1        | 1          | 1      | no synthesis       |

## MODIFIED Requirements

### Requirement: Each answer updates the artifacts at once

`@by:person`

When the person answers open questions, or takes a decision without being asked, the plan phase SHALL record each decision in the artifacts in that same update, tagged as taken by the person, and SHALL remove its question from the plan. It SHALL do so before it asks or shows anything else, whether the answer came in the conversation or on a design session's page. It SHALL NOT wait for a synthesis, for the rest of the answers or for the approval. For an intention with several parts, decided before any change opens, the artifact that receives each decision SHALL be the session's synthesis. In a project whose artifacts live in GitHub, the update SHALL be published in that same step.

#### Scenario Outline: answering `<answered>` of `<openBefore>` leaves `<open>` open

- **GIVEN** a change whose plan lists `<openBefore>` open question(s) <!-- planWithOpenQuestions -->
- **WHEN** the person answers `<answered>` of them <!-- answerQuestions -->
- **THEN** the plan lists `<open>` open question(s) <!-- planListsOpenQuestions -->
- **AND** `<recorded>` answered decision(s) are recorded in the artifacts <!-- answeredDecisionsRecorded -->
- **AND** `<recorded>` recorded decision(s) are tagged as taken by the person <!-- recordedDecisionsByPerson -->

##### Examples:

  | openBefore | answered | open | recorded |
  | ---------- | -------- | ---- | -------- |
  | 2          | 1        | 1    | 1        |
  | 2          | 2        | 0    | 2        |

#### Scenario Outline: a decision taken in `<channel>` with artifacts in `<place>` is in `<readable>` before the next question

- **GIVEN** a change being planned whose artifacts live in `<place>` <!-- changePlannedIn -->
- **WHEN** the person takes a decision in `<channel>` with other questions still open <!-- personDecidesIn -->
- **THEN** the decision is in `<readable>` before the next question is asked <!-- decisionReadableIn -->

##### Examples:

  | place            | channel                    | readable                       |
  | ---------------- | -------------------------- | ------------------------------ |
  | the local folder | the conversation           | the plan's file                |
  | the local folder | a design session's page    | the plan's file                |
  | GitHub           | the conversation           | the plan's file and its issue  |
  | GitHub           | a design session's page    | the plan's file and its issue  |
