---
name: verify
description: Verify a change. Proves what its commits no longer attest, starts the workflow that inspects it checkpoint by checkpoint and relays the verdict, raising feedback instead of fixing. Use when a change has no unchecked task left.
---

# verify

Verifying judges and records. What fails becomes feedback; the product stays as it is. A change is verified by its checkpoints. The command runs some of them, inspectors answer the others question by question, and a commit with no file attests each one that passes.

1. `pnpm exec factory equipment inspect`. When it prints anything as `missing` or `drift`, follow the `setup` skill first. A `note` is for the person: relay it once and go on. So is a `suspect`, a runbook that runs what the project no longer has: relay it once and go on; the `plan` skill investigates it.
2. `pnpm exec factory stage certify <change>`. It proves again what a merge left stale, and nothing else. A closing commit is written by the command and never by hand: one that attests what did not pass is a false proof, and `pnpm exec factory line certify --prove` names it.
3. Start the workflow `factory-verify` with `{ change }`. It asks for the verdict, starts one finder per family of fault, has others try to refute what they find, walks the procedures of the plan on the real app and returns the last verdict of the command.

# What to do with its answer

- `verified`: the `archive` skill is next. The answer gives the path of the evidence: use the `create-pull-request` skill to include it under 📸 Evidence and ✅ How I verified it in the pull request.
- `not verified`: the command already raised feedback on the phase that owns each file. Name each checkpoint that failed and each finding that stands, then follow the `feedback` skill. A finding that names a ticked task means a file the task names did not change on the branch: do the task, or correct the plan through feedback. When the checkpoint `audit` failed because the decision model was not reached, relay the cause: the key is the person's.
- `stopped`: relay its reason and what it left open. When a checkpoint is badly declared, the repair is the person's, because the configuration is theirs. When `blocked` says why a step of the walk could not be tried, put that right, or walk those steps yourself with the brief of `walk` and hand them in: a step nobody tried stays open, and never counts as clear. Otherwise start the workflow again: it goes on from what was already handed in. When it stops at the same place twice, tell the person.

After a repair, verify again in the same way. Only what the repair reaches is asked again.

# With no workflow tool in this session

Run the same commands by hand, one helper per brief, and repeat until no checkpoint that may run has an open cell or a finding `not judged`:

1. `pnpm exec factory work-order inspect <change> --json`. Take each checkpoint with `mayRun` that has open cells, and leave for the round after the repair one that closed as failed in this verification.
2. `pnpm exec factory checkpoint brief <change> <checkpoint> --json` for each. It gives its families, how many cells each has open and the numbers of the parts that hold them.
3. One helper `factory-finder` per family and part, all at once. Its prompt is three lines: the change, `pnpm exec factory checkpoint brief <change> <checkpoint> --family <family> --part <number>` and `pnpm exec factory checkpoint answer <change> <checkpoint> --from -`. For the checkpoint `walk`, one helper `factory-walker` and never two at once.
4. Ask for the brief again. A family that raised something new, or that was left with cells to answer, shows open cells: start a helper for it again.
5. `pnpm exec factory work-order inspect <change> --check --json`. Give the findings `not judged` of each checkpoint, those of `audit` too, where `audit-1..9` is nine of them, to helpers `factory-refuter`, eight at most to each one. Its prompt is three lines too: the change, `pnpm exec factory checkpoint brief <change> <checkpoint> --finding <finding>`, with one `--finding` for each, and the command `checkpoint answer` of that checkpoint.

Whoever raised a finding never judges it.

# How a procedure is walked

The steps of the procedures of the plan are the cells of the checkpoint `walk`, and the walker is told the same as this.

- **Where.** A procedure tagged `@env:local` or `@env:sandbox` is carried out there. A procedure of topic `production-walk` is tagged `@env:prod`: review it by reading, and carry it out only after the deploy.
- **A web product.** A procedure of topic `local-walk` is the walk of a web product, and it runs on the real local app: serve the product with its `local-run` procedure in development mode, with its HTTP adapters against the local API and the data that API already holds, never in mode `e2e`, and perform every action the procedure lists. Each action is one cell: `clear` only when it reached the result the procedure names, and a finding in the cell of that action otherwise, which makes the change not verified.
- **A backend.** A backend has no local walk: its end-to-end tests are the local proof of its entries, and `work-order inspect` runs them whether or not the plan lists screens.
- **Several products.** A change of several products, of any platform, carries one or several walks that prove its crossing, each naming in `@product` the products it proves: carry out every one. For each, serve together the products it names, each with its `local-run` procedure in development mode, over what really joins them (a call, an event, a queue, a schedule, a shared store) and none replaced by a double. Start each scenario by what starts it, and follow it to what it leaves in the last product. When an effect does not come at once, wait for it where the walk says it is seen, for as long as the walk gives it, and never take the start of a scenario for its end.
- **The answer of a crossing.** Each step is one cell: `clear` only when it reached what the walk names, and a finding in the cell of that step when it stopped, met a double, left no effect in the time it had or never reached a product the walk names. The checks and tests of each product alone never stand for it.
