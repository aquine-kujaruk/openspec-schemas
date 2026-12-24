# architecture

### Decision: modules-are-bounded-contexts · A module is a bounded context the person discovered

[@origin:2026-12-01-modules-are-bounded-contexts](https://github.com/aquine-kujaruk/openspec-schemas/issues/291) @applies:schemas,plan @enforced:module-name-is-not-a-layer,module-has-a-controller,plan-instruction @by:person

Every module of a product SHALL be a bounded context of the process the product serves, discovered with the person before a plan names it, and recorded `@by:person`. A module SHALL NOT be named after a layer (`framework`, `domain`, `application`, `infrastructure`). In a backend schema, a module that holds use cases SHALL hold a controller under `framework/controllers`.

**Why** An agent planning mau alone put its whole domain into one module named `framework` and wrote no controller; every rule passed because each one judged only files that did not exist.
