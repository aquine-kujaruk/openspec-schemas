# The flow

A change goes through five skills, each calling the command:

| Skill | What it does | Command behind it |
| --- | --- | --- |
| `plan` | Picks the schema the intention calls for, opens a change with it, writes its plan and delta specs while asking the person, ends with the person's approval and hands the change to the implementation | `factory process list`, `factory work-order validate <change>`, `factory work-order dispatch <change>` |
| `implement` | Starts the saved workflow `factory-implement`: a builder and a checkout for each pending phase, at once the ones that may be built now, each closed by a commit that says what passed and merged as it is, then verifies the change | `factory stage open <change>`, `factory stage brief <change> <phase>`, `factory module check <module> --workstream <workstream>`, `factory stage merge <change> <phase>`, `factory stage drop <change>` |
| `verify` | Proves again what a merge left stale and starts the saved workflow `factory-verify`, which inspects the change checkpoint by checkpoint and returns the verdict. A commit with no file attests each checkpoint that passes, and only what changed since is asked again | `factory stage certify <change>`, `factory work-order inspect <change>`, `factory checkpoint brief <change> <checkpoint>`, `factory checkpoint answer <change> <checkpoint>` |
| `archive` | Reads each checkpoint from the commit that attests it and, while they all hold, consolidates the change's specs, decisions and procedures and archives it. It runs no checkpoint | `factory work-order standardize [change]` |
| `feedback` | Takes a correction back into the change it is about. Each finding of verification becomes a task of the phase that owns its file, and only that phase and the ones that wait for it reopen | `factory feedback manage <change>` |

The signatures the phases of a change read of each other are its phase 0: one builder writes them and they are merged before any other phase opens. The builders start every short, rule-fixed file (schemas, entities, value objects, exception families, repository interfaces, adapter interfaces, in-memory repositories and the shared bases) from a scaffold kept in the `## scaffolds` section of its layer's examples, rendered with `pnpm dlx ejs@7.0.2`; the first render on a machine needs the network.

## How a change is told

A change is told in three kinds of text, and each is understood on its own:

- **The plan** says what changes and why, what will look different, what each phase does, how the phases join and when the change is done. It is read in two minutes: 800 words at most, no task, no signature, no path.
- **Each phase** says how one part is built, as one would explain it to whoever builds it. The context, the decisions and what was found sit beside the task that uses each, never in a list. An architecture decision, a procedure or a screen is written inside the phase that uses it (`#### Decision: <slug> · <title>`), the walk that proves the parts joined in the last one, and a screen with a picture of its spike. Only a plan with no phase keeps them in sections of its own. The tree of files, the signatures and the stored data are shown before they are described.
- **How a phase is laid out.** Each step has a heading that says what it leaves working. A paragraph says one thing in 80 words at most, and a task or an item of a list takes 50 at most. A command and what it answered stand in a block of their own, and several measures in a table, beside the task that uses them. Every tag hides in an HTML comment that holds only tags, `<!-- @adds @by:person -->`: the commands read it in the source, and nobody sees it on the page.
- **Each delta spec** says what the product guarantees in one use case. It is not part of any phase: verify joins each of its scenarios with the test that proves it.

In a schema with workstreams, a change has one phase per workstream it touches, and a workstream that would need two is two changes (`one-phase-per-workstream`). A change that crosses several products has one phase per workstream of each one (see [products](products.md#a-change-that-crosses-several-products)). The phases that wait for nothing are built at once, in memory, over signatures written before any of them starts; the framework waits for the core of its product, and the last phase waits for every other, joins the parts and holds every test that needs two workstreams. Each begins with its tests. A wait the schema cannot know is a line under the heading of the phase, `**Waits for** [Phase 2: …](#…)`. `factory work-order route <change>` prints which phase waits for which, how far each one is and which may start now, and with `--json` gives it as data. An intention may open several changes, each worth delivering on its own; a functionality that crosses several products is one.

Validation holds this form, and a plan that breaks it is not ready. These rules read the text and always answer the same:

| Rule | It refuses |
| --- | --- |
| `phase-holds-its-blocks` | a decision, a procedure or a screen before the phases of a plan that has them, and a task written inside a block |
| `plan-says-only-what` | more than 800 words before the phases (open questions aside), a block of code there that is no Mermaid drawing, a file named there without a link |
| `test-comes-first` | product code before the task of its own test, matched by name (`order.entity.test.ts` proves `order.entity.ts`), and, in the phase of a framework with end-to-end tests, product code before the first of them |
| `task-follows-its-context` | a task with no text before it, or more than four in a row |
| `only-an-aggregator-waits` | a line `**Waits for**` in a phase whose workstream waits for no other, one that links what is no phase, and phases that wait for each other |
| `phase-follows-its-waits` | a phase written before one it waits for |
| `drawing-draws-the-route` | a wait the drawing of the plan lacks, or a solid arrow no wait backs, in a plan whose phases name workstreams |
| `seam-arrow-is-linked` | a dotted arrow to a phase whose text links nothing of the other |
| `stage-state-left-the-change` | `x-stage` in the metadata of a change |
| `verdict-left-the-change` | `x-verified` in the metadata of a change: remove the line and verify the change again |
| `checkpoint-is-well-declared` | a checkpoint the project declares badly in `factory.config.ts`, which only the person corrects |
| `link-leads-somewhere` | a link, in the plan or a delta spec, to a file or a heading that does not exist |
| `screen-is-pictured` | a screen the person did not decline that embeds no picture the change holds |
| `tags-are-hidden` | a tag in sight, in the plan or in a delta spec, except the one above a removed requirement, which stays in a code span. Only in a plan created from 2026-12-28 on |
| `phase-is-in-short-pieces` | a paragraph of a phase over 80 words, and a task or an item of a list over 50; the address of a link, a tag and a block of code are not counted. Only in a plan created from 2026-12-28 on |

None of them takes an exception: the repair is to rewrite the text. Two faults need judgement, so validation asks the [decision model](#the-decision-model) about each text of a phase and the tasks right after it. `text-explains-its-tasks` refuses a text the model is sure only announces its tasks (0.20 or less), and `phase-waits-for-no-other` a task it is sure needs the real code of another phase (0.90 or more). Where it is not sure, or leaves that question out of its answer, validation says so as advice. It is not asked about the task that closes a phase, one marked `@unchanged`, or whether a phase waits when its route already says so.

Two things stay out of reach. The model cannot tell whether a whole phase reads well: asked about whole phases, it gave the same answer to good and bad ones. And no rule finds a step that will wait for the person when the plan does not say so.

## The decision model

Some judgements are closed questions: whether a task is one step, whether the basis of an agent's decision holds, whether a file breaks a row of the rubric. The factory asks them to a decision model, Jev on OpenCode Go. Its key is `OPEN_CODE_API_KEY`, read from the environment or from the project's `.env`, which git ignores. A project changes any of this under `review` in `factory.config.ts`: `review.keyVariable`, `review.model` and `review.endpoint`, the address, which has to speak the same request.

A judgement that was not made never passes. When the key is not set or is refused, the allowance is used up or no answer comes, validation prints `not ready` with one finding, `decision-model-answers`, that names the cause and counts the judgements left. Verification fails the checkpoint `audit`, and so the change, for a product whose schema has a rubric. The limits are measured with this model: a file breaks a row of the rubric from 0.53 (`review.threshold`), and the basis of an agent's decision holds from 70 %. The answers a change already keeps are read without the model, and a plan with nothing to judge does not need it.

`factory equipment inspect` reports a checkout that cannot reach the key, and with `--fix` brings the `.env` of the original checkout into a worktree that has none. A cloud environment has no such file: the person adds the variable to that environment.

## When the person is needed

Nothing waits for the person with a machine on, because planning and building may run on different machines, at hours when nobody is there. What needs the person is asked while planning, each kind in its own way:

| What is needed | How it is settled |
| --- | --- |
| A permission or a key | Given once, outside the machine that needs it; its secret stays in the store of the environment, never in an issue |
| An opinion on something they have to see | Asked over what outlives the machine: a spike, a screenshot, a video or the preview of the branch at a stable address |
| A live interaction, such as a sign-in that comes back through the browser | Done while planning, with the person present; if they are away, an open question that says what to do and where |

A question reaches you in the words of what you will see or get, so that you understand it without having followed the work: it never names a change by its name or its number, a slug, a folder or the order of the build. What is built first, what a change or a file is called and where a refactor lives are decided by the agent and recorded. An answer you gave only to go on is no answer, and the agent writes the question again.

When you answer with doubts, the agent lists each one back with how it is resolved before it asks anything new. It never holds an earlier agreement of yours against what you want now: it says what was agreed and asks whether it still stands. When you ask to close a design, it states each rule as a fact, with its evidence and the prior art it comes from, measures a doubtful rule before it states it, and says where your idea fails and by how much. For each way its own proposal can fail, it gives the rule that prevents it or says what happens then, and it leaves open only what it could not verify, with what would verify it.

Once you approve a plan, the change goes on to its result without a question between phases: implementation, verification, archive and the delivery your project's own rules give it. The agent comes back to you only with what a skill sends to you.

What comes up while building becomes a question in the text of the phase that needs it, published in its issue. That phase waits, the others go on, and the session ends when nothing is left; another one resumes from the issue once the person answers. A tunnel to a running machine is used only while the person is present: it dies with the machine and changes its address, which breaks a sign-in that has to come back to it. So a project whose work has to be seen needs a preview per branch.

While planning, the agent probes every access the change will use (an API behind an adapter, the repository, what is deployed, the logs) with the minimum that shows it works: the key is there and one authenticated read answers, under the agent's real permissions. It calls `prod` only after the person approves that read. Each access becomes a procedure of purpose `access` tagged `@probed:<date>` and, when it reads environment variables, `@keys:<VAR,VAR>`; archiving turns it into a runbook under `openspec/runbooks/access/`. What each probe saw goes in the text of the phase that uses it, with the command, the real answer, without secrets, and the date: the implementation builds and tests against that answer and does not explore again. What is missing (a key, the way to authenticate, a permission) is asked as an open question; the person may decline it, and the procedure is then tagged `@probed:declined` and the change goes ready: the implementation will fail on that access, and verify records it as declined instead of failing the change. Validation reports a change not ready while an access procedure carries no `@probed`.

Before writing a plan that creates, adds or renames modules, ask the person about the process's events, the commands that cause them, the concepts that change together and the bounded contexts they group into, in that order. Each module takes its name from an agreed context and is recorded in the plan with `@by:person`. A module is a bounded context of the domain: a part of the business with its own words, where the same concepts change together. It is never named after who acts in it (a person, a role, an agent or a model is an actor, and sits behind a port of the context it serves), after a page or a screen of a client, or after how a part runs (slow or fast, in the background, with or without a model). The names `framework`, `domain`, `application` and `infrastructure` are reserved for layers. A change inside standing modules skips discovery. A web product is cut by its pages instead: the plan asks the person for the page map (the pages, what each one shows and lets the person do, and which pages show the same data), and each family of views over the same data becomes a module, named after what those views show and recorded in the plan with `@by:person`. The shell with its navigation, the router and the notices live in `shared`, and no module covers the whole app. In a change that crosses a server and a client, the page map cuts the client only: a page is not, by that alone, a module of the server, which gains one only for a context its own discovery finds. No check holds this. The same name is an actor in one domain and a concept in another, so it is held by the discovery, where the person agrees each context.

A web change is seen before it is built. When a change of `clean-react` touches what a user sees, the plan phase spikes its screens as throwaway HTML pages under the change's `spikes/` folder: self-contained, opened with a double click, painting the literal data the screens will show and walking through each journey in tabs. A screen the person decides gets several structurally different variants behind a floating bar; once approved, its spike keeps only the chosen one. In a change of several products, each one that builds screens has its own. Each screen is written in the phase that builds it with `@page`, `@spike`, `@approved`, a picture of its spike and its journeys in plain words: the agent approves the screens a convention or a standing screen settles, the person the others. The plan writes no product code, so a product with no source yet is spiked like any other, and the archive keeps the spikes with the change. The phase of the spike workstream, `react-framework`, starts with them once the core of its product is closed: it builds each screen from its approved spike against stub controllers and writes the end-to-end test of each journey under `src/<module>/test/e2e/` with [e2e-inc/e2e](https://github.com/e2e-inc/e2e): actions in natural language (`agent.act`, run on Claude Code over ACP, recorded once and replayed from the committed `.e2e/cache`) and deterministic checks, passing against the stubs. In that same phase, with no wait between, `react-framework` replaces its stubs and keeps them passing with the real controllers over in-memory adapters seeded with the spikes' data. There it also writes, for each page, one end-to-end test per operation the page calls (`src/<module>/test/e2e/<page>.failures.e2e.ts`): the in-memory adapters, which live in the integration tests of their module, take the set of operations that fail, the instance module builds it from `globalThis.failingOperations` in mode `e2e` only, and the test sets it with `browser.addInitScript` before the page loads and checks the failure state the screen lists after its journeys. Each HTTP adapter has a contract test of its own that runs it against the real API. `factory gauge run e2e` runs the end-to-end tests, and verify records each in the evidence. Every change that lists screens also carries the product's procedure of topic `local-walk`, whose steps are every action of every page of the app with the result each one leaves; validation reports the change not ready without it, and verify carries it out on the real local app, served in development mode against the local API and the data it already holds, and records the walk in the evidence. A project with `frontend` or `fullstack` declares `e2e@0.22.0`, `@e2e-dev/web@0.15.4` and `@e2e-dev/acp@0.1.0` and runs Node 22.22.3 or later; setup reports what is missing. None of it is React's: a web schema names its spike workstream as `spike` in its definition.

Any other decision better seen or heard than read is decided the same way, in any schema: the plan phase writes its spike under `spikes/` while the question is open, an HTML page by default or an image, audio or video when a page cannot show it, shows it to the person where they decide and takes their notes as the answer. The text that tells the decision, in the plan or in a phase, names it with `@spike:spikes/<file>`, and validation refuses a decision whose spike the change does not hold. A spike with text is read through a reading copy; an image, audio or video is shown as it is.

A plan's tasks are the route the planner leaves the implementer, which may be a smaller model: many and fine, of every kind the change needs (code, tests, a workflow, a linter rule, a setting, a refactor, a deletion), each inside its phase's text after the paragraph that gives its reason. The text says in plain words which tasks go in series and which in parallel. A task names a workstream only when it writes product code in it.

A task names in backticks what it changes and may also name what it follows or reads. Verify proves a ticked task when one path it names changed on the branch, or when every path it names is deleted by the task, ignored by git or outside the repository. A task that may change nothing (a check, a read, a run) ends with `@unchanged` and names in backticks the command that checks it; validation reports the change not ready when such a task names no command, whether the task is ticked or not.

A delta spec removes a requirement with its `### Requirement:` heading alone, its tags on a backticked line above the heading, and the reason it goes belongs in the plan. Validation reports the change not ready while a removed requirement holds any text under its heading (a reason, a migration note, a comment, a scenario or a tag line), with one finding per requirement that names it, because the converter that reads the delta spec refuses such a requirement.

Three guards hold the flow: a write guard lets product code through only for a started change whose schema builds product code and never lets an agent write the harness, a commit guard (`factory commit authorize`) judges every `git commit` and `git push` an agent is about to run, and a completion gate holds a turn that would leave a started change failing the checks of its own schema, and closes each finished phase with a commit. The commit guard lets a file enter the history for the first time only when it has a place: a product, a restricted area, the harness, the agents' skills, rules, instruction files and hooks, the standard files of every project (its manifest, its lockfiles, `AGENTS.md`, `README.md`, `.gitignore`…), a committable area the project declares, or the files an active change's schema declares. It refuses tool scratch output (`.playwright-cli/`, `.impeccable/`, `playwright-report/`, `test-results/`, `blob-report/`, `.fallow/`, `.factory-review.json`) wherever it sits, which setup also keeps in a section of the project's `.gitignore` between `# factory:start` and `# factory:end`, and any file the ignore rules match that was added by force. A push is judged by the same rules over every file the commits no remote-tracking branch holds add. Files the history already holds pass whatever their change, and the person's own commits and pushes, made outside an agent, never pass through the guard. The guard judges each command in the repository it commits in, following its `cd` and `git -C`, by that repository's project and changes, and refuses a command whose repository it cannot tell (a directory given through a variable or a substitution, two repositories in one command, `--git-dir` or `GIT_DIR`) or that it fails to judge. A project declares the places outside its products where agents may add files in `factory.config.ts`, next to its restricted areas: `committableAreas: [{ name: "documentation", paths: ["docs", "CONTRIBUTING.md"] }]`; a committable area never opens a place of scratch output.

The completion gate reads the phase this checkout started and the route of its change. What a checkout started is kept in the factory state, outside the repository, so starting a phase changes no file of the change, and two worktrees that build two phases of one change never conflict. In a project that keeps its changes in GitHub, the issue of a phase carries the label `building` from its start and `closed` once its closing commit is written. When the open tasks of the change belong to phases that wait for another checkout, the gate lets the turn end.

The completion gate holds only the session that ran `stage start`: `stage start` records that session, when the agent exposes one (Claude Code does, as `CLAUDE_CODE_SESSION_ID`), in the hold record under the factory state, outside the repository, and another session that shares the checkout is not held by the change. A stage that records no session holds every session. A builder is judged in the checkout of its phase, wherever the session started: the gate finds it by its agent type among the ones `stage open` recorded for that session. The agent tells the gate what its turn waits on with `factory stage wait <change> --on helper|person`, which records the phase and the first pending task: with a helper building the phase, or with the next task one only the person can take, a main agent whose checks pass may end its turn without being sent back to the pending task. A wait on a helper ends when a helper finishes with the checks passing, or when the phase changes; until then a failing check is reported to the main agent once and does not count toward handing the change to the person. A wait on the person ends when the task it named is ticked, and a failing check is judged as it is with no wait. Once a wait ends, the gate sends the main agent back to the pending work.

## Who decided what

Every decision that outlives a change says who took it: `@by:person` when the person decided it, answering a question or asking for it, `@by:agent` when the agent did alone. It sits on the tag line of each architecture decision, procedure and screen, and as the first line of each requirement a delta spec adds or modifies, always inside a comment that hides it (`<!-- @by:person -->`). Validation reports a change not ready while one lacks it, and archiving keeps it in `openspec/adr`, `openspec/runbooks` and `openspec/specs`. In the text of the plan and its phases, a decision the person took ends with `@by:person`; one with no tag is the agent's.

## Approving a plan

The plan's last open question is always the person's approval, with links to the plan, each delta spec and each spike. Approving records `approved_at` in the plan's front matter, and a change is not ready without it. In that same turn the plan phase runs `factory work-order dispatch <change>`, which hands the change to the implementation.

The approval fixes two things: the scenarios of the delta specs, which are what done means, and the number of changes. How many there are is not known before planning; it is known before building, and it does not move afterwards. Whatever shows up while building answers one question, does it serve an approved scenario?

| What shows up | What happens |
| --- | --- |
| It serves an approved scenario | It is a task or a step of the same change, with no new change and no new approval |
| It serves none | It is a new intention, recorded outside the change where the project keeps its intentions; the work in progress does not wait for it |
| An approved scenario is false or impossible | It goes back to the person, because it alters what they approved |

## An intention with several parts

Before it opens a change or writes an artifact, the plan phase counts the slices of the intention and tells the person the count, naming each slice by what it delivers. A slice is a functionality that can be delivered and used by itself, across the products it needs, and it is what this guide calls a part. One slice is one change and several are several linked changes, also when the person asked for "the plan" of something that holds three.

Validation holds the same line (`change-is-one-slice`). It reports a change not ready when, in one product, its plan has 85 tasks or more or the change holds 9 delta specs or more. A change that names fewer than two products is counted whole. In a change of several, each product is counted by the phases that name it and the delta specs under its folder, and the phases that name no product are counted together. The plan answers in one of two ways: it is split into linked changes, or the sentence that says what the change delivers by itself, above its phases, ends with `@one-slice`. Once the plan is approved the number of changes no longer moves, so only the sentence answers it. The two numbers are the upper fences of 221 archived plans, where the median plan had 17 tasks and 2 delta specs.

When an intention has several parts to resolve, so that it would open more than one change (a bug, a redesign, tests and telemetry), the plan phase opens no change yet. The person takes every decision of every part in one `hash-it-out` session, never one part now and the others in another session, and each decision is written in that session's synthesis as it is taken. Once the person approves the synthesis, the plan phase opens the changes from it, each citing the synthesis in its text, approved with its date and listing the others under `x-linked`, and they are built one after another in the background as `factory work-order dispatch` says. An intention with one part keeps the flow above, and no runner is turned on.

## Where a change is built

`implement.runner` in `factory.config.ts` says where an approved change is built:

```ts
export default {
  implement: { runner: "session" }, // the default: the same session, through the implement skill
};
```

```ts
export default {
  // any shell command: it receives the change's name in place of {change}
  implement: { runner: { command: "ssh build-box 'cd app && git pull && claude -p \"implement {change}\"'" } },
};
```

A command runner takes the change wherever it runs: the plan and specs must reach that place (push them, sync the folder) before the command starts the implementation there.

### The builders and their models

Setup writes, from the installed command, an agent type for each workstream of each product under `.claude/agents/factory-*.md` and the workflow at `.claude/workflows/factory-implement.js`. An agent never edits them: `pnpm exec factory equipment inspect --fix` writes them again. The session in charge starts the workflow and reads one answer, `built` or `stopped`; the builders read their own brief, and nothing of the instructions of the project.

```ts
export default {
  implement: {
    atOnce: 3, // how many builders work at the same time
    models: { "app-domain": "opus", "web/react-framework": "sonnet", default: "sonnet" }, // by workstream, by product and workstream, by seams, phase or step, or for every builder
  },
};
```

With no model named, a builder runs on the model of the session. Whoever orders a build may name others for that build alone, which win: `factory work-order dispatch <change> --models default=sonnet,api/app-domain=opus,3=haiku`. A command runner receives them in place of `{models}`.

In a session with no workflow tool, the skill runs the same round by hand, with the same commands and the same builders.

## How a change is verified

A change is verified when all its checkpoints hold. A checkpoint holds while a commit attests that it passed and nothing it reads changed since. The package ships seven:

| Checkpoint | What it proves | Waits for | Who answers it |
| --- | --- | --- | --- |
| `certificates` | what each phase built still passes its rules and tests, and so does the whole product | nothing | the command |
| `tasks` | each ticked task changed what it names | nothing | the command |
| `scenarios` | each scenario has a test that passes | `certificates` | the command |
| `tests-prove-plan` | those tests would fail if the code were wrong | `scenarios` | finders |
| `code-follows-plan` | the code does what the plan and the specs say, in the cases no test tries too | `certificates` | finders |
| `walk` | the procedures of the plan reach their results on the real app | `certificates` | one walker |
| `audit` | the files the change touched break no row of the rubric | `certificates` | the decision model |

The workflow `factory-verify` runs them in this order:

1. It asks `factory work-order inspect` for the verdict. The command runs what a command can run and says which checkpoints may be inspected now.
2. It starts one finder per family of fault, all at once. A family is a kind of defect, such as two actions at the same time or a test that proves nothing. The command cuts it into questions, one per file, scenario or step, and takes an answer only when it names the line that was read.
3. It asks a family again while its last pass found something new, four passes at most.
4. It gives each finding, and each warning of `audit`, to another agent that tries to refute it. A finding stands unless it is not reproduced, the plan says otherwise or it repeats another.
5. It asks for the verdict again, goes on with what may run then, and returns the last one.

A finding that stands is raised as feedback on the phase that owns its file. After the repair, only the checkpoints that read that file are asked again, and only about what changed and what was found. When a round moves nothing, the workflow stops and says what stayed open. The answers are kept in the checkout, so starting it again goes on from there.

`factory work-order inspect` exits with status 0 when the change is verified, 1 when it is not and 2 when it could not judge it. `implement.models` also takes `finder`, `refuter` and `walker`.

### Checkpoints of your own

A project adds its own under `verification.checkpoints` in `factory.config.ts`. In a project with several products, one product may declare its own in its entry, and its command runs in the folder of that product.

```ts
export default {
  verification: {
    checkpoints: [{ name: "scan", run: "pnpm exec sonar-scanner", reads: ["code"], keys: ["SONAR_TOKEN"] }],
  },
};
```

| Field | What it says | When it is left out |
| --- | --- | --- |
| `name` | its name, in lower-case words joined by dashes, which no other checkpoint has | it is required |
| `run` | the command. It passes with status 0, and otherwise fails with the end of its output | it is required |
| `reads` | what makes it run again when it changes: any of `certificates`, `specs`, `plan`, `procedures`, `tests`, `code`, `changes`, `rubric` and `product` | `product`, every file of the products |
| `waitsFor` | the checkpoints that have to hold before it runs | `certificates` |
| `keys` | the variables of the environment it needs. When one is missing it fails, naming it, and does not start | none |
| `minutes` | how long it may take before it is stopped and fails | 15 |

It counts for the verdict like any other. One badly declared stops validation and verification until you correct it.

## Runs at the same time

Phases may be built at once, so any runs of `factory` may share a checkout. Each one judges only what it was asked, and answers what it would alone.

| What a run touches | How it is kept apart |
| --- | --- |
| The configuration and the reports of the tools it calls | They are only of that run, and are deleted when it ends, passing or failing. What a killed run left is deleted by the next one |
| The records that last: the stage, the evidence, the judgements, the feedback | They are written whole, and those a run adds to are written one run at a time |
| The project, in `gauge make`, `stage start`, `line prepare`, `equipment inspect --fix`, `artifact fetch`, `artifact move`, `work-order take` and `work-order standardize` | These commands go alone: they wait for the checks under way, and later runs wait for them. With `--check`, `gauge make` and `line prepare` only read |
| The end-to-end tool, with its folder and the port each project gives it | One run at a time in the checkout, whatever its product |
| The GitHub issues | One command at a time |

A run that waits says which one it waits for. After half an hour it exits 2, names that run and answers nothing. The checks of any products, kinds, modules and workstreams never wait for each other.

What the tests of the project share is of the project: two runs of integration tests that write the same database, or open the same port, still meet there.

## Where changes live

`artifacts` in `factory.config.ts` says where a change lives, while it is planned and built and once it is archived:

```ts
export default {
  artifacts: { place: "folder" }, // the default: the change's files, committed on its branch
};
```

```ts
export default {
  artifacts: { place: "github" }, // the issues of the repository of the checkout; add repository: "owner/name" for another one
};
```

In GitHub, a change is one issue with two kinds of sub-issue, its phases and its delta specs, side by side:

- The plan's issue holds the plan without its phases, the front matter, `.openspec.yaml` and `feedback.json` folded away, and a link to each file an issue cannot hold, such as a spike. The links to its phases and delta specs stand near the top, right after its opening and before its first section.
- A phase's sub-issue holds that phase with its tasks, and no delta spec.
- A delta spec's sub-issue is titled `Spec: <product>/<module>/<use-case>`, holds that spec alone and names the standing spec it goes to: with a link when the default branch in GitHub has it, or when the change is being archived and its merge takes it there, and otherwise as text that says it is not in GitHub yet. Its path (`specs/<product>/<module>/<use-case>/spec.md`) is what says so; nothing else is needed to place it.
- A link written for the files leads, in the issues, to what it names:

  | What the link names | Where it leads |
  | --- | --- |
  | A delta spec, the plan, or a heading of the plan or of a phase | The issue that holds it |
  | A file of another change (`../<change>/…`) | The issue of that change's plan, once it is published |
  | A file of the repository | That file on the default branch |
  | A spike or another file of the change that GitHub has | That file; a picture the text embeds is shown as an image |
  | One that GitHub does not have yet | Nowhere: it is named, and `artifact publish` says which files to commit and push |
  | Anything else, or a link inside code | It stays as it was written |

  What was written stays in the title of each link, so fetching the change gives it back. A linked change published later gets its link the next time this one is published.
- The issues join back into the files byte for byte. A body over 65,536 characters is refused, naming the phase or the spec to split. A change published by an earlier version, with its delta specs folded inside the phases, is read as it is; publishing it again gives each delta spec its own sub-issue.

The plan's issue is labelled `plan`, `approved` once the plan records `approved_at`, and `building` once an implementer has taken it. It also has one `spec:<product>/<module>` label per module its delta specs touch, to search by: `gh issue list --label spec:api/orders --state all`.

The files under `openspec/changes/<name>/` are then a working copy: setup ignores `plan.md`, `specs/`, `.openspec.yaml` and `feedback.json` there. The spikes are committed on the branch.

Archiving publishes the change a last time, with the label `archived` and the name it was archived under, reads the issues back to check they give its files, consolidates its specs, decisions and procedures, and removes its folder. Only what stands stays in the repository. Each decision, procedure and requirement links the plan that last wrote it, before the comment that hides its tags:

```md
From the plan [2026-12-08-add-orders](https://github.com/acme/shop/issues/46). <!-- @origin:2026-12-08-add-orders @applies:domain @by:person -->
```

In a folder project the archive stays under `openspec/changes/archive/` and the comment stands alone, with no link. A block archived before with its tags in sight keeps them until a change writes it again, and is read the same. A spike must be in a commit before archiving: the plan links it there. When a branch is abandoned after archiving, `factory artifact fetch <number>` writes the files back.

| Command | What it does |
| --- | --- |
| `factory artifact publish <change> [--merged]` | Writes the issues this checkout changed, each phase and each delta spec by itself, and leaves the ones only GitHub changed. It refuses to overwrite one that both changed; `--merged` writes once both versions are merged |
| `factory artifact fetch <change\|number>` | Writes into the files each phase and each delta spec that only GitHub changed. One that both sides changed stays as it is here, and GitHub's version is left beside it to merge |
| `factory work-order take [<change>]` | Takes an approved plan nobody is building, the oldest when none is named, marks it `building` and fetches it |
| `factory artifact move` | Moves the changes already archived in the folder to closed plans, the oldest first, links them from what stands and removes them from the folder |

The completion gate holds a turn that would leave an open change with something GitHub lacks, `work-order dispatch` refuses such a change, and archiving prints the line that closes its issues from the pull request.

The commands call GitHub through `gh`, signed in with access to the repository's issues. Anyone who can read the repository can read its plans: in a public repository they are public.

## Reading the artifacts in your language

The artifacts of `openspec/` stay in English. To read them in another language, set it for the project or for yourself:

```ts
export default { language: "es" }; // factory.config.ts, for everyone in the project
```

```bash
FACTORY_LANGUAGE=es # in your environment or .env, for you alone; it overrides the project's
```

Every artifact the agent then shows you (a plan, a spec, a decision, a runbook, a consolidated spec) is linked as a translated copy kept under the system's temporary folder, never in the project. `factory artifact read <paths…>` says where each copy goes and whether it is stale; a subagent on a small, fast model translates the stale ones, keeping code, names, tags and the specs' keywords in English. Edit the English artifacts through the agent: an edit to a copy is lost.

The plan of a change is read in the pieces its issues have: one copy for what the plan says, one for each phase (`plan.phase-<n>.md`, beside the plan's) and one for each delta spec. The plan's copy lists a link to each of the others right after what the plan says before its first section, as its issue does, so you open a short plan and go from it to the phase or the spec you want. Asked for a plan, `factory artifact read` names them all, and each is stale or fresh on its own: after an edit to one phase, only that phase is translated again. The command cuts the plan where publishing does, never the model that translates: it writes what each piece says, in English, under the same temporary folder (`factory-reading/pieces/`), and each line it prints names that text and, after `->`, the copy that translates it. In what it writes, a link to a heading of another piece leads to that piece's copy, at its top. Each picture the plan embeds is put beside the copies as the change has it at that moment, so it is seen there too. The agent links the plan's copy first and then each other piece, never one file that holds them all. With no language other than English nothing changes: the plan is its file and, in a GitHub project, its issue, with a sub-issue per phase and per delta spec.

The clean core has four kinds of test, one per layer: acceptance and unit for the core, integration for infrastructure and end-to-end for the framework, of a web product and of a server alike. With module packages, the default, each lives in its module: `src/<module>/test/acceptance/`, `src/<module>/test/integration/`, `src/<module>/test/unit/` and `src/<module>/test/e2e/`, and nothing lives in the product's own `test/` folder. In a product whose modules are folders they live at `test/acceptance/<module>/`, `test/integration/<module>/`, `test/unit/<module>/` and `test/e2e/`. Run one with `factory gauge run <acceptance|integration|unit|e2e> [--module <module>]`. A unit test mirrors the domain or application file it proves, imports only the core and its test runner, and belongs to app-domain. What several tests share is a fixture, `<x>.fixture.ts`, in the test root of its kind, in `shared` when several modules use it. In a web product, integration also holds the contract test of each HTTP adapter (`<x>-adapter.test.ts`, named after the adapter `<x>.adapter.ts` it proves, run against the real API) and end-to-end holds the failure tests of each page (`<page>.failures.e2e.ts`). In a backend, end-to-end holds one test per call each entry answers (`<entry>.e2e.ts`): the test imports only the test library and the fixture of its transport, which starts the product once per worker on in-memory infrastructure, so each test makes its own data. Verify runs the end-to-end tests of the product a change builds, whether or not its plan lists screens, and a plan with no screens may carry end-to-end tasks. What can be proved only against the deployed product stays in a `production-walk` procedure, which the agent carries out after the deploy.

When what the agent is about to write has no place or no kind in the schema, or breaks one of its rules, it does not write it somewhere else: a separate agent reviews its reason for leaving the rule, and only if the reason stands it asks you, with what the thing is, the name it proposes and the evidence that the design should change.

The agent keeps nothing about the project, or about how to work in it, in a private memory of its own: a note only it reads leaves the next agent and the next project to make the same mistake. When you correct it, it changes where the mistake came from. What would hold in any project belongs to the package: in a project that installs it, the agent adds a line to the project's list of requests for the package, under a heading of its own in `AGENTS.md`; in the package's own repository, it plans a change. What is a fact of your project goes to its decisions, its procedures or its own instructions, through a change, and a correction of a change that is open goes to that change through the `feedback` skill. Where a private note and the project's rules disagree, the rules win. Nothing checks it: an agent with no memory of its own is asked nothing.

After each task the agent runs `factory module check <module> --workstream <workstream>` for the module it touched. What passed is kept in the checkout, so it may run it as often as it wants.

A phase closes with a commit. When a turn ends, the gate certifies the phase: it runs each part of it that is not proved yet, and once no task is left and everything passes it commits what the checkout holds, through the same commit guard as any commit of an agent, with a message that lists what passed. The phase that joins a product proves the whole of it: its end-to-end tests, the rules that read every module and the checks of the whole product. A later phase starts only when the ones it waits for are closed and what they proved still holds. If something changed since, the start answers `not certified` and names the parts, and `factory stage certify <change>` proves those alone and attests them in a commit with no file.

Git answers whether a proof still holds, by comparing the tree it was made on with the checkout. That is why a branch reaches `main` with its commits intact. Two phases built at once each bring their own commits and never conflict: after the merge, only what the other side reached runs again. `factory line certify` does the same for a product with no change, for instance in CI.

Each session plans and builds its change in a git worktree of its own, on the change's branch, and never switches the branch of a checkout another session may be using. It creates the worktree at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it; in a new worktree it runs `pnpm install` and `pnpm exec factory equipment inspect --fix` first. Once the change is archived and its pull request merged into `main`, it removes the worktree and its branch and pulls `main` in the original checkout.

On your machine, the agent deletes what served one run or one investigation in the turn that stops needing it, even when git ignores it; it asks before it deletes what you gave it, what another session uses or what exists nowhere else.

A command runner starts in the approved checkout. When it launches another session, bind that session to the printed absolute path. In T3, compare the receiving thread’s workspace or worktree with `Approved checkout`. Changing the shell directory leaves the thread binding as it was. For a session runner, use `factory work-order dispatch <change> --session-root <path>` to check the receiving workspace.
