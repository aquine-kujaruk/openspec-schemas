# factory/floor/merge-stage Specification

## Purpose
Taking the work of one phase from its checkout into the change through one command that reads its ticks and its closing commit, so that a phase reaches the change only when it is closed and proved, and no agent's word is needed for it.

## Requirements

### Requirement: A closed and certified phase is merged and its checkout removed

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

`factory stage merge <change> <phase> [--json]` SHALL merge a phase that has no pending task, that its closing commit closed and that is certified in its checkout, and whose checkout holds nothing uncommitted. It SHALL write no commit of the phase and SHALL run no check: it SHALL merge the branch of the phase into the branch of the change with a merge commit, leaving every commit of that branch as it was, never squashed or rebased, and SHALL remove the checkout, its branch and the factory state kept for it. For phase 0, which no gate closes, it SHALL first ask the closing command for its closing commit, with no task and no zone asked. A phase whose builder raised feedback in its checkout SHALL be refused, saying what it raised, whatever else it lacks, so that no second builder settles what the first one asked.

#### Scenario Outline: merging phase `<phase>` of `add-orders`, which is `<state>`, answers `<answer>` and leaves its checkout `<checkout>`

- **GIVEN** a change `add-orders` of five phases with a checkout open for phase `<phase>` <!-- checkoutOpenForPhase -->
- **AND** that phase is `<state>` <!-- phaseIs -->
- **WHEN** phase `<phase>` is merged <!-- phaseMerged -->
- **THEN** it answers `<answer>` <!-- mergingAnswers -->
- **AND** its checkout is `<checkout>` <!-- checkoutLeft -->

##### Examples:

  | phase | state                                         | answer        | checkout   |
  | ----- | --------------------------------------------- | ------------- | ---------- |
  | 1     | closed and certified                          | merged        | removed    |
  | 0     | the seams, written                            | merged        | removed    |
  | 1     | left with one task unticked                   | not closed    | as it was  |
  | 1     | fully ticked, with no closing commit          | not closed    | as it was  |
  | 1     | closed, with a zone that went stale since     | not certified | as it was  |
  | 1     | closed, by a commit that was amended since    | not certified | as it was  |
  | 1     | closed and certified, with a file uncommitted | refused       | as it was  |
  | 1     | left unticked, with a question of its builder | refused       | as it was  |

#### Scenario Outline: after phase `<phase>` is merged, the branch of the change holds `<held>`: `<holds>`

- **GIVEN** a change `add-orders` of five phases with a checkout open for phase `<phase>` <!-- checkoutOpenForPhase -->
- **AND** that phase is `<state>` <!-- phaseIs -->
- **WHEN** phase `<phase>` is merged <!-- phaseMerged -->
- **THEN** the branch of the change holds `<held>`: `<holds>` <!-- changeBranchHolds -->

##### Examples:

  | phase | state                | held                                                        | holds |
  | ----- | -------------------- | ----------------------------------------------------------- | ----- |
  | 1     | closed and certified | the closing commit of phase 1, as its checkout wrote it     | yes   |
  | 1     | closed and certified | a merge commit whose second parent is that closing commit   | yes   |
  | 1     | closed and certified | a commit of the merge that names a trailer of the factory   | no    |
  | 1     | closed and certified | phase 1 certified, with nothing run again                   | yes   |
  | 0     | the seams, written   | a closing commit of phase 0 that attests no zone            | yes   |

### Requirement: A merge that cannot be finished is undone

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

When the branch of the change and the branch of the phase changed the same file, the merge SHALL be undone, SHALL leave the branch of the change and the branch of the phase as they were, and SHALL answer `conflict` naming each file. A phase with no checkout SHALL be refused. Two merges of one repository SHALL never run at once: the second SHALL wait for the first.

#### Scenario Outline: merging phase 2 when `<situation>` answers `<answer>` and leaves the change `<change>`

- **GIVEN** a change `add-orders` of five phases with a checkout open for phase 2, closed and certified <!-- phaseTwoClosedAndCertified -->
- **AND** `<situation>` <!-- mergeSituation -->
- **WHEN** phase 2 is merged <!-- phaseTwoMerged -->
- **THEN** it answers `<answer>` <!-- mergingAnswers -->
- **AND** the branch of the change is `<change>` <!-- changeBranchIs -->

##### Examples:

  | situation                                                 | answer   | change               |
  | --------------------------------------------------------- | -------- | -------------------- |
  | no other phase was merged since it was opened             | merged   | ahead by its commits |
  | phase 1 was merged since, in other files                  | merged   | ahead by its commits |
  | phase 1 was merged since and changed a file it changed    | conflict | as it was            |
  | the merge of phase 1 is still running                     | merged   | ahead by both        |

### Requirement: A merge brings the text of its phase where git does not carry the plan

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

In a project whose changes live in GitHub, a merge SHALL replace, in the copy of the change the checkout of the change holds, the text of the merged phase by the text its own checkout holds, with its ticks, and SHALL change no other phase.

#### Scenario Outline: after phase 2 is merged in a project whose changes live in `<place>`, the plan of the change shows phase 2 `<shown>` and phase 1 `<other>`

- **GIVEN** a project whose changes live in `<place>` <!-- changesLiveIn -->
- **AND** a change of five phases with a checkout open for phase 2, closed and certified, while phase 1 is being built in another <!-- phaseTwoClosedBesideOne -->
- **WHEN** phase 2 is merged <!-- phaseTwoMerged -->
- **THEN** the plan of the change shows phase 2 `<shown>` <!-- planShowsPhaseTwo -->
- **AND** it shows phase 1 `<other>` <!-- planShowsPhaseOne -->

##### Examples:

  | place      | shown          | other     |
  | ---------- | -------------- | --------- |
  | GitHub     | with its ticks | as it was |
  | the folder | with its ticks | as it was |
