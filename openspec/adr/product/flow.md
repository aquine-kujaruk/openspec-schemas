# flow

### Decision: probe-while-planning · Every access a change needs is probed before it is ready

[@origin:2026-11-16-probe-resources-while-planning](https://github.com/aquine-kujaruk/openspec-schemas/issues/112) @applies:phases,schemas,toolkit @enforced:procedure-probed,doctor

The plan phase SHALL smoke-test, with a minimal authenticated read under the agent's real permissions, every access the change will use, and SHALL write each as a procedure of purpose `access` carrying `@probed`. What a probe lacks (a key, an authentication scheme, a permission, approval to read `prod`) SHALL be an open question, which the person MAY answer by declining it: the procedure is then written with `@probed:declined` and the change MAY be ready. A change SHALL NOT be ready while an access procedure it adds or changes carries no `@probed`. Verify SHALL NOT fail a change on a declined access it was given no outcome for. `factory equipment inspect` SHALL note a key a consolidated access procedure names in `@keys` and the environment lacks.

**Why** The person approves a plan to stop being interrupted; what most often interrupts the implementation is a missing key, an unclear authentication or a refused command. Finding them while planning, and writing the runbook, means the next change does not ask again.

### Decision: spike-while-planning · A web change is spiked as throwaway HTML while planning and tested end to end while implementing

[@origin:2026-11-21-one-react-workstream](https://github.com/aquine-kujaruk/openspec-schemas/issues/170) @applies:phases,schemas,toolkit @enforced:screen-approved @by:person

A schema whose platform is `web` SHALL declare a spike workstream. The plan of a change that touches what a user sees SHALL spike its screens as self-contained HTML files under the change's `spikes/` folder, SHALL get each screen approved by whoever can decide it (`@approved`), and SHALL write the journeys through it in plain words; it SHALL NOT write the product's code. The spike workstream SHALL build those screens first, from the approved spikes and against stub controllers, and SHALL write the end-to-end tests of their journeys. When it later replaces its stubs with the real controllers over the core, the same tests SHALL keep passing, the doubles sitting at the adapters.

**Why** The person saw the screens only at the end of the implementation, when changing them is expensive. Building the spike in the product asked the planner for a product that may not exist yet, with its framework and tools installed and a way to run it, and opened the product to a change not yet approved. A throwaway page costs an agent little; a plan coupled to the product costs a lot.

### Decision: phases-in-one-run · A started implementation builds every pending phase in one run

[@origin:2026-12-25-plans-tell-the-change](https://github.com/aquine-kujaruk/openspec-schemas/issues/395) @applies:phases @enforced:implement-skill,completion-gate @by:person

The main agent SHALL start in the checkout of the approved plan, write the signatures its phases share, build its pending phases and continue through verification, without asking between phases. Phases of different workstreams MAY be built at the same time, each by a helper; each is closed by its verification task, in the plan's order, and the one that joins them starts last. On an attempted stop, a passing phase with pending work SHALL return the next action, unless the main agent declared with `factory stage wait` that the phase waits on a helper building it or on the person. Feedback, a check that repeatedly fails, input only the person can give and a phase a helper is building remain valid stops. The completion gate SHALL hold only the session that started the stage, when the stage records one.

**Why** The person already approved the ordered work. The recorded incident required a further prompt after a passing phase. A main agent that hands a phase to a helper, or waits on the person, was re-prompted on every turn while the work was in hand, and a session was held by another session's change in the same checkout (mau, 2026-12-03 and 2026-12-04).

### Decision: decisions-name-who-took-them · Every decision a change writes says whether the person or the agent took it

[@origin:2026-12-25-plans-tell-the-change](https://github.com/aquine-kujaruk/openspec-schemas/issues/395) @applies:schemas,phases,toolkit @enforced:decision-authored @by:person

Every decision that outlives a change SHALL carry `@by:person` or `@by:agent`: each architecture decision, procedure and screen, and each requirement a delta spec adds or modifies. Validation SHALL report a change not ready while one lacks it, and archiving SHALL keep it in what it consolidates. In the text of a plan and its phases, a decision the person took SHALL end with `@by:person`; one with no tag is the agent's.

**Why** The person wants to audit later which decisions were theirs and which the agent's, inside the plan and the specs themselves. In prose, marking only theirs says the same and lets the text be read.

### Decision: approve-then-implement · The person's approval is the plan's last question and starts the implementation where the project says

[@origin:2026-11-17-approve-then-implement](https://github.com/aquine-kujaruk/openspec-schemas/issues/119) @applies:phases,schemas,toolkit @enforced:plan-approved,handoff-spec @by:person

The plan SHALL end with the person's approval as its last open question, shown with links to the change's artifacts themselves. A change SHALL NOT be ready until its plan records that approval. Once approved, the change SHALL be handed in the same turn to the implementation the project configures: the same session by default, or a command the project names.

**Why** The person wants planning and implementing to read as one flow: approving should be one more answer, not a stop that waits for another run; and the person reads the plan itself, not a summary of it.

### Decision: read-in-your-language · Artifacts are shown in the person's language and kept in English

[@origin:2026-11-17-approve-then-implement](https://github.com/aquine-kujaruk/openspec-schemas/issues/119) @applies:phases,toolkit @enforced:reading-spec @by:person

The artifacts of `openspec/` SHALL stay in English in the repository. When a language other than English is configured, by the project or by the person's environment, every artifact the agent shows the person SHALL be shown as a copy translated into that language, kept under the system's temporary folder and never in the repository, translated by a small, fast model, with code, identifiers, names, tags and the specs' keywords left in English.

**Why** The person reviews plans and specs in their own language, while the specs stay convertible and shared in one language.

### Decision: archive-is-history · Consolidated artifacts are the reference; archived changes are context

[@origin:2026-11-29-the-archive-is-history](https://github.com/aquine-kujaruk/openspec-schemas/issues/230) @applies:flow @enforced:plan-skill,write-guard @by:person

Planning and exploration SHALL take as reference only the consolidated specs, decisions and procedures. Archived changes SHALL be immutable and read only for context. Between two archived changes that disagree on something never consolidated, the newer SHALL win. A change that disagrees with something consolidated SHALL modify it.

**Why** Citing archived plans as rules lets history that was never consolidated steer new work, and hides where the standard really stands (the person, 2026-11-29).

### Decision: decisions-are-multimodal · A decision better seen than read is decided on its spike

[@origin:2026-11-30-decisions-are-multimodal](https://github.com/aquine-kujaruk/openspec-schemas/issues/247) @applies:phases,schemas @enforced:decision-spike-held,plan-skill @by:person

A decision of any schema's change MAY be written as a spike: a file under the change's `spikes/` folder a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision. The plan phase SHALL make it while the question is open, SHALL show it to the person where they decide, SHALL take their notes on it as their answer, and SHALL name it on the decision it settles with `@spike:spikes/<file>`. A spike SHALL NOT be written after the decision it shows was taken. A spike that holds text SHALL be read through a reading copy; one that holds none SHALL be shown as it is.

**Why** In `mau`, the person approved a synthesis whose spike was written afterwards, so they never saw it on the page and could not correct it. A sound, a motion or a layout cannot be judged from text that describes it.

### Decision: artifacts-are-declared · A change holds only the files its schema declares

[@origin:2026-12-01-artifacts-are-declared](https://github.com/aquine-kujaruk/openspec-schemas/issues/272) @applies:schemas,phases,factory @enforced:authorize-write,change-holds-declared-files,openspec-adapter @by:person

Every file a change folder holds SHALL be declared by the change's schema, as an artifact or as a record a phase writes, with its path and the phase that writes it. An agent SHALL NOT write, and the factory SHALL NOT write, any other file into a change. When something has no declared place, whoever needs to keep it SHALL stop and ask the person where it belongs. Validation SHALL report an open change that holds an undeclared file.

**Why** `gate.json` and `judgements.json` entered every change without a plan, and nobody could tell what they were for or what shape to expect. Hiding them would repeat the move that let them in.

### Decision: tasks-are-the-route · A plan's tasks are the implementer's route, written where their context is

[@origin:2026-12-25-plans-tell-the-change](https://github.com/aquine-kujaruk/openspec-schemas/issues/395) @applies:schemas,phases @enforced:plan-instruction,task-is-one-step @by:person

A plan's tasks SHALL be the route the planner leaves the implementer: one step per file, object, setting or command, of every kind the change needs, whether or not a test covers it. Each task SHALL sit in its phase's text right where the explanation reaches it, after the context and the decision behind it, and the text SHALL say in plain words which tasks go in series and which may go in parallel. A task with no context near it, or more than four in a row, means context is missing. A task SHALL name a workstream only when it writes product code inside that workstream.

**Why** Plans gathered few tasks in a block at the end of each phase, mostly tests, and the implementer had to rebuild the route the planner already knew.

### Decision: migrations-are-asked · How a product migrates is the person's decision

[@origin:2026-12-01-legacy-products](https://github.com/aquine-kujaruk/openspec-schemas/issues/287) @applies:phases,schemas @enforced:question-policy @by:person

When a change moves a product to a schema, or a schema version, that breaks much of its code, the plan SHALL ask the person whether to adapt the product in place or to rebuild it beside a legacy product, and, when the migration ends, whether the legacy product is deleted or kept.

**Why** A rewrite is high risk: it decides what runs in production while it lasts, and only the person knows whether the old app must stay.

### Decision: change-in-own-worktree · Each session works its change in a worktree of its own

[@origin:2026-12-11-worktree-outside-the-projects](https://github.com/aquine-kujaruk/openspec-schemas/issues/353) @applies:phases,schemas @enforced:flow-instruction @by:person

An agent session SHALL plan and build each change in a git worktree of its own, on that change's branch, and SHALL work only there. It SHALL NOT switch the branch of a checkout another session may be using. When the checkout it started in is not on its change's branch, it SHALL create a worktree instead, at `~/.worktrees/<repo>/<branch>`, never beside the original checkout or inside it. In a new worktree it SHALL run `pnpm install` and `pnpm exec factory equipment inspect --fix` before anything else. Once the change is archived and its pull request merged into `main`, it SHALL remove the worktree and its branch (`git worktree remove`, `git branch -d`, `git worktree prune`) and run `git pull --ff-only` in the original checkout.

**Why** Sessions that shared one checkout switched each other's branch, left uncommitted changes in each other's way, orphaned a plan, and were held by each other's completion gate (mau, 2026-12-04). Worktrees with no set place and no end piled up as sibling folders of the projects: 12 of them on 2026-12-11, ten already merged.

### Decision: web-proves-each-workstream-apart · Each workstream of a web change proves itself before verify joins them

[@origin:2026-12-06-clean-react-pages](https://github.com/aquine-kujaruk/openspec-schemas/issues/329) @applies:schemas,phases @enforced:screens-walked,contract-test-targets-adapter,verify-skill @by:person

In a web change, `react-framework` SHALL test every page in each of its failure states over the in-memory adapters, with each operation switchable to fail by the end-to-end test. `adapters` SHALL test every HTTP adapter against the real API, composed in-process when the repository holds it. The core SHALL keep its acceptance tests. Before delivery, verify SHALL walk every action of the app in the real local app, against the local API and the data it already holds.

**Why** Stubs and in-memory adapters passed while the real app failed: the joins between the screens, the adapters and the API were proven by nothing until someone opened the app.

### Decision: changes-live-where-configured · Changes live where the project says, open and archived

[@origin:2026-12-25-specs-are-their-own-issues](https://github.com/aquine-kujaruk/openspec-schemas/issues/391) @applies:factory,phases @enforced:publish-artifacts-acceptance,fetch-artifacts-acceptance,standardize-work-order-acceptance,move-archive-acceptance,completion-gate @by:person

A change SHALL live, open and archived, in the place its project configures: the local folder, or GitHub as one issue per plan whose sub-issues are its phases and its delta specs, each on its own. The plan's issue SHALL link every one of them. In GitHub, the files under `openspec/changes/` SHALL be a working copy that publishes to the issues, is rebuilt from them without loss and leaves the repository when the change is archived. What stands (specs, decisions, procedures) SHALL live in the repository, and each block SHALL link the plan that last wrote it. The path of a delta spec SHALL say which standing spec it goes to; a label SHALL only help to find it.

**Why** A plan is the handoff of what is being decided. The person reads it, and the implementer takes it, wherever each of them is, without the checkout where it was written. A spec says what the product guarantees and a phase says how a part is built, so neither holds the other. Once archived it is history: kept beside what stands, it buries the standard in old text.

### Decision: decisions-enter-the-plan-as-taken · A decision enters the plan the moment it is taken

[@origin:2026-12-08-multi-part-intentions-in-one-session](https://github.com/aquine-kujaruk/openspec-schemas/issues/347) @applies:phases @enforced:plan-skill,completion-gate @by:person

A phase SHALL write each decision in the change's artifacts in the step that receives it, before asking or showing anything else, whatever the channel it came through and wherever the artifacts live. It SHALL NOT gather decisions to write them at the end. When an intention has several parts, the plan phase SHALL decide all of them with the person in one design session before it opens any change, SHALL write each decision in that session's synthesis the moment it is taken, and SHALL then open the changes from the synthesis, each linking it and the others.

**Why** An artifact is the handoff of what is being decided in real time. Gathered decisions are lost when a session ends, and nobody else can start from them meanwhile. The parts of one intention decide each other: planning one first fixes choices the others had to weigh, and leaving the rest for another session loses what the first one settled.

### Decision: nothing-temporary-is-left · What serves one run is deleted when that run ends

[@origin:2026-12-24-leftovers-are-deleted](https://github.com/aquine-kujaruk/openspec-schemas/issues/362) @applies:phases,schemas @enforced:flow-instruction @by:person

On a person's machine, an agent session SHALL delete whatever it created for one run or one investigation, in the turn that stops needing it and also when the run fails: caches, build output, reports, screenshots, logs, downloads, throwaway databases, programs it started and folders under the system's temporary folder. A file that git ignores is still left behind. With the worktree of a merged change it SHALL delete what `factory` kept for that change under the temporary folder. It SHALL ask before it deletes what a person provided, what another session uses or what exists nowhere else. A check or a command of the package SHALL delete the temporary folders it creates, except the ones it hands to the agent.

**Why** What git ignores is invisible to a review, so it piles up on the person's machine: caches, screenshots and test folders that served once.

### Decision: plan-says-what-phase-says-how · A plan says what changes and a phase says how one workstream builds it

[@origin:2026-12-26-plan-form-is-checked](https://github.com/aquine-kujaruk/openspec-schemas/issues/478) @applies:schemas,phases @enforced:one-phase-per-workstream,phase-holds-its-blocks,plan-says-only-what,test-comes-first,phases-are-built-at-once @by:person

A plan SHALL say what changes, why, what each phase does, how the phases join and when the change is done. A phase SHALL say how one part is built, with the context, the decisions, the procedures, the screens and what was found beside the task that uses each, and never in a list. A delta spec SHALL say what the product guarantees, and no phase SHALL hold it. A change SHALL have one phase per workstream it touches, counted apart in each product it builds. While planning, two phases of one workstream are two changes; once the plan is approved, they are one phase, because the number of changes no longer moves. The phases SHALL be built in parallel, in memory, over signatures written first, each starting from its tests, and the last one SHALL join them. Validation SHALL refuse a plan that breaks this form.

**Why** The person, 2026-12-25: a plan was a list of decisions followed by one phase with everything in it, so neither who approves it nor who builds it could follow it. The person, 2026-12-26: an instruction nobody checks was not followed by the next plan.

### Decision: nothing-waits-with-a-machine-on · What needs the person never waits on a running machine

[@origin:2026-12-25-plans-tell-the-change](https://github.com/aquine-kujaruk/openspec-schemas/issues/395) @applies:phases @enforced:plan-skill,implement-skill @by:person

Whatever needs the person SHALL be asked while planning. A permission SHALL be given once, outside the machine, with its secret in the store of the environment and never in an issue; the probe made with it, its command, its real answer and its date, SHALL be left in the phase that uses it, and SHALL be what the implementation builds against. A judgement SHALL be made over something that outlives the machine: a spike, a screenshot, a video, or the preview of the branch at a stable address. A live interaction SHALL happen while planning, with the person present. What comes up later SHALL become a question in the issue of the phase that needs it; that phase waits, the others go on, and the session ends when none is left.

**Why** The person, 2026-12-25: planning and implementing may run on different machines, at hours when nobody is there. A tunnel to a sandbox dies with it and changes its address, which also breaks a sign-in that has to come back to it.

### Decision: approval-fixes-scenarios-and-cut · The approval fixes the scenarios and the number of changes

[@origin:2026-12-25-one-change-crosses-products](https://github.com/aquine-kujaruk/openspec-schemas/issues/411) @applies:phases,schemas @enforced:plan-skill,implement-skill,feedback-skill @by:person

The person's approval SHALL fix the scenarios, which are what done means, and the cut, which is how many changes there are. What shows up while building SHALL be judged by one question, whether it serves an approved scenario. When it does, it SHALL be a task or a step of the same change, with no new change and no new approval. When it does not, it SHALL be a new intention, recorded outside the change where the project keeps them, and the work SHALL NOT wait for it. An approved scenario that turns out false or impossible SHALL go back to the person, and it is the only one of these that stops the work.

**Why** The person, 2026-12-25: how many changes there are cannot be known before planning, but it has to be known before building and not move afterwards.

### Decision: crossing-is-walked · Every product of a change that runs is proved by a walk on the real local ones

[@origin:2026-12-25-crossings-of-any-products](https://github.com/aquine-kujaruk/openspec-schemas/issues/427) @applies:phases,schemas @enforced:crossing-walked,verify @by:person

When two or more of the products a change names run, each of them SHALL be proved by a procedure of topic `local-walk` that runs in `local` and names it in `@product`. One walk or several MAY do it. Whether a product runs SHALL NOT depend on its schema or its platform: it runs unless its `entry` is empty. The steps SHALL carry out every approved scenario that crosses, from what starts it to what it leaves in the last product, over what really joins the products, with each one served by its `local-run` in development mode and none replaced by a double. When an effect does not come at once, the walk SHALL wait for it and SHALL say where it is seen. The change SHALL NOT be verified while one of its walks was not carried out or failed. The checks of each product alone SHALL NOT stand for them.

**Why** The person, 2026-12-25: done means the scenarios pass from start to end, and the package has to work however many products a project has and of whatever kind. A walk that does not say what it proves lets a product through that nobody tried.

### Decision: asks-in-the-persons-words · The agent asks in the person's words and closes what it opens

[@origin:2026-12-26-ask-and-close-plainly](https://github.com/aquine-kujaruk/openspec-schemas/issues/463) @applies:phases,schemas @enforced:question-policy,plan-skill,flow-instruction @by:person

A question for the person SHALL read as what they will see or get, and SHALL NOT name a change, a slug, a folder or the order of the build; sequencing and naming SHALL be the agent's. The agent SHALL list the person's doubts and resolve each, and SHALL NOT use an earlier agreement as a premise against what they want now. Closing a design, it SHALL state each rule as a fact with its evidence and prior art, SHALL measure a doubtful rule first, and SHALL say where the person's idea fails. For each failure of its own proposal it SHALL give the rule that closes it, and SHALL leave open only what is unverified. An approved change SHALL go on to its result without a question between phases.

**Why** The person, between 2026-11-27 and 2026-12-25: a question in the agent's own words forces a pick that is not an answer, an agreement quoted back hides what they mean, agreement by reflex leaves a design open, and a list of risks hands the design back to them.

### Decision: corrections-change-their-origin · A correction changes where the mistake came from

[@origin:2026-12-26-corrections-change-the-origin](https://github.com/aquine-kujaruk/openspec-schemas/issues/460) @applies:phases @enforced:flow-instruction @by:person

An agent SHALL keep nothing about a project, or about how to work in it, in a private memory of its own. A correction from the person SHALL change its origin: the package, when it would hold in any project, as a line in the project's list of requests for the package or, in the package's repository, as a change; and the project's decisions, procedures or instructions, when it is a fact of that project. Where a private note and the project's rules disagree, the rules SHALL win.

**Why** The person, 2026-12-26: a correction kept in one agent's memory leaves every other project to go through the same pain, and that day two such notes overrode what the skills say.

### Decision: change-is-one-slice · A change is one slice, counted before it is planned

[@origin:2026-12-26-slices-are-counted](https://github.com/aquine-kujaruk/openspec-schemas/issues/456) @applies:phases,schemas @enforced:plan-skill,change-is-one-slice @by:person

A change SHALL be one slice: a functionality that can be delivered and used by itself, across the products it needs. The plan phase SHALL count the slices of an intention before it writes anything and SHALL tell the person the count. Several slices SHALL be several linked changes, also when the person asked for one plan. Validation SHALL report a change not ready when, in one product, it has 85 tasks or more or 9 delta specs or more, unless its plan says what it delivers by itself in a sentence that ends with `@one-slice`.

**Why** The person, 2026-12-26: asked for a plan, the agent must see that it is several. A plan of 201 tasks cannot be read by who approves it nor built in one run. The thresholds are the upper fences of 221 archived plans (38 + 1.5 × 31 tasks, 4 + 1.5 × 3 delta specs).

### Decision: what-is-read-is-legible · What a person reads comes in short pieces and shows no tag

From the plan [2026-12-27-phases-breathe](https://github.com/aquine-kujaruk/openspec-schemas/issues/529). <!-- @origin:2026-12-27-phases-breathe @applies:schemas,phases @enforced:tags-are-hidden,phase-is-in-short-pieces @by:person -->

A tag SHALL stand in an HTML comment that holds only tags, in a plan, in a delta spec and in what is consolidated, so that it stays in the source and is not seen where the text is read. A paragraph of a phase SHALL say one thing in 80 words at most, and a task or an item of a list in 50. Validation SHALL refuse a plan created from 2026-12-28 on that breaks either, and SHALL leave an older one as it is.

**Why** The person, 2026-12-27: the content of a phase was right, and its dense paragraphs and its tags did not let them read it.
