# architecture

### Decision: modules-are-bounded-contexts · A module is a bounded context the person discovered

[@origin:2026-12-01-modules-are-bounded-contexts](https://github.com/aquine-kujaruk/openspec-schemas/issues/291) @applies:schemas,plan @enforced:module-name-is-not-a-layer,module-has-a-controller,plan-instruction @by:person

Every module of a product SHALL be a bounded context of the process the product serves, discovered with the person before a plan names it, and recorded `@by:person`. A module SHALL NOT be named after a layer (`framework`, `domain`, `application`, `infrastructure`). In a backend schema, a module that holds use cases SHALL hold a controller under `framework/controllers`.

**Why** An agent planning mau alone put its whole domain into one module named `framework` and wrote no controller; every rule passed because each one judged only files that did not exist.

### Decision: no-rule-passes-on-an-unread-graph · A rule never passes over files it did not read

[@origin:2026-12-25-nothing-passes-unjudged](https://github.com/aquine-kujaruk/openspec-schemas/issues/386) @applies:factory,schemas @enforced:import-graph-is-read @by:person

The check SHALL read the import graph of a product from the root of the project, with every source file of the product in it, whatever `tsconfig.json` the project has. When the graph cannot be read, or lacks one of those files, the check SHALL fail with a finding that names the file and says that the rules judged nothing, and SHALL NOT report that there are no violations.

**Why** The rules of names, shape and imports read files through the graph, and the graph named them from the folder of the `tsconfig.json`: with none at the root of the project every such rule passed in silence (found on 2026-12-24, reproduced on 2026-12-25).
