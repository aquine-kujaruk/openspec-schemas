# workspace

### Decision: vite-plus-runs-module-checks · Vite Plus caches each module's check

[@origin:2026-12-01-modules-are-packages](https://github.com/aquine-kujaruk/openspec-schemas/issues/295) @applies:factory,schemas,packages @enforced:maintain-equipment-acceptance,start-stage-acceptance @by:person

A product with module packages SHALL be checked module by module through Vite Plus: `vp run -r check` for every changed module, and `vp run --filter "...@<scope>/<module>" check` for one module and the modules that depend on it. The package SHALL pin the Vite Plus version it was checked with and setup SHALL report it when the project lacks it.

**Why** Vite Plus keys its cache on the files each task actually reads, so nobody keeps lists of inputs current, and it runs nested workspace members as the person's layout needs.

### Decision: every-test-has-a-kept-check · Every test of this repository belongs to one kept check

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @applies:repository @enforced:contributing-test @by:agent

In this repository each context of `factory/` SHALL be a package with its tests inside. Every other test SHALL belong to exactly one named check of the root `vite.config.ts`: one per holder of workstreams, one for the tools, one for the tests of the schemas, one for the tests that read the whole repository and one for the tests that run Vite Plus. `pnpm run check` SHALL run them all through Vite Plus.

**Why** A test in no check would never run, and one in two would run twice. A test that reads the whole repository voids its check on every change, so those stand apart and are cheap.

### Decision: an-installed-release-voids-no-check · The release installed here is no input of a kept check

[@origin:2026-12-27-kept-checks-travel](https://github.com/aquine-kujaruk/openspec-schemas/issues/514) @applies:repository @enforced:contributing-test @by:agent

In this repository a kept check SHALL leave out what the release workflow commits when it installs the release it published: the manifests, the lockfiles, the instructions and the folders of the agents, and the installed command. `check:repository` SHALL keep reading them.

**Why** Those files are copies of what the working tree already holds and its checks already proved. Every delivery ends in a release, so counting them repeats everything in the next change.
