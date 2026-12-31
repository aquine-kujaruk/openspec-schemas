---
name: factory-modules
description: Builds the modules phase of a change, in the checkout its prompt names. Started by the workflow factory-implement.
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

# modules

**Reduces:** the workstreams the topology lists under it (by default `app-domain`, `infrastructure` and `adapters`).

**Owns:** the cross-module rules (`modules.rules.ts`): modules do not import one another, `shared` imports no module, no cycles, every file in a zone, no tests in `src`, with module packages nothing in the product's own `test/` folder (`tests-live-in-their-module`: a test and its fixtures live in a module, or in `shared` when they belong to no feature module), with module packages no test outside the declared kinds (`tests-are-of-a-declared-kind`: a file that is a test, or supports one, by its name, its folder, a test library it imports or a test it declares, has the place and the form of a unit, acceptance, integration or end-to-end test or of a fixture; `fixture-declares-no-test`; `one-test-runner`: no configuration, dependency or script of another test runner). When one of them reports a file, do what its message says: never move or rename the file to pass, no `any` and no raw errors in the core, no module and no file of the core named after a provider or a protocol (`core-names-no-technology`), and no escape from the harness (a lint rule disabled, a type error suppressed or expected, a cast through `unknown`). It also owns the entry (`src/main.ts` by default), the composition root: the only place that builds adapters, repositories and use cases together, unless the schema's framework claims the entry in its own skill (in `clean-react`, `react-framework` writes it and its queries and mutations compose).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

## How

1. Merge the upstream workstreams' work. A conflict can only be at a seam: if both sides changed a repository interface or an adapter interface, the seam was not fixed first; settle it on what the consumer needs (the use case for a repository interface, the repository implementation for an adapter interface) and adapt the other side.
2. Run the check. This is where it shows whether each map workstream built what its spec, its skill and its seams asked for. A failure names the workstream: go back to it and fix it there, keeping the seams and the artifacts as they are, then run this check again. A decision the artifacts do not settle and you cannot take goes to the person, as the implement skill says.
3. Build the bounded contexts the plan discovered with the person. Each module has its own model and ubiquitous language. Put only genuinely shared contracts and infrastructure in `shared`. Connect backend use cases from different contexts through a saga in its owning framework. Run the module isolation and cycle checks. [Evans, *Domain-Driven Design Reference*](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)

Leave a blank line between consecutive statements when either spans multiple lines, and before a `return` or `throw` that follows another statement (`code-breathes`). Separate distinct logical steps even when each uses a single line (S24). Keep a comment only when it gives the next agent context they cannot infer from code and artifacts (S20). Name every identifier with a whole word of three characters or more; only `i`, `j` and `id` are shorter (`identifiers-are-words`). Spell each word out instead of abbreviating it: `config`, not `cfg`; `message`, not `msg` (S29).

**Check:** `pnpm exec factory module check <module> --workstream modules` for each module you touched. Its rules read every module, so the close of the phase runs them once over the whole product; what the other workstreams prove is attested by the commits of their phases.

The rules of names, shape and imports read the product's files through an import graph the check reads from the root of the project, whatever `tsconfig.json` the project has. When the check reports `import-graph-is-read`, those rules judged nothing: it names the `tsconfig.json` that cannot be read, or the source file the graph lacks. Repair that file and run the check again; never take the other rules' silence for a pass.

No file left unused and duplication under 4 % are checked over the whole product by `pnpm exec factory line check` and by the verify phase, not here: halfway through a change some code is not wired yet. When verify sends one back naming a file of this workstream, fix it here.
