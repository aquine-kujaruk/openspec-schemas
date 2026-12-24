# tests

### Decision: unit-tests-mirror-the-core · Unit tests mirror the core file they test

[@origin:2026-12-01-modules-are-packages](https://github.com/aquine-kujaruk/openspec-schemas/issues/295) @applies:schemas,factory @enforced:unit-test-targets-core-file,unit-imports-only-the-core,no-tests-in-src @by:person

In a schema built on the clean core, a unit test SHALL live at `<unit root of its module>/<path>.test.ts`, where `<modules>/<module>/<path>.ts` exists and `<path>` starts with `domain/` or `application/`; the unit root of a module is `<unit>/<module>`, or `<modules>/<module>/test/unit` in a product with module packages. It SHALL import only the domain and application of the product and its test runner, never infrastructure, adapters or the entry. No test SHALL live among a module's layers.

**Why** The person wants every test placed by a rule, never where it falls; with module packages the rule places it inside its module's package, so the module's cached check covers it.

### Decision: semantic-acceptance-independent-of-evaluator · Acceptance declares the expected verdict

[@origin:2026-11-18-independizar-aceptacion-del-modelo](https://github.com/aquine-kujaruk/openspec-schemas/issues/162) @applies:acceptance,toolkit @enforced:architecture/linting @by:person

Semantic acceptance cases SHALL declare the expected answer independently of any evaluator. The selected evaluator SHALL come from configuration. Model identity, raw probabilities and fingerprints SHALL belong to execution evidence.

**Why** The expected verdict describes the rule. A change in evaluator calls for new measurements of the same cases.

### Decision: every-test-inside-its-product · A product's tests live in its modules

[@origin:2026-12-24-tests-live-in-their-module](https://github.com/aquine-kujaruk/openspec-schemas/issues/364) @applies:schemas,factory @enforced:tests-live-in-their-module,every-file-in-a-zone,no-unused-files,implementer-spec @by:person

In a product with module packages nothing about its tests SHALL be global. Every test SHALL live in the test root of its kind inside a module, `<modules>/<module>/test/<kind>/`, the end-to-end tests of a web product among them, with the fixtures that support it (`<x>.fixture.ts`). What belongs to no feature module SHALL live in the test roots of `shared`. The entry SHALL be the only file of the product's code outside its modules, and the product's own `test/` folder SHALL hold nothing. A module's tests SHALL import the fixtures of `shared` and never those of another module. In a product whose modules are folders, every test SHALL live in that product's folder, under its roots. No test folder SHALL be shared by several products at the repository root.

**Why** The person, 2026-12-24: with module packages nothing is global. A test outside every module is checked by no module's cached check, is owned by no workstream, and invites the next one beside it.

### Decision: test-kinds-by-layer · Each layer has one kind of test, and a backend's framework has none

[@origin:2026-12-24-tests-live-in-their-module](https://github.com/aquine-kujaruk/openspec-schemas/issues/364) @applies:schemas @enforced:every-file-in-a-zone,tests-live-in-their-module,clean-backend-plan-instruction @by:person

The kinds of test SHALL be four, each for one layer. Acceptance and unit tests prove the core. Integration tests prove infrastructure: a repository implementation over an in-memory adapter, or an adapter against the real system. End-to-end tests prove the framework of a web product. The framework of a backend SHALL have no kind of test: the agent proves it by calling the served product, locally before the change merges and in production after the deploy, following the product's `local-walk` procedure. A test of a kind the schema does not give SHALL NOT be written, there or anywhere else.

**Why** The person, 2026-12-24: a test of a route repeats what acceptance already proves about the use case and proves nothing about the product that is served. Only a call to the real product shows that the route, its wiring and its deployment answer.
