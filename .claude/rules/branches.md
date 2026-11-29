Start every change on a fresh branch cut from an up-to-date `main`. While planning, ask whether the person wants to review the pull request and record the answer in the plan's Decisions.

Archiving is the person's approval to deliver. As soon as the change is archived, open a pull request against `main`. Once the `check` workflow passes, merge it with its commits intact without asking again. If the plan records that the person wants to review the pull request, leave it open and tell them.

After delivery, follow step 2 of `cambio-secuencial` in [the delivery runbook](../../openspec/runbooks/operate/delivery.md) to pull `main` and reinstall the newest release.
