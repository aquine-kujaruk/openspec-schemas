---
name: feedback
description: Take feedback into a change. Updates the plan, and the delta specs when behaviour is affected, of the change the feedback is about, reopening only the phases it invalidates. Use when the person corrects an open change, or when a guard, the verify phase or the archive sends a change back.
---

# feedback

Feedback goes back into the change it is about, whoever raised it: `the person`, `the completion gate`, `the verify phase`, `the archive` or `the implement phase`.

1. `pnpm exec factory equipment inspect`. When it prints anything as `missing` or `drift`, follow the `setup` skill first. A `note` is for the person: relay it once and go on. So is a `suspect`, a runbook that runs what the project no longer has: relay it once and go on; the `plan` skill investigates it.
2. `pnpm exec factory feedback manage <change>` lists what was raised and is waiting. What the person just said is feedback from `the person`.
3. Ask first whether each piece of feedback serves an approved scenario. What serves one is a task or a step of this change, with no new change and no new approval. What serves none is a new intention: record it outside this change, where the project keeps its intentions, tell the person so, and leave it out of the steps below, since nothing waits for it. When the person changes a scenario, or an approved one turns out false or impossible, what they approved is altered: it is a question for the person, unless they already answered it. The number of changes does not move. Then settle two things for each piece you take:
   - the earliest phase whose work it undoes, or none when it only adds to what is left;
   - the decisions it needs that only the person can take, by the question policy in the plan's instruction (`pnpm exec factory openspec run instructions plan --change <change> --json`). For a reviewer defect, reproduce it and name the owning reviewer and standing rule. Check whether the rule determines one outcome and a separate approved repair plan covers that reviewer, rule and repair. Use `pnpm exec factory feedback manage <change> reviewer-repair --scope <approved|unapproved> --rule <determinate|ambiguous>` to route it.
   - With both conditions met, record the repair plan and reproducer in the affected change. Repair the reviewer in its owning repository. Rebuild it and run the reproducer and a negative control that still rejects a genuine violation. Resume the original change after both pass with the corrected reviewer.
   - Ask the person when the rule is ambiguous, the repair changes policy or its approval is missing. Keep the installed checker intact. Ask for access when only the person can grant it.
4. Take it in:

   ```bash
   pnpm exec factory feedback manage <change> take --from "<source>" --says "<what it said and what changes>" --phase <n> --ask "<question>"
   ```

   Leave `--phase` out when no phase is undone, and give one `--ask` per question. The command adds the entry under Feedback, unchecks the tasks of phase `<n>` and of each phase that waits for it, and lists each question under Open questions. Reopening a phase removes no commit: the fix makes stale what it reaches, only that runs again, and the phase closes with a new commit once its tasks are ticked.

   What `the verify phase` raised names the phase that owns the file of each finding, and writes each one as `<finding>@<file>`. Take the findings of one phase together, with one `--finding` for each:

   ```bash
   pnpm exec factory feedback manage <change> take --from "the verify phase" --says "<what failed>" --phase <n> --finding <finding>@<file> --finding <finding>@<file>
   ```

   Each finding becomes a task of that phase, which names its file and asks for a test that fails without the repair. The tasks that were ticked stay ticked, except the one that verifies the phase, there and in each phase that waits for it. A failure that names no file goes in with no `--finding`, under the phase that has to repair it.
5. Update what the feedback changes: the plan's decisions, seams and tasks, and the delta specs when behaviour is affected. Everything you took goes into this change. When the open changes live in GitHub, publish what changed: `pnpm exec factory artifact publish <change>`.
6. `pnpm exec factory work-order validate <change>`. With open questions the change waits for the person: ask them and stop. Once it prints `ready`, `pnpm exec factory work-order dispatch <change>` and do what it prints: the implementation goes on from the first phase with unchecked tasks. A feedback keeps the person's approval of the plan; only an altered scenario asks for theirs again, as one `--ask`.
