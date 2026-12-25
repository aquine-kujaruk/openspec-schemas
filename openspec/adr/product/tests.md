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

### Decision: test-kinds-by-layer · Each layer has one kind of test, and end-to-end tests prove the framework

[@origin:2026-12-24-e2e-proves-the-server](https://github.com/aquine-kujaruk/openspec-schemas/issues/369) @applies:schemas,factory @enforced:every-file-in-a-zone,tests-live-in-their-module,clean-backend-plan-instruction,inspect-work-order-spec @by:person

The kinds of test SHALL be four, each for one layer. Acceptance and unit tests prove the core. Integration tests prove infrastructure: a repository implementation over an in-memory adapter, or an adapter against the real system. End-to-end tests prove the framework, of a web product and of a server alike, under the same name and in the same place: `<modules>/<module>/test/e2e/`. No fifth kind SHALL exist. A test of a route, a command or a handler composed in-process SHALL NOT be written in any other root.

**Why** The person, 2026-12-24, after trying it against mau's server: a walk made by hand proves the entries once, and an end-to-end test proves them on every change, in seconds, with no browser and no model.

### Decision: e2e-knows-only-the-call · An end-to-end test of a server knows only how the product is called

[@origin:2026-12-24-e2e-proves-the-server](https://github.com/aquine-kujaruk/openspec-schemas/issues/369) @applies:schemas,factory @enforced:e2e-test-knows-only-the-call,inspect-work-order-spec,screen-approved @by:person

An end-to-end test of a server SHALL know nothing of what is inside the product, only how the product is called. How it is called SHALL be one fixture per transport, written from the procedure that says how the product is started and called; the test and the fixture SHALL import the test library and fixtures, and nothing from the product's source. The fixture SHALL start the product once for the run or once per worker, never once per test, so a test SHALL make its own data and SHALL NOT rely on a clean state or on the order of the tests. At development time the product SHALL run on in-memory infrastructure. The end-to-end tests of the product a change builds SHALL run at verification and SHALL pass, whether or not the plan lists screens, and a plan with no screens MAY carry end-to-end tasks.

**Why** The person, 2026-12-24: a test coupled to handlers or route tables proves the code, not the product, and cannot run later against the real product in a sandbox. A gate tied to screens left the server unproved and refused a web plan that only moved its tests.

### Decision: e2e-tests-outside-duplication · The duplication limit does not count end-to-end tests

[@origin:2026-12-24-e2e-outside-duplication](https://github.com/aquine-kujaruk/openspec-schemas/issues/375) @applies:schemas @enforced:duplication-below-threshold @by:person

`duplication-below-threshold` SHALL NOT count a file named `*.e2e.ts`, of a server or of a web product. It SHALL count every other file of the product at the same limit, the fixtures the end-to-end tests share (`*.fixture.ts`) among them. An end-to-end test SHALL be written whole in its own file, one test per call or per journey, and SHALL NOT be folded into a table of rows to pass the limit.

**Why** The person, 2026-12-24, after mau: one test per call measured 10.8 % of duplication in 132 tests, and to pass the limit every test became a row that a helper turns into a test. The limit chose the form, a failure pointed at the helper instead of the row, and nobody could read a file without opening another.

### Decision: no-test-outside-the-kinds · A test outside the declared kinds is not written

[@origin:2026-12-24-no-test-outside-the-kinds](https://github.com/aquine-kujaruk/openspec-schemas/issues/380) @applies:schemas,factory @enforced:tests-are-of-a-declared-kind,fixture-declares-no-test,one-test-runner,authorize-write-spec @by:person

The kinds of test SHALL be a closed list that rules hold, not instructions: unit, acceptance, integration and end-to-end, each with its place and the form of its name, and their fixtures. A file that is a test, or supports one, and is of none of them SHALL fail the line check, and the write guard SHALL refuse it where its path gives it away. An agent that finds it could write such a test SHALL NOT write it, move it or rename it: it SHALL say what it was trying to prove and which kind proves it, and when none does it SHALL stop, have a separate agent review what took the work outside the design, and ask the person, with the evidence, only if that reason stands. The message of each rule SHALL say so, because the message is what the agent reads.

**Why** The person, 2026-12-24: the design of the tests exists to cure a fault many models have, writing tests outside the established kinds and outside their format. The package will run with models other than Claude, so prose in a skill is not enough.

### Decision: doubles-live-with-the-tests · An in-memory double lives with the tests of the layer it lets try

[@origin:2026-12-25-in-memory-adapters-are-tests](https://github.com/aquine-kujaruk/openspec-schemas/issues/397) @applies:schemas @enforced:in-memory-adapter-lives-in-tests,integration-adapter-is-an-adapter,acceptance-repository-is-a-repository,infrastructure-imports-only-core @by:person

An in-memory repository SHALL live in the acceptance tests of its module and an in-memory adapter in its integration tests, `<integration root>/adapters/in-memory-<name>.adapter.ts`, each implementing the interface the real one implements. The source SHALL hold none. The module that chooses the adapter MAY import an in-memory adapter to serve the product in mode `e2e`; no other file of the source SHALL import anything of the tests.

**Why** The person, 2026-12-25: a double beside the real adapter reads as one more adapter of the product, and the repositories already had their place in the tests.
