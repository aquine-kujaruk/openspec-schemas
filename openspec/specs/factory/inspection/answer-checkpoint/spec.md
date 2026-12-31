# factory/inspection/answer-checkpoint Specification

## Purpose
Taking in what the inspectors of a checkpoint hand in: the answer of each cell, each finding and the verdict of whoever tried to refute it, refusing what is incomplete or points at nothing, so that the record of an inspection is checked by the command.

## Requirements

### Requirement: An answer is taken only for an open cell and with what it saw

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:agent -->

`factory checkpoint answer <change> <checkpoint> --from <file>` SHALL take the answers an inspector hands in and write them into the record the checkout keeps of the checkpoint. It SHALL read them as JSON or as plain lines of a field and its value, because the permission check of Claude Code refuses a command that holds quoted braces. It SHALL refuse, naming each, an answer for a cell the brief does not hold as open, an answer `clear` that names no line of a file the checkpoint reads, an answer `not applicable` with no reason, and a finding that lacks the file, the line, what was expected with the place that says it, or what was seen. It SHALL refuse whatever is handed in for a checkpoint that waits for another, since its brief is refused too. It SHALL print how many cells are still open.

#### Scenario Outline: handing in `<handed>` is `<taken>`, and `<open>` of 3 cells stay open

- **GIVEN** a checkpoint in its first round with 3 open cells over the file pay-invoice.use-case.ts <!-- checkpointWithThreeCells -->
- **WHEN** an inspector hands in `<handed>` <!-- inspectorHandsIn -->
- **THEN** it is `<taken>` <!-- handingIs -->
- **AND** `<open>` cell(s) stay open <!-- cellsStayOpen -->

##### Examples:

  | handed                                                             | taken                                | open |
  | ------------------------------------------------------------------ | ------------------------------------ | ---- |
  | three answers clear, each naming a line of that file               | taken                                | 0    |
  | one answer clear naming a line of that file                        | taken                                | 2    |
  | one answer clear that names no line                                | refused: it says nothing it saw      | 3    |
  | one answer clear naming line 900 of a file of 40 lines             | refused: the line does not exist     | 3    |
  | one answer not applicable with no reason                           | refused: it gives no reason          | 3    |
  | one finding with its file, line, what was expected and what was seen | taken                              | 2    |
  | one finding that quotes no place of the plan or of a spec          | refused: it says not what was expected | 3  |
  | an answer for a cell of another family                             | refused: the cell is not open        | 3    |

#### Scenario Outline: handing in `<handed>` while the checkpoint waits for another is `<taken>`, and `<open>` cells stay open

- **GIVEN** a checkpoint with 3 open cells that waits for one that does not hold <!-- checkpointThatWaits -->
- **WHEN** an inspector hands in `<handed>` <!-- inspectorHandsIn -->
- **THEN** it is `<taken>` <!-- handingIs -->
- **AND** `<open>` cell(s) stay open <!-- cellsStayOpen -->

##### Examples:

  | handed                                               | taken                              | open |
  | ---------------------------------------------------- | ---------------------------------- | ---- |
  | three answers clear, each naming a line of that file | refused: it waits for certificates | 3    |
  | nothing                                              | refused: it waits for certificates | 3    |

### Requirement: A finding stands unless it is refuted for a reason the command admits

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

Every finding SHALL be judged by an inspector other than the one that raised it, who tries to refute it. The command SHALL take the verdict `stands` only with how the fault is reproduced, and the verdict `refuted` only for one of three reasons: it was not reproduced, the plan or a spec says otherwise in a place it quotes, or it repeats another finding it names. A finding SHALL NOT be refuted because it serves no approved scenario. A finding with no verdict SHALL count as not judged, and the checkpoint SHALL NOT close while one is left.

#### Scenario Outline: a finding judged `<verdict>` with `<given>` is `<taken>` and counts as `<counts>`

- **GIVEN** a checkpoint whose cells are all answered and that holds one finding not judged <!-- checkpointWithOneFinding -->
- **WHEN** an inspector hands in the verdict `<verdict>` with `<given>` <!-- inspectorHandsInVerdict -->
- **THEN** it is `<taken>` <!-- handingIs -->
- **AND** the finding counts as `<counts>` <!-- findingCountsAs -->

##### Examples:

  | verdict | given                                              | taken                              | counts     |
  | ------- | -------------------------------------------------- | ---------------------------------- | ---------- |
  | stands  | the steps that reproduce it                        | taken                              | standing   |
  | stands  | nothing                                            | refused: it says not how it is seen | not judged |
  | refuted | not reproduced, with what was tried                | taken                              | refuted    |
  | refuted | the plan says otherwise, quoting the phase         | taken                              | refuted    |
  | refuted | it repeats another finding, which it names         | taken                              | refuted    |
  | refuted | it serves no approved scenario                     | refused: that is no reason to refute | not judged |
  | refuted | no reason                                          | refused: that is no reason to refute | not judged |

### Requirement: A family is asked again until a pass finds nothing new

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

A family whose pass raised a finding SHALL be asked again over the same cells, with what was found, and SHALL be done only when a pass raises nothing new. A family whose first pass raised nothing SHALL be done after it. The checkpoint SHALL NOT close while a family is not done, and after four passes that each raised something it SHALL close as failed and say that the family never ran dry.

#### Scenario Outline: a family whose passes raised `<raised>` new finding(s) is `<done>` and the checkpoint `<state>`

- **GIVEN** a checkpoint of one family whose cells are all answered and whose findings are all refuted <!-- checkpointAllRefuted -->
- **AND** its passes raised `<raised>` new finding(s), in order <!-- passesRaised -->
- **WHEN** the change is verified <!-- verifyChange -->
- **THEN** the family is `<done>` <!-- familyIs -->
- **AND** that checkpoint is reported `<state>` <!-- checkpointReportedAs -->

##### Examples:

  | raised     | done                | state    |
  | ---------- | ------------------- | -------- |
  | 0          | done                | passed   |
  | 2          | to be asked again   | inspecting |
  | 2, 1       | to be asked again   | inspecting |
  | 2, 1, 0    | done                | passed   |
  | 2, 1, 1, 1 | never dry           | failed   |
