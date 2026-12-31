# factory/inspection/brief-checkpoint Specification

## Purpose
Briefing an inspector of verification: for one checkpoint and one family of fault, the cells it has to answer, what it reads, what changed since the last round and what was already found, and nothing else.

## Requirements

### Requirement: An inspection is a table of cells the command works out

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

For a checkpoint that inspectors run, the command SHALL work out its cells from the change, never from what an inspector chose to look at: one cell for each unit a family of fault reads over and each question that family asks. The units SHALL be the requirements and scenarios of the delta specs, the files the branch changed in the layers the family names, the entries the change adds or changes, and the screens and the steps of the procedures of its plan.

#### Scenario Outline: the family `<family>` over a change with `<units>` has `<cells>` cell(s)

- **GIVEN** a built change whose delta specs hold 3 requirements and 5 scenarios, whose branch changed 4 use case files and 2 route files, and whose plan carries a walk of 6 steps <!-- builtChangeWithUnits -->
- **AND** the family `<family>` asks `<questions>` question(s) over `<units>` <!-- familyAsksOver -->
- **WHEN** the checkpoint of that family is briefed <!-- briefCheckpoint -->
- **THEN** the brief holds `<cells>` cell(s) <!-- briefHoldsCells -->

##### Examples:

  | family         | questions | units                        | cells |
  | -------------- | --------- | ---------------------------- | ----- |
  | spec-gap       | 1         | the requirements             | 3     |
  | hollow-test    | 3         | the scenarios                | 15    |
  | interleaving   | 4         | the changed use case files   | 16    |
  | input-boundary | 3         | the changed route files      | 6     |
  | walk-step      | 1         | the steps of the walk        | 6     |

### Requirement: A brief holds what one inspector reads and nothing else

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

`factory checkpoint brief <change> <checkpoint> [--family <family>] [--part <number>] [--json]` SHALL print, for one family of a checkpoint, the text of that family, its open cells, the paths it reads, the round and the pass, and the command that takes its answers. It SHALL NOT hold the cells of another family, the instructions of the project, the open questions of the plan or the text of a phase no open cell reads. It SHALL be refused, with status 2, for a checkpoint that a command runs, for one that waits for a checkpoint that does not hold, and for a family the checkpoint lacks.

#### Scenario Outline: the brief of `<asked>` is `<answer>`

- **GIVEN** a built change whose checkpoints certificates, tasks and scenarios hold <!-- firstCheckpointsHold -->
- **WHEN** the brief of `<asked>` is asked for <!-- askBriefOf -->
- **THEN** the answer is `<answer>` <!-- briefAnswerIs -->

##### Examples:

  | asked                                         | answer                                          |
  | --------------------------------------------- | ----------------------------------------------- |
  | code-follows-plan, family spec-gap            | the cells of spec-gap alone, with its text      |
  | code-follows-plan, with no family             | the families of that checkpoint and their counts |
  | scenarios                                     | refused: a command runs it                      |
  | code-follows-plan, family hollow-test         | refused: the checkpoint has no such family      |
  | a checkpoint nobody declares                  | refused: there is no such checkpoint            |

#### Scenario Outline: with certificates `<state>`, the brief of code-follows-plan is `<answer>`

- **GIVEN** a built change whose checkpoint certificates is `<state>` <!-- certificatesCheckpointIs -->
- **WHEN** the brief of `code-follows-plan, family spec-gap` is asked for <!-- askBriefOfSpecGap -->
- **THEN** the answer is `<answer>` <!-- briefAnswerIs -->

##### Examples:

  | state   | answer                                     |
  | ------- | ------------------------------------------ |
  | passed  | the cells of spec-gap alone, with its text |
  | failed  | refused: it waits for certificates         |
  | pending | refused: it waits for certificates         |

### Requirement: A family with many open cells is briefed in parts

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:agent -->

A brief SHALL hold at most 60 open cells. A family with more SHALL be briefed in parts, each with the cells of whole units, and the brief asked with no part SHALL say how many parts there are, so that each part is read by one inspector. A part SHALL hold the same units while its pass is answered, so that an inspector who asks for it late is handed what nobody else was.

#### Scenario Outline: a family with `<cells>` open cell(s), 3 per unit, is briefed in `<parts>` part(s)

- **GIVEN** a built change whose checkpoint tests-prove-plan has a family with `<cells>` open cell(s), 3 per scenario <!-- familyWithOpenCells -->
- **WHEN** the brief of that family is asked for with no part <!-- askBriefWithNoPart -->
- **THEN** it says the family has `<parts>` part(s) <!-- briefSaysParts -->

##### Examples:

  | cells | parts |
  | ----- | ----- |
  | 15    | 1     |
  | 60    | 1     |
  | 63    | 2     |
  | 180   | 3     |

### Requirement: Whoever judges a finding reads it in a brief

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:agent -->

`factory checkpoint brief <change> <checkpoint> --finding <finding>`, with one `--finding` for each, SHALL print the named findings of the last round whole, the other findings of the same files and the command that takes the verdicts, for each checkpoint whose findings agents judge: the ones inspectors answer and `audit`. It SHALL be refused, with status 2, for a finding the round lacks. The verdict that `work-order inspect --json` prints SHALL give each finding by its name alone, under its verdict and with consecutive ones as one range, so that it stays short enough for the agent that reads it.

#### Scenario Outline: the brief of the finding `<finding>` of `<checkpoint>` is `<answer>`

- **GIVEN** a built change where code-follows-plan has two findings in one file and one in another, and audit has one warning <!-- findingsNotJudged -->
- **WHEN** the brief of the finding `<finding>` of `<checkpoint>` is asked for <!-- askBriefOfFinding -->
- **THEN** the answer is `<answer>` <!-- briefAnswerIs -->

##### Examples:

  | checkpoint        | finding        | answer                                            |
  | ----------------- | -------------- | ------------------------------------------------- |
  | code-follows-plan | interleaving-1 | that finding whole, with the other of its file    |
  | audit             | audit-1        | that finding whole, with no other                 |
  | code-follows-plan | interleaving-9 | refused: this round has no finding interleaving-9 |
  | certificates      | certificates-1 | refused: a command runs it                        |

### Requirement: A later round opens only what changed and what was found

From the plan [2026-12-31-verify-runs-in-stages](https://github.com/aquine-kujaruk/openspec-schemas/issues/599). <!-- @origin:2026-12-31-verify-runs-in-stages @by:person -->

In a round after the first, a brief SHALL hold as open only the cells that read a file whose contents changed since the round was closed, which git answers against the tree of that round, directly or through what that file imports, and the cells that hold a finding that stood. It SHALL list the paths that changed and every finding of the earlier rounds with its verdict, so that an inspector reads the difference and raises nothing twice. A cell that is not open SHALL keep its answer.

#### Scenario Outline: after round 1 closed with `<closed>`, and `<edit>`, round 2 opens `<open>` of 16 cells and lists `<found>` finding(s) as found

- **GIVEN** a built change whose checkpoint code-follows-plan closed round 1 over 16 cells of 4 use case files with `<closed>` <!-- roundOneClosedWith -->
- **AND** `<edit>` since then <!-- editSince -->
- **WHEN** the brief of `code-follows-plan, family interleaving` is asked for <!-- askBriefOfInterleaving -->
- **THEN** it holds `<open>` open cell(s) <!-- briefHoldsOpenCells -->
- **AND** it lists `<found>` finding(s) as already found <!-- briefListsFound -->

##### Examples:

  | closed                                        | edit                                                     | open | found |
  | --------------------------------------------- | -------------------------------------------------------- | ---- | ----- |
  | no finding                                    | nothing changed                                          | 0    | 0     |
  | one finding that stood, in one cell           | nothing changed                                          | 1    | 1     |
  | one finding that stood, in one cell           | the use case file of that cell changed                   | 4    | 1     |
  | one finding that stood and one refuted        | the use case file of the first changed                   | 4    | 2     |
  | no finding                                    | a domain file that two of the use case files import changed | 8 | 0     |
  | no finding                                    | a file of the product that none of the four reaches changed | 0 | 0     |
