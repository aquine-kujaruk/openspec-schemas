---
name: leftovers-are-deleted
description: The flow instruction the package installs tells the agent to delete what served one run or one investigation, and the check of identifiers stops leaving a folder behind each time.
created_at: 2026-12-24
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-24
---

# Nothing temporary stays on the person's machine

## Goal

In every project that installs the package, an agent that works on a person's machine deletes what it created for one run or one investigation as soon as it stops needing it. Git ignoring a file is not enough. The package follows its own rule: its check of identifiers leaves nothing in the temporary folder.

## Findings

- On 2026-12-24, mau held four ignored folders that nobody used (`.fallow/`, `.impeccable/`, `.playwright-cli/`, `.vercel/`), two worktrees of merged changes, and about 50 folders of old tests and of `factory` in `/tmp`. Two sessions had left a browser and a folder of 1.4 GB. Source: `git status --ignored`, `git worktree list` and `ls /tmp`, 2026-12-24.
- `/tmp` also held 214 folders `identifiers-are-words-*`. `shortNamed`, in `schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts`, creates one for its configuration at every check and never deletes it. Source: the code and `ls /tmp`, 2026-12-24.
- The flow instruction (`schemas/shared/instructions/flow.md`) speaks of scratch output only to keep it out of a commit. The setup writes those paths in `.gitignore`, so they stay on disk and nobody sees them. Source: the instruction and `schemas/shared/harness-paths.json`, 2026-12-24.
- `factory` keeps two kinds of folders under the system's temporary folder that outlive the command: `factory-state/<worktree folder>-<hash>/`, which holds the evidence that the pull request cites, and `factory-incoming-<change>-*`, the published files an agent compares after a conflict. The reading copies are under `factory-reading/`. Source: `factory-state.adapter.ts`, `openspec.adapter.ts` and `reading-artifact.adapter.ts`, 2026-12-24.

## Decisions

- An agent on a person's machine deletes what served one run or one investigation. A cloud machine disappears with its session, so there the rule asks for nothing. @by:person
- The rule is an instruction the agent always has in its context, beside the paragraph on worktrees. Discarded: a command that sweeps folders, which knows only the paths somebody listed and adds code to maintain; and deleting at `archive`, because the pull request still needs the evidence. @by:agent
- The reading copies stay for a week after the merge, because the person may still open their links. @by:agent
- The leak of the check is corrected in this change. It is on the schemas side, like the instruction. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

### Decision: nothing-temporary-is-left · What serves one run is deleted when that run ends

@adds @area:product @topic:flow @applies:phases,schemas @enforced:flow-instruction @by:person

On a person's machine, an agent session SHALL delete whatever it created for one run or one investigation, in the turn that stops needing it and also when the run fails: caches, build output, reports, screenshots, logs, downloads, throwaway databases, programs it started and folders under the system's temporary folder. A file that git ignores is still left behind. With the worktree of a merged change it SHALL delete what `factory` kept for that change under the temporary folder. It SHALL ask before it deletes what a person provided, what another session uses or what exists nowhere else. A check or a command of the package SHALL delete the temporary folders it creates, except the ones it hands to the agent.

**Why** What git ignores is invisible to a review, so it piles up on the person's machine: caches, screenshots and test folders that served once.

**Alternatives** A command that sweeps known paths. It misses what an investigation creates, which is most of it.

**Consequences** A cache is built again in the next run. The rule depends on the agent, and nothing stops a turn that forgets it.

## Procedures

## Screens

## Phases

### Phase 1: The instruction says it and the check obeys it

**Proves** flow/plan

This change touches the schemas side. After the paragraph that begins "Plan and build each change in a git worktree of its own", the flow instruction gains this one:

> On a person's machine, leave nothing behind that served one run or one investigation: caches, build output, reports, screenshots, logs, downloads, throwaway databases, programs you started, folders under the system's temporary folder. Git ignoring a file does not remove it. Delete it in the turn that stops needing it, also when the run fails. When you remove the worktree of a merged change, delete also what `factory` kept for it under the temporary folder: `factory-state/<worktree folder>-*` and `factory-incoming-<change>-*`; its reading copies under `factory-reading/` stay for a week, because the person may still open them. Ask before you delete what a person gave you, what another session uses or what exists nowhere else. In a cloud session, whose machine disappears with it, skip this.

- [x] Add that paragraph to `schemas/shared/instructions/flow.md`.
- [x] Cover it in `test/schemas/flow/plan.test.ts` with the test "the flow instruction leaves nothing behind", whose comment names the spec `flow/plan`.
- [x] Say it in one sentence after the paragraph on worktrees in `docs/flow.md`.

The check writes its configuration in a new folder and deletes that folder in a `finally`, once oxlint has answered.

- [x] Delete the folder of the configuration in `schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts`.

The tests of the package make their fixtures in the temporary folder, in more than 40 files. One global setup points `TMPDIR` to a single folder for the whole run and deletes it when the run ends, also when a test fails.

- [x] Run the tests in one temporary folder that `tools/temporary-folder.ts` creates and deletes, as the global setup of `vitest.config.ts`.
- [x] Give the installer the fixture folder of each scenario as `TMPDIR` in `tools/install.feature.steps.ts`.

Run `pnpm run test:changed` after each task, then close the phase with the schemas check. Count the folders `identifiers-are-words-*` before and after it: the number is the same.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

- **the implement phase**: One run of the schemas check left about 300 folders of test fixtures in the temporary folder. The decision nothing-temporary-is-left covers the checks of the package, so the tests now work in one folder that the run deletes when it ends.

## Next step

Approve the plan. Once the release ships it, each project gets the rule when it installs that release.
