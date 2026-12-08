---
name: phases-write-to-github
description: The phases write each decision into the plan the moment it is taken, publish it when the project's artifacts live in GitHub, and take the work from there.
created_at: 2026-12-07
created_by: Edgar
approved_at: 2026-12-07
schema: spec-plan
---

# The plan is written while it is decided

## Goal

A decision enters the plan the moment the person takes it, in the conversation or on a design session's page, and never at the end of a synthesis. In a project whose artifacts live in GitHub, that same step publishes it, the person gets the link of the issue, and the implementer takes the work from there. The linked change `artifacts-live-in-github` gives the commands; this one makes the skills, the flow instruction and the documentation use them.

## Findings

- The consolidated requirement "Each answer updates the artifacts at once" already asks for it, and no requirement names a design session's page (`openspec/specs/flow/plan/spec.md`, read 2026-12-07).
- The skill `plan` opens the change in step 4, but asks the person in step 14 and writes what they answered "when they answer", with no word about answers that arrive one by one on a page (`schemas/shared/phases/plan/SKILL.md`, read 2026-12-07).
- On 2026-12-07, in the first consumer, two plans were written after a design session's synthesis was approved, several hours after its first decision. The person reported it as a broken rule: an artifact is the handoff of what is being decided in real time.
- `create-pull-request` is vendored at a pinned commit (`openspec/changes/archive/2026-12-06-commit-guard/plan.md`, as context), so the closing line reaches the pull request through the `archive` skill.
- `test/schemas/flow/plan.test.ts` proves the requirements of the plan phase by reading the text of its skill and of the plan's instruction (read 2026-12-07).

## Decisions

- Each decision enters the plan when it is taken, from a design session or from a normal one, in the local folder or in GitHub. @by:person
- The plan's change is opened before the first question of a design session, with the questions as its open questions, so the first answer has where to go. The discarded option was to open it with the first answer, which leaves the questions themselves unwritten. @by:agent
- A design session's later steps (a synthesis, an approval) confirm the plan that is already written; they write only what they correct. @by:agent
- The approval links the issue in a GitHub project, beside the reading copies in the person's language. @by:agent
- Measuring how long a decision takes to enter the plan is left to a later change, once both times exist in real plans. @by:person
- The pull request is the same one of the linked change. @by:agent

## Open questions

None.

## Architecture decisions

### Decision: decisions-enter-the-plan-as-taken · A decision enters the plan the moment it is taken

@adds @area:product @topic:flow @applies:phases @enforced:plan-skill,completion-gate @by:person

A phase SHALL write each decision in the change's artifacts in the step that receives it, before asking or showing anything else, whatever the channel it came through and wherever the artifacts live. It SHALL NOT gather decisions to write them at the end.

**Why** An artifact is the handoff of what is being decided in real time. Gathered decisions are lost when a session ends, and nobody else can start from them meanwhile.

**Alternatives** Writing the plan from the approved synthesis: it left hours of decisions in one conversation only.

**Consequences** The plan exists, unapproved, from the first question, and changes with every answer.

## Procedures

## Screens

## Phases

### Phase 1: The skills write, publish and take

**Proves** flow/plan, flow/implement

The rule goes first in the plan's instruction, which every schema shares, and then in the skill that follows it. The sentence both carry is the one the test looks for: "Write each decision in the artifacts in the step that receives it, before you ask or show anything else; never gather them for a synthesis or for the approval."

- [x] Add that sentence to the first paragraph of `planInstruction` in `schemas/spec-plan/schema.ts`.
- [x] In `schemas/shared/phases/plan/SKILL.md`, add that sentence under the heading; say in step 4 to open the change before the first question of a design session, with each question under Open questions; say in step 14 that each answer of a design session is written before the next change of its page; and say to run `pnpm exec factory artifact publish <name>` after every update when the project's artifacts live in GitHub and to link the issue with the approval.

The other phases change the same files, so they publish too. These may go in parallel:

- [x] In `schemas/shared/phases/implement/SKILL.md`, say before step 1 that a checkout without the change runs `pnpm exec factory work-order take [<change>]` in a new worktree on the branch it prints, and in step 9 to publish when a phase closes.
- [x] In `schemas/shared/phases/feedback/SKILL.md`, say in step 5 to publish what the feedback changed.
- [x] In `schemas/shared/phases/archive/SKILL.md`, say in step 3 to put the closing line the command prints in the description of the pull request.
- [x] In `schemas/shared/instructions/flow.md`, add one paragraph: where open changes live, that the files are a working copy in a GitHub project, and the three commands.

The documentation tells a project how to choose.

- [x] Add the section "Where open changes live" to `docs/flow.md`: the `artifacts` setting, what each issue holds, the labels, what stays in the repository, and that anyone who can read the repository can read its plans.
- [x] Correct in `docs/upgrading.md` how a project that has open changes in the folder moves them: set `artifacts`, run setup with repair, publish each open change, and remove its files from git's index with `git rm --cached`.

The proof reads the installed text, like the requirements beside it.

- [x] Add to `test/schemas/flow/plan.test.ts` the rule "Each answer updates the artifacts at once" with its two outlines.
- [x] Add `test/schemas/flow/implement.test.ts` cases for "The implementer takes the change from where it lives".
- [x] Verify the phase with `pnpm run check:schemas`. @unchanged

## Feedback

## Next step

Approve together with `artifacts-live-in-github`.
