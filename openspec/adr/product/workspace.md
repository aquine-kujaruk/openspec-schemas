# workspace

### Decision: vite-plus-runs-module-checks · Vite Plus caches each module's check

[@origin:2026-12-01-modules-are-packages](https://github.com/aquine-kujaruk/openspec-schemas/issues/295) @applies:factory,schemas,packages @enforced:maintain-equipment-acceptance,start-stage-acceptance @by:person

A product with module packages SHALL be checked module by module through Vite Plus: `vp run -r check` for every changed module, and `vp run --filter "...@<scope>/<module>" check` for one module and the modules that depend on it. The package SHALL pin the Vite Plus version it was checked with and setup SHALL report it when the project lacks it.

**Why** Vite Plus keys its cache on the files each task actually reads, so nobody keeps lists of inputs current, and it runs nested workspace members as the person's layout needs.
