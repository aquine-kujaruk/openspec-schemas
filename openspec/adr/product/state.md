# state

### Decision: interaction-state-in-a-reducer · What a mutation is doing is decided by a reducer

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @applies:framework @enforced:reducer-is-pure,store-only-dispatches,mutation-runs-an-effect,mutation-state-lives-in-reducers @by:person -->

In a web product, the state of an interaction (what is on its way, what failed, what was lost, what may be tried again) SHALL be decided by a pure function `transition(state, event)` in `framework/reducers`, held by a store that only dispatches. A mutation SHALL only run an effect and dispatch its outcome. Every module that writes through a mutation SHALL have such a reducer. The transition SHALL live in the framework, never in the core.

**Why** With that state split between a store and the cache of React Query, a controller joins both with effects, and only a browser can try the join. In mau that is where 49 of 60 faults of verification were.
