## MODIFIED Requirements

### Requirement: Each answer updates the artifacts at once

`@by:person`

When the person answers open questions, or takes a decision without being asked, the plan phase SHALL record each decision in the artifacts in that same update, tagged as taken by the person, and SHALL remove its question from the plan. It SHALL do so before it asks or shows anything else, whether the answer came in the conversation or on a design session's page. It SHALL NOT wait for a synthesis, for the rest of the answers or for the approval. In a project whose artifacts live in GitHub, the update SHALL be published in that same step.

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
