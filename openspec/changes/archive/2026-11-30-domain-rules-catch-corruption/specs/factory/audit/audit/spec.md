## ADDED Requirements

### Requirement: review-full-pass · a full review judges every file of the declared modules

`@by:person`

`factory line audit --full` SHALL judge every core file of the modules the product declares, whatever the recorded pass, and SHALL record the pass as any review does.

#### Scenario Outline: with the last pass `<previous>` and `<touched>` touched files, `--full` judges `<judged>` files

- **GIVEN** the last recorded pass is `<previous>` <!-- lastRecordedPass -->
- **AND** `<touched>` core files changed since then <!-- filesTouchedSince -->
- **WHEN** `factory line audit --full` runs <!-- fullReviewRuns -->
- **THEN** `<judged>` files are sent to the model <!-- filesJudged -->

##### Examples:

  | previous | touched | judged |
  | -------- | ------- | ------ |
  | recorded | 0       | all    |
  | recorded | 2       | all    |

### Requirement: review-gives-checklist · a warning says where the corruption hides

`@by:person`

A rubric row MAY carry a checklist: the signs, in code, of the corruption its question asks about. The review SHALL send the checklist to the model with the question, and every warning of that row SHALL print it under the finding, so that the agent fixing it knows where to look.

#### Scenario: a warning of a row with a checklist prints it

- **GIVEN** a rubric row with a checklist that flags a file <!-- rowWithChecklistFlags -->
- **WHEN** `factory line audit` runs <!-- reviewRuns -->
- **THEN** the warning prints the row's checklist under the finding <!-- warningPrintsChecklist -->
