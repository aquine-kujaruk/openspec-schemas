---
name: archive
description: Archive a change. Consolidates a verified change's specs, decisions and procedures and moves it to the archive, by rule and without asking. Use when a change is verified, or when the person asks to archive, close or finish one.
---

# archive

Archiving applies what the plan decided. The command does all of it.

1. `pnpm exec factory equipment inspect`. When it prints anything as `missing` or `drift`, follow the `setup` skill first. A `note` is for the person: relay it once and go on. So is a `suspect`, a runbook that runs what the project no longer has: relay it once and go on; the `plan` skill investigates it.
2. When the project's artifacts live in GitHub, commit the change's spikes first: the archived plan links each one at its commit. Then, in any project, `pnpm exec factory work-order standardize <change>`; with no name it archives every verified change, oldest first. It reads each checkpoint from the commit that attests it: it runs none and writes no commit. A change goes to the archive only while every checkpoint holds on what it reads as it is now.
3. Relay its report line by line. An `archived` change is done. For each `still active` one, say why. When the reason is a checkpoint that does not hold, because no commit attests it or because something it reads changed since, follow the `verify` skill again: only that checkpoint is asked again. When the reason is a tag that no longer holds, it raised feedback: follow the `feedback` skill for that change. When the artifacts live in GitHub, the change stays there, marked `archived`, and its folder leaves the repository: commit that with what the archive consolidated. If the branch is abandoned before it merges, `pnpm exec factory artifact fetch <number>` writes the files back. The report also prints a closing line (`Closes #46, closes #47`): put it in the description of the pull request, so that merging it closes the issues.
