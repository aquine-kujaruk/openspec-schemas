# phases

### Decision: phases-wait-as-data · The waits of a phase are data the factory reads

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @applies:schemas,phases,factory @enforced:only-an-aggregator-waits,drawing-draws-the-route,phase-follows-its-waits,start-stage @by:person -->

A workstream SHALL say, in the topology of its schema, which workstreams it waits for; one that waits is an aggregator. A phase SHALL wait as a whole, for the phases of those workstreams in its product and for the phases its own line `**Waits for**` links, and it SHALL start only once they are closed. The drawing of a plan SHALL agree with those waits.

**Why** The person, 2026-12-30: a workstream that waits for the close of others is an aggregator, and the plan has to say it as data. On mau the order of ten phases was read from prose by the agent that built them.

### Decision: stage-state-lives-with-its-phase · What is built is told by each phase, and its start and its close are seen from outside

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @applies:factory,phases @enforced:start-stage,route-work-order,publish-artifacts,stage-state-left-the-change @by:person -->

The factory SHALL read how far a phase is from that phase alone, and SHALL write no state of a phase in the metadata of the change. The phase a checkout builds SHALL be kept in the factory state of that checkout, outside the repository.

In a project that keeps its changes in GitHub, the start and the close of a phase SHALL also be marked on the issue of that phase, with the labels `building` and `closed`, and the route SHALL read them.

**Why** The person, 2026-12-30, asked whether a phase being built should be seen from mau or from another session: "Sí, me encantaría que se pudiera ver desde afuera".

One mark per change was written by every phase. Tried that day over the plan of ten phases of mau: the ticks of phases 2 and 3 merged with no conflict, and two values of the mark conflicted. Each phase has an issue of its own, so two phases started in two worktrees write two issues.
