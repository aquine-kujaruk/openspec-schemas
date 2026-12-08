---
name: feedback
description: Take feedback into a change. Updates the plan, and the delta specs when behaviour is affected, of the change the feedback is about, reopening only the phases it invalidates. Use when the person corrects an open change, or when a guard, the verify phase or the archive sends a change back.
---

# feedback

Feedback goes back into the change it is about, whoever raised it: `the person`, `the completion gate`, `the verify phase`, `the archive` or `the implement phase`.

1. `pnpm exec factory equipment inspect`. When it prints anything as `missing` or `drift`, follow the `setup` skill first. A `note` is for the person: relay it once and go on. So is a `suspect`, a runbook that runs what the project no longer has: relay it once and go on; the `plan` skill investigates it.
2. `pnpm exec factory feedback manage <change>` lists what was raised and is waiting. What the person just said is feedback from `the person`.
3. For each piece of feedback, settle two things:
   - the earliest phase whose work it undoes, or none when it only adds to what is left;
   - the decisions it needs that only the person can take, by the question policy in the plan's instruction (`pnpm exec factory openspec run instructions plan --change <change> --json`). For a reviewer defect, reproduce it and name the owning reviewer and standing rule. Check whether the rule determines one outcome and a separate approved repair plan covers that reviewer, rule and repair. Use `pnpm exec factory feedback manage <change> reviewer-repair --scope <approved|unapproved> --rule <determinate|ambiguous>` to route it.
   - With both conditions met, record the repair plan and reproducer in the affected change. Repair the reviewer in its owning repository. Rebuild it and run the reproducer and a negative control that still rejects a genuine violation. Resume the original change after both pass with the corrected reviewer.
   - Ask the person when the rule is ambiguous, the repair changes policy or its approval is missing. Keep the installed checker intact. Ask for access when only the person can grant it.
4. Take it in:

   ```bash
   pnpm exec factory feedback manage <change> take --from "<source>" --says "<what it said and what changes>" --phase <n> --ask "<question>"
   ```

   Leave `--phase` out when no phase is undone, and give one `--ask` per question. The command adds the entry under Feedback, unchecks the tasks of phase `<n>` and of every phase after it, and lists each question under Open questions.
5. Update what the feedback changes: the plan's decisions, seams and tasks, and the delta specs when behaviour is affected. Everything goes into this change. When the open changes live in GitHub, publish what changed: `pnpm exec factory artifact publish <change>`.
6. `pnpm exec factory work-order validate <change>`. With open questions the change waits for the person: ask them and stop. Once it prints `ready`, `pnpm exec factory work-order dispatch <change>` and do what it prints: the implementation goes on from the first phase with unchecked tasks. A feedback keeps the person's approval of the plan.
