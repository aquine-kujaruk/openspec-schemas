---
name: implement
description: Implement a change. Builds every phase of a ready plan that still has unchecked tasks, each by a builder in a checkout of its own, then verifies the change. Use when the person asks to build, code or continue a planned change.
---

# implement

One run builds every pending phase, then verifies the change, without asking the person between phases. You build nothing yourself: the factory opens a checkout per phase, a builder works in it and the factory merges it.

1. When the open changes live in GitHub and your checkout lacks the change, run `pnpm exec factory work-order take [<change>]` in a new worktree, then put that worktree on the branch it prints. A checkout that holds the change starts from the files it has.
2. Run `pnpm exec factory equipment inspect`. On `missing` or `drift`, follow the `setup` skill first; relay each `note` and `suspect` once.
3. Commit what is pending. Start the workflow `factory-implement` with `{ change }` and, when the order names models, those as `models`, unchanged.
4. Act on its answer:
   - `built`: follow the `verify` skill.
   - `stopped`: follow the `feedback` skill with what it raised, then start again from step 2. Tell the person only what they alone can give.

With no workflow tool in this session, repeat this round by hand until `stage open` answers `built`:

1. `pnpm exec factory stage open <change> --json`, with `--models` when the order names any.
2. One helper of each `agentType` it names, all at once, on its `model` when it has one, whose prompt is three lines: the change, the phase and the checkout.
3. `pnpm exec factory stage merge <change> <phase> --json` for each. On `not closed` or `not certified`, start one more helper there with its findings. After a second refusal, or a `conflict`, run `pnpm exec factory stage drop <change> --raise <phase>`.

Never keep a machine on for the person. What only they can give goes in the issue:

1. Write the question in the text of the phase that needs it: what to do, where, and a link to what they have to look at. In a GitHub project, publish the change.
2. Go on with every phase that does not depend on the answer.
3. When nothing is left to build without it, ask them, run `pnpm exec factory stage wait <change> --on person` and end the session. The wait ends when their task is ticked.
4. The answer counts only when the person wrote it: check who did, write it in the phase, tagged `<!-- @by:person -->`, and go on.
