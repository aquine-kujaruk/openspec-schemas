# change-control

### Decision: protected-areas-in-the-layout · The paths of the harness come from the layout

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:factory @enforced:authorize-write-acceptance @by:person

Change control's domain SHALL name the kinds of protected area in the plant's language, and the paths of each SHALL come from a layout the framework reads from the installed equipment and hands to the core. A project MAY add protected areas in its factory configuration and SHALL NOT remove one of the harness.

**Why** The domain listed OpenSpec, Claude, Codex and npm paths, and maintenance kept the agents' paths a second time.

### Decision: commits-carry-placed-files · A commit or a push by an agent carries only files the project has a place for

[@origin:2026-12-06-commit-guard](https://github.com/aquine-kujaruk/openspec-schemas/issues/332) @applies:factory,phases @enforced:authorize-commit-acceptance,maintain-equipment-acceptance @by:agent

A file SHALL enter the history through an agent only when it sits in a product, a restricted area, the harness, the standard files the package names, a committable area the project declares, or among the files an active change's schema declares. A place the package names as tool scratch output SHALL never enter the history through an agent, and the project's ignore file SHALL hold those places in a section the package owns. Files the history already holds SHALL never be judged, and the person's own commits and pushes SHALL NOT pass through the guard; an agent's push SHALL judge every commit the remote lacks, whoever made it.

**Why** Agent sessions leave tool scratch output in the checkout (console logs, critiques, reports, screenshots), and only a clone-local exclude file kept it out of mau's history. The person asked that nothing reach GitHub that should not, controlled by the package rather than by each agent's care (2026-12-06).
