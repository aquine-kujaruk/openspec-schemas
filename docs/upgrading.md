# Upgrading

What each release asks a project to change, newest first. The guide ships inside the command: a project reads it at `node_modules/factory/docs/upgrading.md`, at the version it installed.

## Verification runs in stages

A change is now verified by its checkpoints. Each one proves one thing, waits for others and is attested on its own, by a commit that holds no file. After a repair, only the checkpoints that read what you repaired run again. [How a change is verified](flow.md#how-a-change-is-verified) lists them.

The `verify` skill starts a saved workflow, `factory-verify`. It gives each family of fault to a finder of its own, has another agent try to refute each finding, and walks the procedures of the plan on the real app. Nobody records the result of a walk by hand any more.

| Command | What it does |
| --- | --- |
| `factory work-order inspect <change> [--check] [--json]` | runs the checkpoints a command can run and says whether the change is verified. `--check` runs nothing and writes nothing |
| `factory checkpoint brief <change> <checkpoint> [--family <family>] [--part <number>] [--finding <finding>] [--json]` | gives an inspector the questions of one family that have no answer yet, or whoever judges them the findings it names |
| `factory checkpoint answer <change> <checkpoint> --from <file>` | takes what an inspector hands in, as plain `field: value` lines or as JSON; `--from -` reads the standard input |
| `factory line audit --changed` | reviews against the rubric only the files the branch changed |
| `factory feedback manage <change> take … --phase <n> --finding <finding>@<file>` | makes each finding a task of the phase that owns its file, and leaves ticked the tasks that were done |

`work-order inspect` exits with status 0 only when the change is verified, 1 when it is not, and 2 when it could not judge it, because the change is missing or a checkpoint is badly declared.

This breaks a project until setup writes the new workflow and its agent types. Do this once:

1. Run `pnpm exec factory equipment inspect --fix` and commit what it writes. It reports as `missing` the workflow `factory-verify` and the agent types `factory-finder`, `factory-refuter` and `factory-walker`.
2. In each open change, delete the line `x-verified` from its `.openspec.yaml` and verify the change again. Validation reports it until then (`verdict-left-the-change`). A verdict is no longer written in the change: the commits hold it.
3. Remove `--procedure` from every script that calls `work-order inspect`. The option is gone, and the command exits with status 2 when it gets it. A walk is answered step by step with `checkpoint answer <change> walk --from <file>`.
4. Give every checkout and cloud environment that verifies the key `OPEN_CODE_API_KEY`. The review of the rubric is now the checkpoint `audit`: without the key it fails, and the change is not verified. A warning of that review now counts too, unless another agent refutes it.
5. Merge the branch of a change with its commits intact. A squash or a rebase removes the commits that attest its checkpoints, and they all run again.

You may add checkpoints of your own, each with a command that passes when it exits with status 0:

```ts
verification: {
  checkpoints: [
    {
      name: 'scan',
      run: 'pnpm exec sonar-scanner -Dsonar.qualitygate.wait=true',
      reads: ['code'],
      waitsFor: ['certificates'],
      keys: ['SONAR_TOKEN'],
      minutes: 15,
    },
  ],
},
```

It goes in `factory.config.ts`, which is yours: no agent writes it. When a checkpoint is badly declared, `equipment inspect` reports it as `missing`, validation reports the change as not ready (`checkpoint-is-well-declared`) and `work-order inspect` exits with status 2. The three say what is wrong and what to write, and `--fix` leaves it as it is.

## A test in an ignored path opens to a started change

In a product with module packages, the write guard refused every test outside the declared kinds, even one in a path the product lists under `ignore` in `factory.config.ts`. It now lets an agent write that test, and what supports it, while a change is in implementation: any change, or one of that product when the project declares its products. With no change started it refuses it and sends the agent to the `plan` phase.

It still refuses, with a change started or without one, a test outside the declared kinds in a path the product does read, the harness (`factory.config.ts` and `openspec/specs` among it) and the configuration of a test runner the product does not use, in an ignored path or not.

There is nothing to do.

## The build runs as a workflow

The `implement` skill no longer builds in the session you talk to. It starts a saved workflow, `factory-implement`, that gives each phase a checkout and a builder of its own, and merges each phase once its close is certified. The session in charge reads one answer. Three commands do what an agent did by hand:

| Command | What it does |
| --- | --- |
| `factory stage open <change> [<phase>] [--models <entries>] [--json]` | makes a checkout for each phase that may be built now, installs it, brings the `.env` and starts the phase there. The signatures the phases share are phase 0, and it goes first |
| `factory stage merge <change> <phase> [--json]` | takes a closed and certified phase into the change, its commits as they are, and removes its checkout. It refuses one whose builder raised a question |
| `factory stage drop <change> [<phase>] [--raise <phase>] [--json]` | puts the open checkouts away with their work on their branches, takes to the change what their builders raised, and leaves feedback on a phase |

This breaks a project until setup writes the builders: `equipment inspect` reports them as `missing` and `stage open` refuses. Do this once:

1. Update Claude Code to 2.1.271 or later (`claude update`).
2. Run `pnpm exec factory equipment inspect --fix` and commit what it writes in `.claude/agents` and `.claude/workflows`. Run it again after each update, and after you add a product or change `implement.models`.
3. Remove from the project's own instructions and procedures what tells an agent to cut a worktree for a phase, start it, hand it a brief or merge it. Setup names each as `suspect`.
4. Set `implement.atOnce` in `factory.config.ts` if three builders at once do not fit the machine.
5. Leave `implement.models` out to run every builder on the model of the session, or name others as the table says.
6. A runner of your own keeps working, since it calls the `implement` skill. Write `{models}` in its command to pass on the models an order names.

| Who names the model | Entry | Of what |
| --- | --- | --- |
| the order: `--models` of `work-order dispatch` or `stage open` | the number of a phase, `<product>/<workstream>`, `<workstream>` or `default` | that phase, that workstream or every builder, for this build alone |
| `implement.models` | `<product>/<workstream>` | that workstream of that product |
| `implement.models` | `<workstream>`, `seams`, `phase` or `step` | that kind of builder in every product |
| `implement.models` | `default` | every builder no other entry names |

The first row that names a builder wins. What setup now reports:

| Under | What it finds | With `--fix` |
| --- | --- | --- |
| `the builders`, `the saved workflows` | one that is absent, `missing`; one that differs or that the package no longer ships, `drift` | writes it, or removes it |
| `Claude Code` | a version older than the builders need, `missing` | nothing: update it |
| `phase checkouts` | the checkout of a phase that is merged or whose change is gone, `drift` | puts it away and keeps a branch that holds work |
| your procedures and your rules | one that builds a phase by hand, `suspect` | nothing: adapt it |

A change that was being built when you updated goes on: commit what its checkout holds, merge the worktrees you cut for its phases, run `pnpm exec factory stage certify <change>`, and start the `implement` skill again. It opens only what is still pending.

## Workstreams close with a commit

A phase closes with a commit that the factory writes once its checks pass. The commit says, in its message, what passed and on which tree, and that is all the memory there is: nothing is written in a file of the project. Before it runs a check, the factory asks git whether anything that decides its result changed since the last commit that attests it, and runs it only when something did. Verification reads those same commits.

| Command | What it does |
| --- | --- |
| `factory stage certify <change> [<phase>] [--check] [--json]` | runs what no commit attests yet of a phase, or of every finished phase, and closes each with a commit. The completion gate runs it when a turn ends |
| `factory line certify [--check] [--prove] [--json]` | the same over a whole product, with no change. `--check` runs nothing and exits 1 when something is not proved; `--prove` runs everything and names what a commit attests and does not pass |
| `factory module check <module> [--workstream <id>]` | checks one module while you work. The checkout remembers what passes and no commit is written |

The commit carries these trailers. The commit guard refuses an agent that writes them by hand, or that commits with `--no-verify`.

| Trailer | What it says |
| --- | --- |
| `Factory-Stage` | the change and the phase it closes |
| `Factory-Attests` | one line for each part that passed: the product, the workstream, the module and how many rules and tests |
| `Factory-Rules`, `Factory-Node` | the release of the rules and the major version of Node it ran with |
| `Factory-Tree` | the tree it was proved on. A commit whose tree is another attests nothing |

What was proved goes stale only through what decides it:

| What changed | What runs again |
| --- | --- |
| a file of a workstream in a module | that workstream in that module, whatever imports the file, and what is proved over the whole product |
| a document, the changes or the skills of the agents | nothing |
| the lockfile, `factory.config.ts`, a `tsconfig.json`, the major version of Node or the release of the factory | everything, once |
| the branch is squashed or rebased | everything, once: the commits that attested are gone |

This breaks a project in three ways. The modules no longer hold a `vite.config.ts`, `vite-plus` is no longer asked for, and the end-to-end tests of a framework are part of what its phase closes with, so they run at that close. Do this once:

1. Run `pnpm exec factory equipment inspect --fix`. It removes the `vite.config.ts` an earlier release generated in each module and leaves the ones you wrote. In a shallow clone it also fetches the history, which holds the proofs; a workflow does the same with `fetch-depth: 0`.
2. Remove `vite-plus` from the root `package.json` if nothing else of the project uses it, and delete `node_modules/.vite/task-cache`.
3. In the scripts of the project and in its CI, replace `vp run -r check` by `pnpm exec factory line certify`, with `--product <name>` for each product when there are several.
4. Commit, and run `pnpm exec factory line certify`. The first run checks everything and leaves one commit with no file. Run it again and it runs nothing.
5. From then on merge the branch of a change with a merge commit, never squashed or rebased.

A change that was being built when you updated has phases with every task ticked and no closing commit, and the phases that wait for them do not start. Run `pnpm exec factory stage certify <change>` on its branch: it proves each finished phase in order and closes it with its commit. In GitHub, the issue of a phase is marked `closed` by that commit and no longer by a publication.

A schema of your own says in `workstreams.<id>.tests` which kinds prove a workstream, now also `"e2e"`, and in `acrossModules: true` that the rules of a workstream read every module, so they are proved once for the product.

## Phases wait as data

Which phase waits for which is now worked out by the command. The framework of a product waits for its core, and the last phase waits for every other. A wait the schema cannot know is a line under the heading of the phase. Three commands read it:

| Command | What it gives |
| --- | --- |
| `factory work-order route <change> [--json]` | what each phase waits for, how far it is and which may start now |
| `factory stage brief <change> <phase> [--json]` | all that whoever builds that phase needs, and nothing else of the change |
| `factory stage start <change> [<phase>]` | starts that phase, or says what it waits for; with no number, the one open in this checkout or the first that may start |

This breaks the changes that are open. A drawing made before leaves the framework beside its core, and a change that was being built holds `x-stage` in its `.openspec.yaml`, because the start is now kept outside the change. Validation reports both (`drawing-draws-the-route`, `stage-state-left-the-change`), and no phase starts until they are adapted. The rule `phases-are-built-at-once` is gone. A schema of your own whose framework or last workstream waits for others says so in `workstreams.<id>.dependsOn`.

In each open change:

1. Delete the line `x-stage` from its `.openspec.yaml`.
2. In the drawing of the plan, draw a solid arrow for each wait: from each phase of the core to the framework, and from the framework to the last phase. A chain says the waits it goes through.
3. Link, in the text of each phase that a dotted arrow reaches, the heading that holds the signature it uses.
4. Where a phase waits for one of another product, write under its heading `**Waits for** [Phase <n>: <title>](#phase-<n>-<title>)`.
5. Run `pnpm exec factory work-order validate <change>`, and `pnpm exec factory work-order route <change>` to read the result.
6. In a project that keeps its changes in GitHub, run `pnpm exec factory artifact publish <change>` once from the checkout that holds the change. From then on each phase is published by itself, so two checkouts may publish two phases of one change.
7. Start again the phase that was being built, by its number: `pnpm exec factory stage start <change> <phase>`.

In GitHub, the issue of a phase carries the label `building` while a checkout builds it and `closed` once it is closed. Whoever looks from outside, such as another session or a board, can read them there. When GitHub does not answer, the route says `marks of the issues: unreachable` and goes on with what the checkout knows.

## Interaction state lives in a reducer

In a web product, what is on its way, what failed and what was lost is now decided by a reducer: a pure function, `transition(state, event)`, in a new folder, `framework/reducers`. It returns the next state and the effects it asks for. The store of that reducer only dispatches, a mutation is a plain function that runs one effect and dispatches what happened, and nothing reads the state of a mutation from React Query.

This breaks the usual form of a client. After the update, `factory line check` reports every mutation that is a hook, every controller that imports one or imports anything of React Query, and every query that reads the state of mutations. The rules that report them are `mutation-runs-an-effect`, `mutation-state-lives-in-reducers`, `query-bridges-use-case`, `one-hook-per-file` and `controller-reaches-core-through-queries`; `reducer-is-pure` and `store-only-dispatches` hold the new files. A project with no web product has nothing to do, and neither has a store that holds only what the person does on a page, a query, a view-model, a page or the core.

Adapt the files in one change of the project, one module at a time. The section `## reference` of `framework.examples.md`, in the skill of `react-framework`, pays an invoice this way.

1. For each interaction that writes, write `framework/reducers/<interaction>.reducer.ts`: its events, its effects and `transition`. Move there what the controller decided with effects and flags.
2. Write its store, `framework/stores/<interaction>.store.ts`, which sets what `transition` returns, offers only `dispatch` and exports `run<Interaction>With`.
3. Turn each `use<Name>Mutation` into `<name>Mutation(client)`, with no hook: it runs the use case, invalidates the same keys as before and dispatches the outcome.
4. In the entry, call `run<Interaction>With(<name>Mutation(queryClient))` once, before the first render.
5. In each controller, read what is pending and what failed from that store, and dispatch an event where it called `mutate`.
6. Replace each reader of `useMutationState` or `useIsMutating` with the store of the reducer.
7. Run `pnpm exec factory line check --workstream react-framework` and `pnpm exec factory gauge run e2e`.

## Only Claude

The package installs for Claude Code alone. The installer has no `--agents`, setup writes no section in `AGENTS.md`, and `equipment inspect` reports as `drift`, under «a retired agent», each thing an earlier release left for Codex; it ends with status 1 until none is left. The end-to-end steps of a web product run on Claude Code, through `@agentclientprotocol/claude-agent-acp`: setup reports it as `missing` until the project declares it, and also an `e2e.config.ts` that imports `codex`. What the project wrote itself, in `AGENTS.md`, `.codex` or `.agents/skills`, stays as it is.

1. Install the release as always and run `pnpm exec factory equipment inspect --fix` twice: the first run is still the old command and pins the new one, and the second takes `codex` out of `apm.yml` and the section out of `AGENTS.md`.
2. Run `apm install`, with `--force` when it refuses for lack of a baseline: it removes what it deployed under `.agents/skills` and `.codex`.
3. Run `pnpm exec factory equipment inspect --fix` again: it removes a `.codex/hooks.json` left empty.
4. In the `e2e.config.ts` of each web product, import `claudeCode` in place of `codex`.
5. Add `@agentclientprotocol/claude-agent-acp` to the development dependencies at the version setup names, and remove `@agentclientprotocol/codex-acp`.
6. Run `pnpm exec factory gauge run e2e`: the recorded steps replay, and one that no longer does is recorded again with Claude Code.

A project installed for Codex alone starts with the [installer](../install.sh), because `apm install` refuses a project with no target that takes a language server. It then goes on from step 2.

## The decision model on OpenCode

The model that judges plans and reviews the rubric is now Jev on OpenCode Go, and its key is `OPEN_CODE_API_KEY` (see [The decision model](flow.md#the-decision-model)). A judgement that was not made no longer passes in silence: without the key, with a key the model refuses or with a used-up allowance, `work-order validate` prints `not ready`, and `work-order inspect` prints `not verified` when a schema of the project has a rubric. `equipment inspect` reports the missing key and ends with status 1, so a script of the project that runs it where there is no key has to allow for that.

The limits moved with the model. `review.threshold` is 0.53 by default, where it was 0.85, so a project that sets its own value should remove it or measure it again. The basis of an agent's decision holds from 70 %, where it was 90 %.

1. Get a key of OpenCode Go and write `OPEN_CODE_API_KEY=<key>` in the `.env` of the original checkout. In a cloud environment, add it to its environment variables.
2. Remove `OPENAI_API_KEY` from that `.env`, and `review.keyVariable` and `review.model` from `factory.config.ts` when they name the old provider.
3. Run `pnpm exec factory equipment inspect`: it reports nothing under «the key of the decision model».
4. In each worktree that is open, run `pnpm exec factory equipment inspect --fix`, which copies the `.env`.
5. Validate each open plan again: its kept answers were given by another model, so every judgement is asked once more.

## A phase is read without effort

A new plan comes out in short pieces, and its tags are no longer seen where it is read: each stands in an HTML comment that holds only tags (see [How a change is told](flow.md#how-a-change-is-told)). What is archived from now on hides its tags too, after a link to the plan that wrote it. Validation holds both only for a plan created from 2026-12-28 on.

A project has nothing to do. An open plan created before stays ready as it is, and one that writes its tags in sight is archived into the same decisions, procedures and requirements. What already stands keeps its line until a change writes it again. A script of the project that reads `openspec/adr`, `openspec/runbooks` or `openspec/specs` by a line that starts with `@` has to read the comment too.

## Links of a new spec and of a copy open

Two kinds of link led nowhere, and neither does now. In a project that keeps its changes in GitHub, the issue of a new spec linked the place the spec has once the change is archived: until then it names that place and says it is not in GitHub yet. In a project read in another language, the copy of a phase linked a heading of another phase that was in another file, and the pictures of the plan were not beside the copies: each link now names the file of that copy, and `factory artifact read` puts the pictures there. The files of a change stay as they are.

1. Publish each open change again with `pnpm exec factory artifact publish <change>`. It asks GitHub one more thing, which standing specs the default branch has, with the access it already uses.
2. Read an open plan again with `pnpm exec factory artifact read <plan>`. A copy whose text links another phase is stale once: translate it as always. Pictures copied beside the copies by hand are written over.

## Hidden files are read on every version of Node

`one-test-runner`, `tests-are-of-a-declared-kind` and `fixture-declares-no-test` read the hidden files of a product too. On some versions of Node, 24.13 among them, they found none, so a `.mocharc.json` passed without a look. They now answer the same on every version. A folder whose name starts with a dot is still not read.

1. Run `pnpm exec factory line check`. A project on one of those versions may see a report on a hidden file it did not see before.
2. Do what the report says: remove the configuration of the other test runner, or take the test to the place of its kind.

## The form of a plan is checked

Validation now refuses a plan that is not told in the agreed form: the plan says what changes, and each phase holds the decisions, the procedures and the screens it uses, with its tests first (see [How a change is told](flow.md#how-a-change-is-told), with each rule and what it refuses). Archived plans are not judged. A plan that is open when the project updates may be reported, also one the person already approved: rewriting its form keeps what they approved, as long as no scenario changes.

1. Run `pnpm exec factory work-order validate <change>` on each open change and repair what it names.
2. Move each block under `## Architecture decisions`, `## Procedures` and `## Screens` into the phase that uses it, one heading level down (`#### Decision: …`), with what several phases need in the first of them and the walk in the last. A block ends at the next heading, so give the text after it one of its own.
3. Put the task of each test before the task of what it proves. In a web product, move the contract test of an adapter to the last phase when the same change alters the API it calls.
4. Draw each phase with an arrow to the last one of its product only.
5. Take a picture of each screen's spike, embed it in its block, and commit and push both.
6. In a project whose changes live in GitHub, publish the change again.

With the key of the decision model, the first validation of an open plan asks it two questions for each text of a phase. Its answers are kept, so only what changes is asked again.

## Links of a published change open

A project that keeps its changes in GitHub sees two things change the next time it publishes one. The links to the phases and the delta specs move near the top of the plan. A link written for the files leads to the issue, the file or the plan it names, and a picture a plan embeds is shown in the issue (see `flow.md`, "Where changes live"). A plan may also write a decision, a procedure or a screen inside the phase that uses it, as `#### Decision: <slug> · <title>`: it is read, checked and archived like one written in a section. It ends at the next heading, so give the text after it one of its own.

1. Publish each open change again with `pnpm exec factory artifact publish <change>`. Its files do not change.
2. When it prints `not in GitHub, so named without a link`, commit and push those files, and publish again.
3. A plan with its decisions in sections before the phases is still read. Archived plans are not written again.

## A module is a bounded context

The domain discovery of the plan phase now says what a module of a server is: a bounded context of the domain, a part of the business with its own words. It names three cuts that are not one: by who acts (a person, a role, an agent, a model), by a page or a screen of a client, and by how a part runs. A web product is cut by its families of views, as before. A project only updates the package: nothing is checked and nothing breaks.

1. A server already cut by actors, by pages or by how its parts run is not reported. Rename those modules when a change next touches them, after the discovery agrees their contexts with the person.
2. In a change that crosses a server and a client, the page map cuts the client only. The server gains a module only for a context its own discovery finds.

## Corrections change their origin

The flow instruction now tells an agent to keep nothing about the project, or about how to work in it, in a private memory of its own, and to take each correction to where the mistake came from (see [the flow guide](flow.md)). A project only updates the package: the instruction arrives with it, and nothing is checked.

1. Read what your agents keep privately about the project: their memory files and notes.
2. Take each note to its origin. What would hold in any project is a line in the project's list of requests for the package, under a heading of its own in `AGENTS.md`, outside the part the package writes. What is a fact of the project goes to its decisions, its procedures or its own instructions, through a change. What is about a change that is open goes to that change, through the `feedback` skill.
3. Delete the notes. Ask the person before deleting one that exists nowhere else.

## A change is one slice

The plan phase now counts the slices of an intention before it writes anything, and validation reports a change not ready when, in one product, its plan has 85 tasks or more or the change holds 9 delta specs or more (see [An intention with several parts](flow.md#an-intention-with-several-parts)). A project only updates the package: the rule and the `plan` skill arrive with it, and a change under both numbers is validated as before.

1. Validate each open change after the update: `factory work-order validate <change>`. One that the rule `change-is-one-slice` names is too large for one slice.
2. When its plan is not approved yet, split it into linked changes, each a functionality delivered and used by itself.
3. When its plan is approved, or the change really is one thing, such as a rename across a product, end the sentence of its plan that says what it delivers by itself, above its phases, with `@one-slice`. Nothing else changes in it.

## Plans are read by piece

A person who reads the artifacts in another language now gets the plan of a change in the pieces its issues have: a short copy for what the plan says, one for each phase and one for each delta spec, each linked from the plan's (see [Reading the artifacts in your language](flow.md#reading-the-artifacts-in-your-language)). Before, the whole plan was one translated file. A project only updates the package: the command, the flow instruction and the `plan` skill arrive with it, and a project that reads in English sees no change.

1. `factory artifact read <plan>` prints one line per piece where it printed one, and names the delta specs of the change too. Its first line is still the plan's copy, at the place it had.
2. The first time a plan is shown after the update, its copy is reported stale once: it now translates only what the plan says outside its phases.

## Runs at the same time

Any runs of `factory` at once in one checkout now answer as they would alone. Before, two of them could write the same configuration file, and the tests of one product could pass in the name of another. A project only updates the package.

1. If two runs were started together under an earlier release to prove a change that is still open, run those checks again.
2. A run may now say that it waits for another: a command that writes the project goes alone, and the end-to-end tests of a checkout go one run at a time (see [Runs at the same time](flow.md#runs-at-the-same-time)). After half an hour it exits 2 and names the run it waited for.
3. The files earlier releases left in `node_modules/.cache/factory/` (`vitest.*.config.mjs`, `*.json`) are no longer used, and can be deleted.

## A crossing of any products

A change may cross any number of products, of any kind and platform, and each one that runs is proved by a walk that names it. A change of one product, a project without `products`, a legacy product and every archived change work as they did, so most projects only update the package.

1. In `factory.config.ts`, add `entry: []` to each product that starts nothing, such as one of documents or contracts, if a change will name it beside others. Without it, that change is asked for a walk of it. A server, a web product and an app of any platform declare nothing.
2. In an open change that names several products, write in each `local-walk` procedure the products it proves: `@product:api,web`. The tag is new, and validation reports each product no walk names. It is not needed in a change of one product.
3. In such a change, list a screen of each product that builds one, with its `@page` written from the root of the repository.

See [A change that crosses several products](products.md#a-change-that-crosses-several-products).

## One change for a functionality that crosses products

An intention that crosses several products is one change that builds them all, where it was one linked change per product. `x-product` takes a list, `x-product: [api, web]` (see [A change that crosses several products](products.md#a-change-that-crosses-several-products)). Nothing has to be migrated: a change of one product, a project without `products`, a legacy product and every open or archived change work as they did, linked changes included.

1. Update the package as with any release. `factory.config.ts` does not change.
2. Plan the next intention that crosses products as one change. Finish the linked changes already open as they are.
3. Each product of such a change needs a `local-run` procedure, since verify walks the crossing with all of them served on the local machine. The plan phase writes the ones that are missing.
4. When the project's own instructions tell the agent to open one change per product, remove that sentence.

## In-memory adapters live with the tests

An in-memory adapter is a test double, so it leaves the source: it lives in the integration tests of its module, as the in-memory repositories live in the acceptance ones. `line check` fails on `in-memory-adapter-lives-in-tests` while a file of `infrastructure/adapters` is named `in-memory-*` or declares a class `InMemory…`, and on `integration-adapter-is-an-adapter` when a double is not `InMemory<Name>Adapter implements <Name>AdapterInterface` of its own module. For the module `orders`:

1. Move `src/orders/infrastructure/adapters/in-memory-order.adapter.ts` to `src/orders/test/integration/adapters/in-memory-order.adapter.ts` with `git mv`, and fix its imports. Without module packages it goes to `test/integration/orders/adapters/`.
2. In the file that chooses the adapter (`order.adapter.ts`, or the real adapter when it chooses for itself), import the double from its new place. That is the only import the source may make of the tests, and only a file of `infrastructure/adapters` may make it: when a controller or the entry chose the adapter, move the choice there.
3. When an integration test declares a double inside itself, delete it and import the one of its module.
4. Data that only a double uses goes with it: into the double, or into a fixture of the integration tests (`<x>.fixture.ts`) that the double imports.
5. Run `pnpm exec factory line check`, then the integration and the end-to-end tests.

## Plans say what, phases say how

A plan is written in another way from this release on: the plan says what changes, each phase how one workstream builds its part, and each delta spec stands apart (see `flow.md`, "How a change is told"). In a project whose artifacts live in GitHub, publishing gives each delta spec a sub-issue of its own, beside those of the phases. Nothing already archived changes, and no plan has to be rewritten to be read, archived or fetched.

1. Finish the changes in implementation before updating, or adapt their plans: validation, which `stage start` runs again for each phase, now reports a phase whose tasks name two workstreams and a workstream with two phases (`one-phase-per-workstream`). Move each task to the phase of its workstream, with the verification task of each phase naming that same workstream or none; when a workstream needs two phases because it does two things, split the change.
2. The `**Proves**` line of a phase is no longer asked for. Leave it where it is or remove it: it is read only to generate the tests of a delta spec in the phase that names it.
3. A decision in the text of a plan may carry no tag, and is then the agent's. Architecture decisions, procedures, screens and requirements still say who took them.
4. In a web product, the phase of `react-framework` builds the screens on stubs and replaces them at its end, where it was two phases before.
5. If the project's work has to be seen by a person before it is approved, give each branch a preview at a stable address: the skills now show the person that, and never the address of the machine that builds.

## Nothing passes unjudged

Two things that passed in silence are judged from this release on. Neither asks a project to change its configuration; both may show a project something it did not see before.

**The write guard judges a write in the project its path stands in.** Until now it judged only the checkout the session started in, so a session that started in the main checkout wrote in a worktree with no guard at all, whatever release either one had. Now each file is judged by the nearest folder above it that holds `openspec/` with `factory.config.ts` or an installed factory. When that project installs another release than the one that started, its own factory judges the file; when it installs none, the same one, or one that fails to answer, the factory that started judges it over that project's configuration and its changes in implementation. A refusal for a path outside the session's checkout opens with `In the project at <folder>:`.

1. Install this release in the checkout your sessions start in, the main one, before anything else: the hook runs the factory of that folder, and only a factory from this release on hands the judgment over. A worktree with a newer factory is not protected by its refusals while the main checkout runs an older one.
2. Build a change in its own worktree as before, and start its phases there (`pnpm exec factory stage start <change>`): product code in a worktree is now refused, as in the main checkout, until a change is in implementation in that worktree.
3. Know what the guard cannot see, and leave it to `pnpm exec factory line check`: a file written by a shell command instead of the agent's write tools, what a file holds (the guard reads its path), and a folder it cannot tell is a factory project (one with neither `factory.config.ts` nor an installed factory).

**The rules of names, shape and imports read every source file of the product.** They read files through an import graph that named them from the folder of the `tsconfig.json`, and matched them from the root of the project. So in a project whose `tsconfig.json` is not at its root (one per product, or none) every one of those rules reported nothing in the whole-product check, and a file the `tsconfig.json` leaves out (`"exclude": ["**/*.test.ts"]`) was read by none. The check now reads the graph from the root of the project in every layout, with every TypeScript file of the product's entry, modules root and test roots in it.

1. Run `pnpm exec factory line check --product <product>` for each product. Findings of rules the project already had may appear for the first time; `factory equipment inspect` does not list them as `outdated`, because no rule changed. Fix each one as its message says.
2. When the check reports `import-graph-is-read`, the graph could not be read, or lacks the file it names, and the rules judged nothing: repair the `tsconfig.json` it names, or the file, and run the check again.
3. A `clean-react` product in a folder (`apps/web`) had its entry reported by no rule; `jsx-only-in-ui` now accepts the entry the product configures (`apps/web/src/*.tsx` at the defaults), so nothing changes there.

## No test outside the declared kinds

With module packages (`modulePackages: true`, the default of `clean-backend` and `clean-react`) the kinds of test are a closed list that rules hold: a unit test (`src/<module>/test/unit/**/<x>.test.ts`), an acceptance test (`src/<module>/test/acceptance/<use-case>/<use-case>.feature.steps.ts`, its generated `.feature.test.ts` and `repositories/in-memory-<x>.repository.ts`), an integration test (`src/<module>/test/integration/**/<x>.test.ts` and `adapters/in-memory-<x>.adapter.ts`) and an end-to-end test (`src/<module>/test/e2e/**/<x>.e2e.ts`), each with its fixtures (`<x>.fixture.ts`). Three rules of the `modules` workstream are new, and `factory line check` fails on each:

- `tests-are-of-a-declared-kind` reports every code file that is a test, or supports one, and has the place and the form of none of those kinds. It takes a file for one by the form of its name (`*.test.*`, `*.spec.*`, `*.e2e.*`, `*.cy.*`, `*.fixture.*`, `*.feature.steps.*`), by a folder of its path (`test`, `tests`, `__tests__`, `__mocks__`, `e2e`, `cypress`, `playwright`), by a test library it imports (`vitest`, `node:test`, `e2e`, `jest`, `mocha`, `chai`, `supertest`, `@testing-library/*` and others) or by a test it declares with `describe`, `it` or `test`. It reads the whole project except the ignored paths, the other products, `node_modules`, `openspec` and the folders whose name starts with a dot, so a script under `scripts/` that calls a test library is reported too. It needs no `tsconfig.json`, and it reads the folder, not git: build output kept in a folder with another name than `dist`, `build` or `coverage` goes in `ignore`. A product with `modulePackages: false` is not judged by it.
- `fixture-declares-no-test` reports a fixture, or an in-memory repository of the acceptance tests, that declares a test.
- `one-test-runner` reports, in every product, the configuration of another test runner (`jest.config.*`, `playwright.config.*`, `cypress.config.*`, `.mocharc.*`, `karma.conf.*`, `vitest.workspace.*` and others), a `package.json` that depends on one, and a script that runs `node --test`, `bun test` or `deno test`.

The write guard refuses the same files before they exist, where the path alone gives them away: inside a product with module packages, a file whose name or folder marks it as a test and that is of no kind, and the configuration of another runner. It refuses them whatever change is in implementation.

The reports of those rules, of `no-tests-in-src` and of `tests-live-in-their-module`, and the guard's refusal, end with the same instruction, written for whatever model reads it. For each file one of them reports:

1. Do not move the file and do not rename it to pass.
2. Say what the file was trying to prove and which kind proves it, and write that test in the place and the form of its kind; then delete the file.
3. If no kind proves it, stop: have a separate agent review what took the work outside the design, and ask the person, with the evidence, only if that reason stands. A new kind of test is a change of the schema, never a folder a change adds.
4. Run `pnpm exec factory line check --product <product>`.

## End-to-end tests outside the duplication limit

`duplication-below-threshold` no longer counts a file named `*.e2e.ts`, of a server or of a web product. The fixtures those tests share (`*.fixture.ts`) and every other file count at the same 2 %. Nothing has to change to keep passing. For a server at `apps/api`:

1. If the project folded its end-to-end tests into rows of a table that a helper turns into tests, to pass the limit, write them back whole: one test per call, in the file of its entry (`apps/api/src/<module>/test/e2e/<entry>.e2e.ts`), with its call and its answer inside the test. Keep in a fixture only what several tests share.
2. Check the fixture that starts the server (`apps/api/src/shared/test/e2e/http.fixture.ts`) against the one the skill of `backend-framework` now shows; the one release 5.0.0 showed left processes alive after the run. It starts the product in a process group of its own (`detached: true`) and stops the whole group when the worker ends (`process.kill(-pid, "SIGTERM")`). It gives the product only the variables its command names, never the worker's whole environment. It calls the product until it answers instead of waiting for a line on standard output. It starts nothing at module level, because the test library evaluates a fixture file in the runner too.
3. A call that sets the `host` header goes through `node:http`: Node's `fetch` drops that header.
4. Run `pnpm exec factory gauge run e2e --product api`, then `pnpm exec factory line check --product api`.

## End-to-end tests for a server

The framework of a `clean-backend` product is now proved by end-to-end tests, the same kind a web product has, in place of the local walk release 4.0.0 asked for. `factory gauge run e2e` runs them for a product of any platform, and verify runs the end-to-end tests of the product a change builds whether or not its plan lists screens. A server with no end-to-end test has nothing to run. For a server at `apps/api`:

1. Add `e2e` to the project's development dependencies, at the version `pnpm exec factory gauge run e2e --product api` names when it is missing. A server needs no browser engine and no model.
2. Write `apps/api/e2e.config.ts` with a target that has no engine: `tests: "src/*/test/e2e/**/*.e2e.ts"` and `targets: [{ name: "server", platform: "http" }]`, as a default export that ends in `satisfies E2EConfig`.
3. Write one fixture per transport in `apps/api/src/shared/test/e2e/`, `http.fixture.ts` for HTTP: it starts the product once per worker with the command of the product's `local-run` procedure, on in-memory infrastructure and a free port, and gives the tests the call. The skill of `backend-framework` shows one. When the product has no `local-run` procedure, the change that writes the fixture adds it.
4. Move the local steps of the server's `local-walk` procedure into end-to-end files: each call of an entry, with the answer it gives, becomes a test in `apps/api/src/<module>/test/e2e/<entry>.e2e.ts`. A test makes its own data through the calls the product answers; the tests share their server.
5. An end-to-end test and its fixtures import the test library and fixtures, nothing from the product's source: `e2e-test-knows-only-the-call` reports a relative import that leaves the end-to-end roots.
6. Keep in a procedure only what can run only against the deployed product, as `@purpose:operate @topic:production-walk @env:prod`, and remove the `local-walk` procedure of the server (`@removes`) or change it into that one (`@replaces`).
7. Run `pnpm exec factory gauge run e2e --product api`, then `pnpm exec factory line check --product api`.

In a web product nothing moves. A plan with no screens may now carry tasks of `react-framework` whose every target is an end-to-end file, folder or command (`src/desk/test/e2e/morning.e2e.ts`, `e2e.config.ts`, `pnpm exec factory gauge run e2e`); a task that builds a page still needs its screen.

## Tests inside their module

With module packages (`modulePackages: true`, the default of `clean-backend` and `clean-react`) nothing about a product's tests is global any more. The end-to-end root (`e2e`) is read inside each module like the other three, `src/<module>/test/e2e` by default, and no file may stay in the product's own `test/` folder: `tests-live-in-their-module` reports each one. A product with `modulePackages: false` has nothing to do. For a web product at `apps/web` and a backend at `apps/api`:

1. Move each module's end-to-end tests: `git mv apps/web/test/e2e/<module> apps/web/src/<module>/test/e2e`.
2. Move the helpers several modules share to `shared`, named as fixtures: `apps/web/test/e2e/journey.ts` becomes `apps/web/src/shared/test/e2e/journey.fixture.ts`. Update the imports.
3. In `apps/web/e2e.config.ts`, set `tests` to `src/*/test/e2e/**/*.e2e.ts`. The configuration, `.e2e` and the command that starts the app stay where they are. Record the cache again if the tool no longer finds a test's entry under its new path.
4. Move every other file of the product's `test/` folder to the root of its kind inside a module: a contract test to `src/<module>/test/integration/<x>-adapter.test.ts`, a support file to `<x>.fixture.ts` in the root of the tests that use it, in `shared` when several modules do. A module's tests import the fixtures of `shared`, never another module's.
5. Delete what the schema gives no kind. A test of a route composed in-process becomes an end-to-end test of the served product: see [End-to-end tests for a server](#end-to-end-tests-for-a-server), which replaces the local walk this release first asked of a backend.
6. When `factory.config.ts` sets `e2e`, it is read inside each module too; write it with `{module}` to place it yourself, as in `e2e: "journeys/{module}"`.
7. Run `pnpm exec factory line check --product <name>` for each product and `pnpm exec factory gauge run e2e --product web`; `--module <module>` runs one module's end-to-end tests. Inside a module the end-to-end tests are type-checked and read by the rules of the modules root (`code-breathes`, `identifiers-are-words`, `no-harness-escapes`) like its other tests.

## The archive in GitHub

In a project with `artifacts: { place: "github" }`, archiving now leaves the change in GitHub and removes its folder. The changes archived before stay under `openspec/changes/archive/` until you move them:

1. Sign `gh` in with access to the repository's issues and start from a clean tree on a branch of its own.
2. Run `pnpm exec factory artifact move`. It writes each archived change as a closed plan, links it from the specs, decisions and procedures it last wrote, and removes it from the folder. When GitHub limits the requests it waits and goes on.
3. It prints each change it left with the reason. Solve it and run the command again: it goes on with what is left and repeats no plan.
4. Run `pnpm exec factory line check`, then commit the removed folder with the links.

A plan published before its issues were marked is not recognized, and the command writes a new one.

## Open changes in GitHub

Open changes stay in the folder unless a project says otherwise. To move a project that has open changes to GitHub:

1. In `factory.config.ts`, set `artifacts: { place: "github" }`.
2. Run setup with repair, `pnpm exec factory equipment inspect --fix`: it adds the working copy to the ignore section of `.gitignore`.
3. In each checkout that holds an open change, publish it: `pnpm exec factory artifact publish <change>`.
4. Remove its files from git's index, keeping them on disk: `git rm --cached -r openspec/changes/<change>/plan.md openspec/changes/<change>/specs openspec/changes/<change>/.openspec.yaml`, plus `feedback.json` when it has one. Commit that with the configuration.

## End-to-end tests inside the product

This step came first: it moved the end-to-end folder into the web product. A product with module packages then moves it again, into its modules, as [Tests inside their module](#tests-inside-their-module) says.

In a project with `products`, the end-to-end root (`e2e`, `test/e2e` by default) is now read inside the web product's folder, like its other roots. A project with one product at the repository root has nothing to do. For a web product at `apps/web`:

1. Move the tests with their helpers, and the configuration: `git mv test/e2e apps/web/test/e2e` and `git mv e2e.config.ts apps/web/e2e.config.ts`.
2. In `e2e.config.ts`, write every path from its new folder. `tests` stays `test/e2e/**/*.e2e.ts`. Remove `output` and `cache.dir` when they named `apps/web/.e2e`, which is now the default. Start the app from the product's folder: `pnpm dev`, not `pnpm --dir apps/web dev`.
3. When the recorded cache was at the repository root, move it: `git mv .e2e/cache apps/web/.e2e/cache`. Set `projectId` to the value the cache was recorded with.
4. When `factory.config.ts` sets `e2e`, write it from the product's folder.
5. Run `pnpm exec factory line check --product web` and `pnpm exec factory gauge run e2e --product web`. Until the folder moves, `no-unused-files` reports each test left at the repository root.

## One backend schema

`clean-backend`, formerly the name of `clean-cli`, now covers HTTP, CLI, MCP and Lambda backends.

In `factory.config.ts`, replace `schema: "clean-cli"` with `schema: "clean-backend", transports: ["cli"]`. For `clean-lambda`, use `schema: "clean-backend", transports: ["lambda"]`. Update references to the schema in OpenSpec configuration and active work orders.

In active plans, rename `cli-framework` and `lambda-framework` to `backend-framework`. Rename `router/lambda-routing.ts` to `router/lambda.ts` and update its imports.

For a larger migration, follow the Strangler Fig procedure introduced by the legacy-products change so you can move one context at a time.

## Module packages

`clean-backend` and `clean-react` enable `modulePackages` by default. Existing products with folder modules can set `modulePackages: false` in `factory.config.ts`. To migrate, move the unit, integration and acceptance tests into each module’s `test/<kind>/` folder, run `factory line prepare`, then run `pnpm install` at the workspace root.

## CLI and framework names

When upgrading to a release with `clean-lambda`, change `clean-backend` to `clean-cli` in `factory.config.ts`, `openspec/config.yaml` and the metadata of any active work order using that schema. In active plans and workstream configurations, rename `controllers` to `cli-framework` and `react` to `react-framework` where they name workstreams. Update scripts and hooks to use the noun-verb commands listed by `pnpm exec factory help`.

## Rules that change with an update

From 0.18, every passing `pnpm exec factory line check` records in `.factory-rules.json`, at the product's root, the rules it passed: each rule and rubric row with a hash of its definition and its cases. Commit it. After an update, `pnpm exec factory equipment inspect` compares the installed rules with that record and reports as `outdated` each added or changed rule the code breaks, with its files, and as a `note` each one the code keeps and each one that left. `pnpm exec factory standard compare` prints the same comparison. The `plan` skill offers a change named `adapt-to-rules-<version>` that adapts the code; once `factory line check` passes, the record moves to the new rules and `factory equipment inspect` stops reporting them. A project with no record yet is judged against every rule once.

## Type checks

`pnpm exec factory line check` and verify now run `no-type-errors` over each `clean-backend` and `clean-react` product, with the project's own TypeScript: the `typescript` the setup already asks for. The check covers the files the product reaches (its entries, modules, and acceptance, unit and integration tests) and fails naming each file with a type error. A `clean-backend` product types Node and the ES2024 library, with no DOM; a `clean-react` product also types the DOM, JSX and Vite's client (`vite/client`).

A product's own `tsconfig.json`, in its folder or at the repository root, overrides the schema's options: set `lib`, `types` or any stricter option there. A project that declares `@types/node` or `vite` at another version needs nothing more.

Setup asks a backend or fullstack project to declare `@types/node`, because the backend options read it: `pnpm exec factory equipment inspect` reports it as missing with the version it suggests, at any version the project declares.

Because `no-type-errors` is a rule added by the release, the project meets it as a changed rule: `pnpm exec factory equipment inspect` reports it as `outdated` when the code has type errors, and the `plan` skill offers `adapt-to-rules-<version>` to adapt the code.

## Migrating an app the Strangler Fig way

1. Rename the old app's folder to `apps/<app>-legacy`. In `factory.config.ts`, set its entry to `"<app>-legacy": { root: "apps/<app>-legacy", legacy: true }`.
2. Declare the new app at `apps/<app>` with its new schema.
3. Plan changes for the new app context by context. Copy the tests and code you need from the legacy app and adapt them to the new schema.
4. Confirm the new app runs and passes `pnpm exec factory line check --product <app>`.
5. Delete the legacy folder and its entry when the migration ends, or keep both while the old app still serves production.

To fix the old app during the migration, plan a change that names the legacy product as `x-product` and uses a schema that builds no product code.

## From 0.3 to 0.4

The workstream `clean-architecture` is now called `modules`; it owns the same rules and the entry. A plan written before 0.4 whose tasks name `clean-architecture` is reported not ready: rename those tasks to `modules`. A project's `factory.config.ts` that sets a topology under `workstreams` renames the key the same way. A configuration can now name its platform, `platform: "web"` or `platform: "node"`.
