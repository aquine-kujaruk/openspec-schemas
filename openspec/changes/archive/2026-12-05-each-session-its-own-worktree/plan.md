---
name: each-session-its-own-worktree
description: The flow instruction the package installs tells every agent session to plan and build its change in a git worktree of its own and never to switch the branch of a checkout another session may be using.
created_at: 2026-12-05
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-05
---

# Each session works in its own worktree

## Goal

Every project that installs the package tells its agents, in the flow instruction, to plan and build each change in a git worktree of its own, on that change's branch. An agent never switches the branch of a checkout another session may be using. It creates a worktree instead, then prepares it with `pnpm install` and `pnpm exec factory equipment inspect --fix`. A standing decision records the rule, so that future changes to the flow keep it.

## Findings

- On 2026-12-04 several mau sessions shared the main checkout `/home/eaquine/Documents/dev/personal/mau`. Session `d4416e8c` noted at 08:12 UTC: "Another session has moved the branch forward with a new commit and archived the work". At 08:51 and 10:05 UTC it found other sessions' uncommitted changes in that checkout (`openspec/changes/mcp-ship-from-cloud/`, `openspec/changes/mcp-oauth/`). The completion gate also held it for a change that another session was archiving there (transcript; mau `git log`, read 2026-12-05).
- The flow instruction (`schemas/shared/instructions/flow.md`) is what the package installs into every project's agent instructions (`AGENTS.md` managed section, `.claude/rules/flow.md`). It says nothing about branches or worktrees (read 2026-12-05).
- The package already knows the checkout that owns a change: `factory work-order dispatch` names the `Approved checkout`, and the implement skill binds the session to it (`openspec/specs/factory/floor/dispatch-work-order/spec.md`, "Implementation starts in the checkout that owns the plan"; `schemas/shared/phases/implement/SKILL.md`). It does not say how that checkout comes to exist (read 2026-12-05).
- A new worktree lacks what git ignores: in this repository, `openspec/schemas/` holds symlinks into the installed package and is ignored. A fresh worktree had none, and `pnpm exec factory equipment inspect` reported "missing: a schema link" until they were recreated. mau's notes list the same repair (seen 2026-12-05).
- The branch rules of this repository and of mau live in their own `.claude/rules/branches.md`, which the package does not install (read 2026-12-05).

## Decisions

- The rule goes in the flow instruction, because it binds every session of every project, whether it plans, builds or only answers. The discarded options were the `plan` and `implement` skills alone, which a session that only switches branches to look at something never loads, and a page in `docs/`, which agents do not read. @by:agent
- The instruction names the preparation (`pnpm install`, then `pnpm exec factory equipment inspect --fix`) and no path for the worktree: where worktrees live is the project's or the launcher's choice. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person
- The rule lives in the flow instruction that every project installs, plus a line in `docs/flow.md`. @by:person

## Open questions

## Architecture decisions

### Decision: change-in-own-worktree · Each session works its change in a worktree of its own

@adds @area:product @topic:flow @applies:phases,schemas @enforced:flow-instruction @by:person

An agent session SHALL plan and build each change in a git worktree of its own, on that change's branch, and SHALL work only there. It SHALL NOT switch the branch of a checkout another session may be using. When the checkout it started in is not on its change's branch, it SHALL create a worktree instead. In a new worktree it SHALL run `pnpm install` and `pnpm exec factory equipment inspect --fix` before anything else.

**Why** Sessions that shared one checkout switched each other's branch, left uncommitted changes in each other's way, orphaned a plan, and were held by each other's completion gate (mau, 2026-12-04).

**Alternatives** One checkout per person with sessions taking turns, which an agent cannot know it must wait for. A lock file per checkout, which a crashed session leaves behind.

**Consequences** Each change costs a worktree and its install. This repository's own `AGENTS.md` and `.claude/rules/flow.md` carry the rule once the release that ships it is installed (step 7 of `cambio-secuencial`). The completion gate, the write guard and the reading copies already work per checkout, so they need nothing more.

## Procedures

## Screens

## Phases

### Phase 1: The flow instruction keeps each session in its own worktree

**Proves** flow/plan

This change touches the schemas side.

The new paragraph goes after the list of the five skills, before "A question that changes nothing needs no skill", because it applies to all of them. It reads:

> Plan and build each change in a git worktree of its own, on the change's branch, and work only there. Never switch the branch of a checkout another session may be using: when the checkout you started in is not on your change's branch, create a worktree instead. In a new worktree, run `pnpm install` and `pnpm exec factory equipment inspect --fix` first; they restore what git does not carry.

- [x] Add that paragraph to `schemas/shared/instructions/flow.md`.
- [x] Add a test "the flow instruction keeps each session in its own worktree" to `test/schemas/flow/plan.test.ts` that reads `schemas/shared/instructions/flow.md` and expects "a git worktree of its own", "Never switch the branch of a checkout another session may be using" and "`pnpm exec factory equipment inspect --fix`", with a comment naming the spec `flow/plan`.
- [x] Add the same rule, in one sentence, to `docs/flow.md`, before the paragraph that begins "A command runner starts in the approved checkout".

Run `pnpm run test:changed` after each task, then close the phase with the schemas check.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

## Next step

Approve the plan, then implement Phase 1, then verify, archive and merge it.
