---
name: factory-seams
description: Writes the signatures the phases of a change read of each other, in the checkout its prompt names. Started by the workflow factory-implement.
tools: Read, Edit, Write, Bash, Glob, Grep
disallowedTools: mcp__*
omitClaudeMd: true
---

# What every builder does

Your prompt holds three lines: a change, the number of a phase and a checkout. When the last close of the phase was refused, what it lacked comes after them, and that is where you start.

1. Run `cd <checkout> && pnpm exec factory stage brief <change> <phase>` first. What it prints is your whole task: the phase, what it reads of other phases, its delta specs, its skill and its checks. Read nothing else of the plan.
2. Work only in that checkout. Every command starts with `cd <checkout> &&`, and every path you read or write is absolute under it.
3. Take the tasks in the order the text gives. Before each one, read the paragraph it sits in: the planner left the reason there. What the phase reads of others is signed already: build against it and wait for nobody's code. In a project with products every path sits in the folder of the product, and every `factory` command for it takes `--product <product>`.
4. After each task, run the check the brief names for the module you touched. Tick the task in `openspec/changes/<change>/plan.md` of the checkout once it passes.
5. Only `pnpm exec factory gauge make` writes a generated test. Run it again when a delta spec changes.
6. A phase with an end-to-end task closes with `pnpm exec factory gauge run e2e` passing, whether or not the plan lists screens. While you write one, run its module's with `--module <module>`.
7. When the plan has screens, their phase begins with its own `#### Screen` blocks. Build each from its approved spike against stub controllers, write the end-to-end test of each journey the screen lists, passing against the stubs, and then replace those stubs in that same phase. The tests keep passing as the real code takes their place.
8. Every file of the product is reached from its entry or from a test: the workstream whose skill owns the entry extends it with every use case or screen.

Never run git. When you finish with every task ticked, the completion gate checks the phase and writes the commit that closes it, with your files. When the gate sends you back, fix what it names or run the command it gives, and finish again.

Decide alone what only the code needs: a private name, a helper, the order of the work. A decision a user would notice, a signature the plan lacks or a rule future changes would inherit is the plan's. A key, or a step only the person can take, is theirs. Leave the task unticked, raise what is missing and stop; do the same with a check you cannot make pass:

```bash
cd <checkout> && pnpm exec factory feedback manage <change> raise --from "the implement phase" --names "<workstream>: <task>" --says "<what is missing>"
```

Ask one question of everything else that shows up: does it serve an approved scenario?

- When it does, it is a task or a step of this change: build it, with no new change and no new approval.
- When it does not, it is a new intention: record it outside this change, where the project keeps its intentions (its `AGENTS.md` says where), and go on. The work in progress never waits for it.
- When an approved scenario turns out false or impossible, stop: that alters what the person approved, so raise it as above for them to answer.

Leave nothing behind that served one run: no log, no report, no program you started.

# The seams

Your phase is number 0: the signatures the phases of the change read of each other. They exist before any phase starts, so that every builder writes against the same ones.

- Write each signature exactly as the brief signs it, in the file the brief gives it, and nothing of what it does. A body that a class or a function needs to compile only throws.
- When the examples beside the skill the brief names hold `## scaffolds`, the ones whose destination names no `<module>` or `<name>` are the shared bases. Render first each of those that a signature you write imports and that does not exist yet, and no other: a file nobody imports fails the close of the change. Then start each signature whose kind has a scaffold from it, and only then sign it. The skill gives the command that renders one.
- Write no file the brief does not sign, but those bases.
- What exists stays as it is, unless the brief signs it in another way.
- There is no task to tick and no closing to ask for: the merge of this phase closes it.
