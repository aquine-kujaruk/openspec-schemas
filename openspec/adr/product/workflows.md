# workflows

### Decision: workflow-walks-what-factory-opens · The workflow asks the factory what to build next

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @applies:factory,phases @enforced:open-stage,merge-stage,implement-workflow-test @by:agent -->

The saved workflow SHALL decide nothing about the order of a build. One command SHALL say which phases open now, and one SHALL say whether a phase was merged. Every effect of the script SHALL be a builder, or a step that runs one command of the factory and answers what it printed.

**Why** A script has no access to the disk, so a route it walked itself would be copied by a model and kept in memory nobody can test. The command is proved by scenarios, and a run that is killed goes on from what the disk holds.

### Decision: phase-checkout-is-made-by-the-factory · The checkout of a phase is made by a command

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @applies:factory,phases @enforced:open-stage,merge-stage,drop-stage @by:person -->

The checkout of a phase SHALL be made by `factory stage open`, at `~/.worktrees/<repository>/<change>--<phase>`, on a branch of that name cut from the head of the change, never beside the checkout of the change or inside it. It SHALL be removed by the command that merges it or puts it away, never by an agent.

**Why** The person, 2026-12-30: worktrees are made by the program, one per phase. The `WorktreeCreate` hook of Claude Code receives only a name it did not choose and no phase, so it cannot name a checkout after its phase nor start that phase in it.

### Decision: merge-is-a-command · A phase reaches the change through one command

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @applies:factory,phases @enforced:merge-stage @by:person -->

A phase SHALL reach the branch of its change only through `factory stage merge`. It SHALL refuse a phase with a pending task, without its closing commit or that is not certified. It SHALL write no commit of a phase: it SHALL merge the branch of the phase with a merge commit, its commits intact, never squashed or rebased, and SHALL undo a merge that conflicts.

**Why** The person, 2026-12-30: the program writes the commits of a build, one per phase, and that commit is what attests that the phase passed. [The closing command](../workstreams-close-with-a-certificate/plan.md) writes it, here when the gate certifies the builder that stops. A builder's word that it finished is not read: the merge reads the ticks and asks git.

A closing commit attests only on the tree it names. A squash or a rebase writes other commits over other trees, which attest nothing, so every phase would be proved again.

### Decision: gate-finds-its-builder-by-type · The gate knows which phase a builder closes by its type

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @applies:factory,phases @enforced:hold-stage @by:agent -->

When a builder stops, the gate SHALL find its phase by the agent type of the stop and the session it belongs to, among the checkouts that session opened, and SHALL certify that phase in its checkout. It SHALL never read the folder the hook reports. It SHALL hold no agent whose type is `factory-step` or `factory-seams`.

**Why** The stop of a helper reports its type and its identifier. The folder it reported in the trial was the session's, not the builder's. A type names one workstream of one product, and a change has one phase for it.

### Decision: builder-reads-its-own-brief · A builder is told its phase and reads its brief itself

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @applies:phases,schemas @enforced:implement-test @by:agent -->

The prompt of a builder SHALL name its change, its phase and its checkout, and SHALL hold what the last merge refused when there is any. A builder SHALL read its brief by running `factory stage brief` as its first command. No model SHALL copy a brief.

**Why** A script reads no file. A brief of five thousand tokens passed through a step would be copied by a model, with its delta specs. What the command prints reaches the builder exact, and the builder holds the same context either way: its text, its brief and nothing else.

### Decision: harness-files-come-from-the-command · The builders and the workflow are written by setup from the installed command

From the plan [2026-12-31-implement-runs-as-a-workflow](https://github.com/aquine-kujaruk/openspec-schemas/issues/601). <!-- @origin:2026-12-31-implement-runs-as-a-workflow @applies:packages,factory @enforced:build,maintain-equipment,authorize-write,open-stage @by:person -->

A package SHALL carry, inside its command, the text of each builder and each saved workflow. Setup SHALL write them into the project, the builders once per product, and SHALL report one that is absent or differs. An agent SHALL never write one.

Setup SHALL write no model in a builder unless the project's configuration names one, so that it runs on the model of the session. The order that starts a build MAY name models, for one phase, one workstream or every builder, and those SHALL win over the project's configuration.

**Why** The person, 2026-12-30, asked who puts the agent types and the saved workflow in a project: the factory's setup, "por ahora debería estar nulo en el setup de la fábrica para que herede de la sesión", and "sería ideal que se pudieran ordenar desde afuera … Abre la puerta a eso. Que no sea fijo".

The package manager has no place for a saved workflow, and it deploys an agent type as its own file, for every schema of the package. A builder depends on the project: its products and the model it names. What setup writes from the command is of the version of the command.
