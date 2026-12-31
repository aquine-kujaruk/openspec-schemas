# plans

### Decision: plan-says-what-phase-says-how · A plan says what changes and a phase says how one workstream builds it

From the plan [2026-12-31-phases-wait-as-data](https://github.com/aquine-kujaruk/openspec-schemas/issues/569). <!-- @origin:2026-12-31-phases-wait-as-data @applies:schemas,phases @enforced:one-phase-per-workstream,phase-holds-its-blocks,plan-says-only-what,test-comes-first,drawing-draws-the-route @by:person -->

A plan SHALL say what changes, why, what each phase does, how the phases join and when the change is done. A phase SHALL say how one part is built, with the context, the decisions, the procedures, the screens and what was found beside the task that uses each, and never in a list. A delta spec SHALL say what the product guarantees, and no phase SHALL hold it.

A change SHALL have one phase per workstream it touches, counted apart in each product it builds. While planning, two phases of one workstream are two changes; once the plan is approved, they are one phase, because the number of changes no longer moves.

The phases that wait for nothing SHALL be built at once, in memory, over signatures written first, each starting from its tests. A phase that waits SHALL start once the phases it waits for are closed, and the last one SHALL join them. Validation SHALL refuse a plan that breaks this form.

**Why** The person, 2026-12-25: a plan was a list of decisions followed by one phase with everything in it, so neither who approves it nor who builds it could follow it. The person, 2026-12-26: an instruction nobody checks was not followed by the next plan. The person, 2026-12-30: a workstream either waits for others or does not.
