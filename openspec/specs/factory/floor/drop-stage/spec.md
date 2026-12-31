# factory/floor/drop-stage Specification

## Purpose
Putting away the checkouts a build opened without losing what a builder wrote, so that a build that stops leaves nothing on disk and the next one goes on from where it stopped.

## Requirements

### Requirement: A checkout is put away with its work kept on its branch

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:person -->

`factory stage drop <change> [<phase>] [--raise <phase>] [--json]` SHALL, for each open checkout of the change, or for the one of the phase named, put away what it holds in a plain commit on its branch, which carries no trailer of the factory and attests nothing, remove the worktree and the factory state kept for it, and keep the branch when it holds work the change lacks. It SHALL remove the branch of a checkout that holds none. It SHALL answer each checkout it put away and whether its branch was kept.

#### Scenario Outline: dropping `<asked>` when phase 1 holds `<one>` and phase 2 holds `<two>` leaves the branches `<kept>` and no checkout of `<gone>`

- **GIVEN** a change `add-orders` with checkouts open for phases 1 and 2 <!-- twoCheckoutsOpen -->
- **AND** the checkout of phase 1 holds `<one>` and the checkout of phase 2 holds `<two>` <!-- checkoutsHold -->
- **WHEN** `<asked>` is dropped <!-- dropAsked -->
- **THEN** the branches kept are `<kept>` <!-- branchesKept -->
- **AND** no checkout is left of `<gone>` <!-- noCheckoutLeftOf -->

##### Examples:

  | asked      | one                 | two                 | kept                         | gone            |
  | ---------- | ------------------- | ------------------- | ---------------------------- | --------------- |
  | the change | two files unfinished | nothing             | add-orders--1                | phases 1 and 2  |
  | the change | two files unfinished | one commit of its own | add-orders--1, add-orders--2 | phases 1 and 2  |
  | phase 2    | two files unfinished | nothing             | none                         | phase 2         |
  | the change | nothing             | nothing             | none                         | phases 1 and 2  |

### Requirement: Dropping with a phase to raise leaves feedback on it

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @by:agent -->

With `--raise <phase>`, dropping SHALL raise feedback on that phase of the change, from `the implement phase`, saying each task it leaves pending and each zone that is not certified, before it puts the checkouts away. Without it, it SHALL raise nothing of its own. In both cases what was raised in a checkout SHALL reach the change as it was said, before that checkout is put away, and SHALL not stay on its branch.

#### Scenario Outline: dropping `add-orders` with `<raise>` when phase 2 is `<state>` leaves feedback `<feedback>`

- **GIVEN** a change `add-orders` with checkouts open for phases 1 and 2 <!-- twoCheckoutsOpen -->
- **AND** its phase 2 is `<state>` <!-- phaseTwoIs -->
- **WHEN** the change is dropped with `<raise>` <!-- dropWithRaise -->
- **THEN** the feedback of the change is `<feedback>` <!-- feedbackIs -->

##### Examples:

  | raise      | state                                   | feedback                                             |
  | ---------- | --------------------------------------- | ---------------------------------------------------- |
  | --raise 2  | left with one task unticked             | raised on phase 2, naming the task                   |
  | --raise 2  | closed, with a zone that fails          | raised on phase 2, naming the zone                   |
  | nothing    | left with one task unticked             | none                                                 |
  | --raise 2  | left with a question of its builder     | raised on phase 2, naming the task, after that question |
  | nothing    | left with a question of its builder     | that question                                        |
