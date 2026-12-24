# modules

### Decision: factory-departments · The factory's modules are its bounded contexts

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:factory @enforced:modules-are-isolated @by:person

The factory's modules SHALL be its bounded contexts, each a model with its own ubiquitous language and its own clean architecture: `planning` (validates and assesses work orders, makes reading copies, raises feedback), `floor` (dispatches work orders, starts stages, lists the released ones), `standardization` (standardizes a closed work order into standard work), `inspection` (gauges, quality control, stage hold, final inspection), `audit` (the rubric review), `engineering` (processes, work centers, parts, standards, samples; prepares a line), `change-control` (what an operator may write) and `maintenance` (the plant's equipment), with `shared` holding only what every context names. No module SHALL import another: contexts meet only in sagas.

**Why** A bounded context is where a model applies and its language holds (Evans, *Domain-Driven Design*, ch. 14); production held four people's work and four services with no owner, the sign of models drawn by folder instead of by context.

### Decision: module-is-a-package · Every module of a product with module packages is a package of the root workspace

[@origin:2026-12-01-modules-are-packages](https://github.com/aquine-kujaruk/openspec-schemas/issues/295) @applies:factory,schemas,packages @enforced:module-packages-are-fresh,check-module-acceptance,no-tests-in-src @by:person

In a product whose configuration turns `modulePackages` on, every module SHALL be a package of the project's single root pnpm workspace, at `<modules folder>/<module>/package.json` named `@<scope>/<module>`, holding its tests under `<module>/test/<kind>/` and a `vite.config.ts` whose `check` task runs `factory module check <module>`. factory SHALL write those two files and the workspace entry, declaring as dependencies the modules the module's source imports, and `factory line check` SHALL fail while they differ from what it would write. No project SHALL nest a workspace inside another.

**Why** The person works in slices: a change usually touches one bounded context, and its tests and builds must not rerun the whole product.

### Decision: web-modules-are-view-families · A web product is cut into one module per family of views

[@origin:2026-12-06-clean-react-pages](https://github.com/aquine-kujaruk/openspec-schemas/issues/329) @applies:schemas,phases @enforced:plan-instruction,plan-skill @by:person

A plan of a web product that creates, adds or renames modules SHALL first ask the person for the page map: the pages, what each one shows and lets the person do, and which pages show the same data. Each module SHALL be one family of views over the same data, named after what those views show. The shell, the router and the notices SHALL live in `shared`. The plan SHALL NOT cut one module for the whole app.

**Why** One module for the whole app grew into a single overview call and one controller that every page shared, so a failure in one section broke every page. A frontend's natural seam is the data its views share, not the events of a backend process.
