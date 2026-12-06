---
name: install-commit-guard
description: The guards the package installs call the commit guard before every git command of Claude Code and Codex, and the flow instruction tells agents what to do when it refuses.
created_at: 2026-12-06
created_by: Edgar
approved_at: 2026-12-06
schema: spec-plan
---

# Install the commit guard for every agent

## Goal

Every project that installs the package runs `factory commit authorize`, built by the linked change `commit-guard`, before each git command an agent runs, under Claude Code and under Codex. The flow instruction names the commit guard beside the write guard and the completion gate, and tells an agent what to do with a file it refuses.

## Findings

- `schemas/shared/hooks/guards.json` wires `factory write authorize` on `PreToolUse` (matcher `Edit|Write|MultiEdit|NotebookEdit`) and `factory stage hold` on `Stop` and `SubagentStop`. The build copies it to the package's `.apm/hooks/` and APM integrates it into `.claude/settings.json` and `.codex/hooks.json` (`tools/build.ts`, lines 291–292; this repository's `.claude/settings.json` and `.codex/hooks.json`, read 2026-12-06).
- Claude Code 2.1.336 (`claude --version`, 2026-12-06): a `PreToolUse` handler takes an `if` field in permission-rule syntax, checked against each subcommand of a Bash command, so `"if": "Bash(git *)"` matches `npm test && git push` and skips `npm test`. Exit 2 blocks the call with stderr as the reason (Claude Code hooks reference, code.claude.com/docs/en/hooks, read 2026-12-06).
- Codex 0.173.0 (`codex --version`, 2026-12-06): `PreToolUse` matches shell commands and unified exec as `Bash`, with the command in `tool_input.command`; exit 2 with a reason on stderr denies the call. Its handlers document only `type`, `command`, `commandWindows`, `statusMessage`, `timeout`, `async` and `additionalContextLimit`: no `if` field, and the reference does not say how an unknown field is treated (Codex hooks reference, learn.chatgpt.com/docs/hooks, read 2026-12-06).
- One guard call costs about 0.93 s (`pnpm exec factory write authorize`, three runs, 2026-12-06).
- Claude Code matches `if` against each subcommand, so `Bash(git *)` skips a subcommand that does not start with git: `bash -lc 'git add -A && git commit -m x'` and `ls | xargs git add` would never reach the guard (inferred from that per-subcommand matching, 2026-12-06; Phase 1's probe checks it).
- The flow instruction (`schemas/shared/instructions/flow.md`) names two guards in the paragraph that begins "A question that changes nothing needs no skill" (read 2026-12-06).
- Codex skips a changed hook until the person reviews it with `/hooks` (`docs/codex.md`, read 2026-12-06).

## Decisions

- One `PreToolUse` entry with the matcher `Bash` and the handler `{ "type": "command", "if": "Bash(*git*)", "command": "pnpm exec factory commit authorize", "timeout": 30 }` serves both agents. Claude Code runs it only for commands that name git anywhere, so a git command wrapped in a shell or fed through `xargs` still reaches the guard; `Bash(git *)` would let those through unjudged; Codex, which has no `if`, runs it for every shell command and pays about 0.93 s each time, and the guard allows a command that neither commits nor pushes without reading the project. The discarded options were a shell wrapper that filters before starting the command, which does not run on Windows, and separate hook files per agent, which the build and APM do not support. @by:agent
- The first task of Phase 1 also probes, in Claude Code, that `Bash(*git*)` runs the guard for `bash -lc 'git status'`; when it does not, the entry ships without `if`. @by:agent
- The first task of Phase 1 probes whether Codex 0.173.0 loads a handler that carries `if`. It cannot run while planning, because Codex runs a hook only in a trusted project after the person reviews it. When Codex refuses the file or drops the handler, the entry ships without `if` and Claude Code also runs the guard on every shell command; the plan's Feedback records which. @by:agent
- The sentence goes in the paragraph that names the guards, not in the `plan` or `implement` skills, because a session commits whatever skill it is in. @by:agent
- The person's answer on the commit-guard pull request review applies to this linked change too; they merge together. @by:agent

## Open questions

None.

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Every agent's git commands pass the commit guard

**Proves** flow/commit

This change touches the schemas side. It starts after the linked change `commit-guard`, whose command it wires.

First the probe that decides the hook's shape, then the hook itself:

- [x] In a scratch copy of a project that installs a build of this branch, trust it in Codex 0.173.0, review its hooks with `/hooks`, and run `git status` and `git commit --allow-empty -m probe` in a Codex session; then run `bash -lc 'git status'` in a Claude Code session; record in the plan's Feedback whether Codex ran `factory commit authorize` with the `if` field present, checked with `codex --version`, and whether Claude Code ran it for the wrapped command. @unchanged
- [x] Add to `PreToolUse` in `schemas/shared/hooks/guards.json`, after the write guard's entry, `{ "matcher": "Bash", "hooks": [{ "type": "command", "if": "Bash(*git*)", "command": "pnpm exec factory commit authorize", "timeout": 30 }] }`, without `if` when the probe showed Codex refuses it or Claude Code skips the wrapped command.

The instruction and the documents follow, in parallel:

- [x] In `schemas/shared/instructions/flow.md`, rewrite the second sentence of the paragraph that begins "A question that changes nothing needs no skill" to: "A write guard lets product code through only for a change the `implement` skill has started and keeps the harness as it was installed; a commit guard lets into a commit or a push only files the project has a place for, and never tool scratch output; a completion gate holds a turn that would leave a change in implementation failing its checks. When the commit guard refuses a file, leave it out of the commit and delete it if it is scratch output, or ask the person where it belongs; never bypass it. When any guard sends you back, do what it says: the way forward is one of the five skills."
- [x] Add to `docs/codex.md` that the commit guard runs before every shell command under Codex, which cannot filter a hook by its command, and that the person reviews it with `/hooks` like the others.
- [x] Write `test/schemas/flow/commit.test.ts`: it reads `schemas/shared/hooks/guards.json` and expects a `PreToolUse` entry with the matcher `Bash` whose handler runs `pnpm exec factory commit authorize` with `if` set to `Bash(*git*)`, and keeps the `Edit|Write|MultiEdit|NotebookEdit` entry running `pnpm exec factory write authorize`; it reads `schemas/shared/instructions/flow.md` and expects "a commit guard lets into a commit or a push only files the project has a place for" and "never bypass it", with a comment naming the spec `flow/commit`.

Run `pnpm run test:changed` after each task, then close the phase with the schemas check.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

- **the implement phase (probe, 2026-12-06)**: in a scratch git project whose `factory` links this branch, with the handler `"if": "Bash(*git*)"` (its command also appended a line to a log). Claude Code 2.1.336 (`claude --version`), `claude -p`: `ls` did not run the handler; `bash -lc 'git status'` ran it and passed; `bash -lc 'git add -f .playwright-cli/x.log && git commit -m probe'` ran it and was blocked with the guard's reason; nothing was committed. Codex 0.173.0 (`codex --version`), `codex exec` with the project trusted (`--trust`, in a scratch `CODEX_HOME` so the person's configuration stays as it was): without review the handler did not run, and `/hooks` cannot be used without the person at the terminal, so the review step itself was not exercised; with `--dangerously-bypass-hook-trust` Codex loaded the file with the `if` field, ran the handler for `ls`, `git status` and the commit (it ignores `if`), and blocked the commit with the guard's reason. Codex neither refused the file nor dropped the handler and Claude Code ran it for the wrapped command, so under the Decisions the entry ships with `if`. If the person's `/hooks` review refuses the handler, the entry drops `if`. No phase undone
- **the verify phase**: no scenario of flow/commit matched a passing test: test/schemas/flow/commit.test.ts named its tests apart from the scenarios. Its tests now carry the scenario titles (the outline's four rows through it.each); behaviour unchanged. No phase undone
- **the person**: review defect: test/schemas/flow/commit.test.ts did not check the handler's if field, so a regression to Bash(git *), which skips wrapped commands, would pass; the test now expects if to be Bash(*git*)

## Next step

Approve the plan with `commit-guard`. Implement this change after `commit-guard`'s Phase 2, then verify, archive and merge both. Once the release is installed, review the new hook in Codex with `/hooks`.
