# tests

### Decision: unit-tests-mirror-the-core · Unit tests mirror the core file they test

@origin:2026-12-01-modules-are-packages @applies:schemas,factory @enforced:unit-test-targets-core-file,unit-imports-only-the-core,no-tests-in-src @by:person

In a schema built on the clean core, a unit test SHALL live at `<unit root of its module>/<path>.test.ts`, where `<modules>/<module>/<path>.ts` exists and `<path>` starts with `domain/` or `application/`; the unit root of a module is `<unit>/<module>`, or `<modules>/<module>/test/unit` in a product with module packages. It SHALL import only the domain and application of the product and its test runner, never infrastructure, adapters or the entry. No test SHALL live among a module's layers.

**Why** The person wants every test placed by a rule, never where it falls; with module packages the rule places it inside its module's package, so the module's cached check covers it.

### Decision: semantic-acceptance-independent-of-evaluator · Acceptance declares the expected verdict

@origin:2026-11-18-independizar-aceptacion-del-modelo @applies:acceptance,toolkit @enforced:architecture/linting @by:person

Semantic acceptance cases SHALL declare the expected answer independently of any evaluator. The selected evaluator SHALL come from configuration. Model identity, raw probabilities and fingerprints SHALL belong to execution evidence.

**Why** The expected verdict describes the rule. A change in evaluator calls for new measurements of the same cases.

### Decision: every-test-inside-its-product · A product's tests live in its folder, the end-to-end ones too

@origin:2026-12-06-e2e-inside-the-product @applies:schemas,factory @enforced:no-unused-files,implementer-spec @by:person

In a project with products, every test of a product SHALL live in that product's folder: its acceptance, integration and unit tests under their roots, and the end-to-end tests of a web product, with their helpers and `e2e.config.ts`, under its end-to-end root. No test folder SHALL be shared by several products at the repository root.

**Why** The person: every other test is already inside its module or its area, so the end-to-end tests of the web have no reason to sit outside it. Inside, the write guard, the checks and a reader find them with the product they prove.
