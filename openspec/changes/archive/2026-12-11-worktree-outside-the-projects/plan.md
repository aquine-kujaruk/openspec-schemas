---
name: worktree-outside-the-projects
description: The flow instruction the package installs says where an agent creates a change's worktree, outside the folder that holds the projects, and that it removes the worktree and its branch once the change is merged into main.
created_at: 2026-12-11
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-11
---

# Worktrees live outside the projects and leave once merged

## Goal

Every project that installs the package tells its agents to create a change's worktree at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it, and to remove it once the change is archived and its pull request merged into `main`: `git worktree remove`, `git branch -d`, `git worktree prune`, then `git pull --ff-only` in the original checkout. The standing decision `change-in-own-worktree` says so too, so future changes to the flow keep it.

## Findings

- On 2026-12-11, `~/Documents/dev/personal` held 12 worktrees as sibling folders of the projects (`mau-*`, `easel-*`, `openspec-schemas-*`, `domain-design-tool-v2c`) and two empty `_tmp_60_*` folders. Ten were already merged into `main`, and two held work nobody would merge. All were removed by hand on 2026-12-11, except the two that live sessions were using (`mau-decide-in-easel`, `mau-web-unknown-pr-events`) (`git worktree list` in each repository, 2026-12-11).
- The flow instruction (`schemas/shared/instructions/flow.md`) says to "create a worktree" but names no place and no end. The archived change `2026-12-05-each-session-its-own-worktree` left the place to "the project's or the launcher's choice", so each agent picked `../<repo>-<slug>` and none removed it (read 2026-12-11).
- The same text reaches every project through the setup manifest (`.claude/skills/setup/assets/manifest.json`, `flow`) into `AGENTS.md` and `.claude/rules/flow.md`, including mau's (read 2026-12-11).
- The person's global instructions (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, section "Git worktrees") already say the same since 2026-12-11. The package carries the rule to sessions that read only the project's instructions (seen 2026-12-11).

## Decisions

- The worktree goes to `~/.worktrees/<repo>/<branch>`: only the original checkouts live in the projects' folder. A `.worktrees/` folder inside each repository was discarded, because tools that glob the repository (tsc, vitest, eslint, pnpm workspaces) would also read the nested checkout. @by:person
- Once the change is archived and its pull request merged into `main`, the agent removes the worktree and its branch without asking. A change the person drops loses its worktree only with the person's agreement. @by:person
- The rule stays in the flow instruction, beside the paragraph it completes, plus one line in `docs/flow.md`, as in the change that set the rule. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

### Decision: change-in-own-worktree · Each session works its change in a worktree of its own

@modifies:change-in-own-worktree @base:2026-12-05-each-session-its-own-worktree @area:product @topic:flow @applies:phases,schemas @enforced:flow-instruction @by:person

An agent session SHALL plan and build each change in a git worktree of its own, on that change's branch, and SHALL work only there. It SHALL NOT switch the branch of a checkout another session may be using. When the checkout it started in is not on its change's branch, it SHALL create a worktree instead, at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it. In a new worktree it SHALL run `pnpm install` and `pnpm exec factory equipment inspect --fix` before anything else. Once the change is archived and its pull request merged into `main`, it SHALL remove the worktree and its branch (`git worktree remove`, `git branch -d`, `git worktree prune`) and run `git pull --ff-only` in the original checkout.

**Why** Sessions that shared one checkout switched each other's branch, left uncommitted changes in each other's way, orphaned a plan, and were held by each other's completion gate (mau, 2026-12-04). Worktrees with no set place and no end piled up as sibling folders of the projects: 12 of them on 2026-12-11, ten already merged.

**Alternatives** One checkout per person with sessions taking turns, which an agent cannot know it must wait for. A lock file per checkout, which a crashed session leaves behind. A `.worktrees/` folder inside each repository, which tools that glob the repository would read.

**Consequences** Each change costs a worktree and its install, and gives both back once merged. This repository's own `AGENTS.md` and `.claude/rules/flow.md` carry the rule once the release that ships it is installed (step 7 of `cambio-secuencial`).

## Procedures

## Screens

## Phases

### Phase 1: The flow instruction places each worktree and removes it once merged

**Proves** flow/plan

This change touches the schemas side.

The paragraph that begins "Plan and build each change in a git worktree of its own" becomes:

> Plan and build each change in a git worktree of its own, on the change's branch, and work only there. Never switch the branch of a checkout another session may be using: when the checkout you started in is not on your change's branch, create a worktree instead, at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it. In a new worktree, run `pnpm install` and `pnpm exec factory equipment inspect --fix` first; they restore what git does not carry. Once `archive` reports the change archived and its pull request is merged into `main`, remove the worktree and its branch (`git worktree remove`, `git branch -d`, `git worktree prune`) and run `git pull --ff-only` in the original checkout.

- [x] Replace that paragraph in `schemas/shared/instructions/flow.md`.
- [x] Extend the test "the flow instruction keeps each session in its own worktree" in `test/schemas/flow/plan.test.ts` so it also expects "`~/.worktrees/<repo>/<branch>`", "never beside the original checkout or inside it" and "`git worktree remove`", keeping its comment naming the spec `flow/plan`.
- [x] Extend the sentence on worktrees in `docs/flow.md` (line 118) with the place and the removal once merged.

Run `pnpm run test:changed` after each task, then close the phase with the schemas check.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

## Next step

Approve the plan, then implement Phase 1, then verify, archive and merge it.
