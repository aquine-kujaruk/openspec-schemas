# certificates

### Decision: closing-commit-attests-a-phase · The closing commit of a phase attests that it passed

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @applies:factory,schemas,packages @enforced:certify-stage,check-module,authorize-commit @by:person -->

When a phase closes, the factory SHALL run the checks of that phase and, only if they pass, SHALL itself write the closing commit of the phase, whose trailers say what it attests. Nothing else SHALL keep that a check passed: no file of the project is written for it.

Only the factory SHALL write such a commit, after running what it attests, and nothing SHALL run again what a commit of the history attests while what decided it is unchanged.

A phase SHALL be closed when none of its tasks is pending and the history holds its closing commit. The ticked tasks SHALL be the progress inside a phase, and SHALL close nothing. In a project that keeps its changes in GitHub, what writes the closing commit SHALL mark the issue of the phase `closed`.

**Why** The person, 2026-12-30: "¿No sería un commit? … queda la constancia de que cuando se hizo un commit pasó todos los tests … el verificador está esperando encontrarse ese commit, no otro … y no haría falta otro artefacto". It replaces their answer of the same day, one certificate file per workstream and module.

They had also answered that the proof replaces the kept check of Vite Plus they decided on 2026-12-01, so the same tests keep one memory, and that no test runs twice over code that has not changed.

### Decision: git-answers-whether-a-commit-still-holds · Whether what a commit attests still holds is asked of git

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @applies:factory,infrastructure @enforced:certify-stage @by:agent -->

A subject SHALL be current while a commit in the history of the checkout attests it and git answers that the paths that decide its result are the same in that commit and in the checkout. Nothing of those paths SHALL be digested into a file.

The paths of a zone SHALL be its own files, every file of the product they reach through imports, the files that pin the release of the rules, the lockfile and the settings its tests run with. What is proved over a whole product SHALL take every file of that product in place of the first two.

A commit SHALL attest only while its tree is the one its trailer names. What is proved again with no file to commit SHALL be attested by a commit with no file. A branch SHALL reach `main` with its commits intact.

**Why** The person asked that the commit be the proof and that the verifier look for that commit. A commit alone says what passed on one tree; a later commit of another module must not undo it, so the question is asked over the paths that decide each result.

### Decision: closing-commit-needs-no-git-hook · The closing command runs the tests and commits, and no git hook is installed

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @applies:factory,packages @enforced:certify-stage,authorize-commit @by:agent -->

The checks of a phase SHALL run in the command that closes it, which then commits. Setup SHALL install no git hook, and the package SHALL NOT depend on Husky. A project's own hooks SHALL run on the commits the factory writes, and an agent SHALL NOT skip them.

**Why** The person named Husky as the way they had in mind: a hook that makes every commit pass the tests. A hook runs on every commit, so the tests of a phase would run at each commit of an agent and again at the close, against their rule that no test runs twice over code that has not changed.

### Decision: aggregator-closes-over-certificates · A phase that waits closes over the closing commits of what it waits for

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @applies:factory,phases @enforced:hold-stage,start-stage @by:person -->

A phase that waits for others SHALL start and SHALL close only while every phase it waits for is certified: its closing commit is in the history and still holds. It SHALL run none of their checks: the gate SHALL name each zone that is not current, the phase that builds it and the command that proves it again. It SHALL run its own zones, and at its close what its workstream proves over the whole product.

**Why** The person, 2026-12-30: an aggregator does not run the tests of its children again; it needs the proof that they passed, and looks after its own. The full end-to-end run is its own, because it can still fix what fails.

### Decision: every-test-has-a-kept-check · Every test of this repository belongs to one kept check

From the plan [2026-12-31-workstreams-close-with-a-certificate](https://github.com/aquine-kujaruk/openspec-schemas/issues/584). <!-- @origin:2026-12-31-workstreams-close-with-a-certificate @applies:repository @enforced:contributing-test @by:agent -->

In this repository each context of `factory/` SHALL be a package with its tests inside, checked through its closing commits. Every other test SHALL belong to exactly one named check of the root `vite.config.ts`: one per holder of workstreams, one for the tools, one for the tests of the schemas and one for the tests that read the whole repository. `pnpm run check` SHALL run `factory line certify` and then those checks.

**Why** A test in no check would never run, and one in two would run twice. The contexts of `factory/` are a product like any other, so they keep their results as any product does.
