# change-control

### Decision: protected-areas-in-the-layout · The paths of the harness come from the layout

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:factory @enforced:authorize-write-acceptance @by:person

Change control's domain SHALL name the kinds of protected area in the plant's language, and the paths of each SHALL come from a layout the framework reads from the installed equipment and hands to the core. A project MAY add protected areas in its factory configuration and SHALL NOT remove one of the harness.

**Why** The domain listed OpenSpec, Claude, Codex and npm paths, and maintenance kept the agents' paths a second time.

### Decision: commits-carry-placed-files · A commit or a push by an agent carries only files the project has a place for

[@origin:2026-12-06-commit-guard](https://github.com/aquine-kujaruk/openspec-schemas/issues/332) @applies:factory,phases @enforced:authorize-commit-acceptance,maintain-equipment-acceptance @by:agent

A file SHALL enter the history through an agent only when it sits in a product, a restricted area, the harness, the standard files the package names, a committable area the project declares, or among the files an active change's schema declares. A place the package names as tool scratch output SHALL never enter the history through an agent, and the project's ignore file SHALL hold those places in a section the package owns. Files the history already holds SHALL never be judged, and the person's own commits and pushes SHALL NOT pass through the guard; an agent's push SHALL judge every commit the remote lacks, whoever made it.

**Why** Agent sessions leave tool scratch output in the checkout (console logs, critiques, reports, screenshots), and only a clone-local exclude file kept it out of mau's history. The person asked that nothing reach GitHub that should not, controlled by the package rather than by each agent's care (2026-12-06).

### Decision: a-write-is-judged-where-it-lands · A write is judged by the project its path stands in

[@origin:2026-12-25-nothing-passes-unjudged](https://github.com/aquine-kujaruk/openspec-schemas/issues/386) @applies:factory @enforced:authorize-write-spec @by:person

The write guard SHALL judge each file by the project its path stands in, not by the folder the session started in, and SHALL let the factory installed in that project judge it when it is another version. When that factory is missing or fails, the factory that started SHALL judge the file over that project's configuration. A write SHALL NOT pass unjudged because it lands in another checkout.

**Why** An agent plans and builds each change in a worktree, from a session that often started in the main checkout. Judging by the session's folder left every write in the worktree unjudged, and a worktree that installs a newer factory unprotected by its refusals (mau, 2026-12-25).
