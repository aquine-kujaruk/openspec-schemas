# Contributing

This repository holds the OpenSpec schemas, the resources they are built from and the packages built from them. `factory build` turns a package's manifest into the folder a project installs, and `factory release` publishes every package at the repository's version.

## Layout

```
schemas/
  spec-plan/       a plan and delta specs, with no architecture: templates, validator, question policy
  clean-backend/   Clean Architecture with HTTP, CLI, MCP and Lambda transports
  clean-react/     Clean Architecture with the React framework and its rubric
  shared/          what every package carries: the phase skills, setup, the flow instruction, the guards
    cores/         the cores schemas build through, each with its workstreams and its rubric
    frameworks/    resources shared by framework workstreams
packages/          one manifest per package: the schemas it carries, the agents, the pinned tools
factory/           the command and its engine
  main.ts          composes the CLI host and the modules' commands
  plant.ts         assembles the contexts for the CLI and SDK
  engineering/     plant, lines, processes and work centers
  planning/        validation, assessment, reading copies and feedback
  floor/           dispatch, stage starts and released work orders
  standardization/ standard work and work-order archival
  inspection/      gauges, quality control, stage holds and final inspection
  audit/           architecture rubric review
  change-control/  authorization for agent writes
  maintenance/     equipment, installation and runbook checks
  shared/          configuration and resources used by multiple contexts
  sdk.ts           public contract used by schemas and packages
  # Each bounded context keeps its model, use cases and resource implementations in:
    domain/
    application/   use cases and repository interfaces
    infrastructure/
      adapters/    filesystem, processes, environment and network resources
      adapter-interfaces/         translations between resources and the domain
      repository-implementations/
    framework/     composition, controllers, handlers, routes and sagas
test/
  acceptance/      generated scenarios and in-memory repositories by department
  unit/            domain and application tests
  integration/     repository implementation tests
  schemas/         this repository's schema and SDK tests
tools/             build, release, proof and expect; never shipped in a package
openspec/          this repository's own specs and changes
```

A context's use cases declare the repository interfaces they need. Its controller composes them with repositories and adapters, and its handler routes CLI commands to the controller's static methods. Sagas coordinate operations across contexts. `factory line check` enforces the layout and context boundaries declared in `factory.config.ts`.

A schema that builds product code names one core under `schemas/shared/cores/` and adds the workstreams of its framework. `clean-core` supplies `app-domain`, `infrastructure`, `adapters` and `modules`. Whole-product checks run at `factory line check` and during verification. Keep each resource with the definition that names it. If two unrelated definitions name the same resource, it belongs in `schemas/shared/`.

`spec-plan` covers changes to procedures, decisions, tooling and docs. `clean-backend` adds `backend-framework` for HTTP, CLI, MCP and Lambda. When adding a transport, define its route source, provide a translation file in `shared/framework/router/` and gate its rules on the product’s configured `transports`. `clean-react` adds `react-framework` for pages and their controllers, queries, mutations, view models, reducers and stores. It builds each page against a stub controller first, then replaces the stub over the core's seams. Its rubric adds S01–S04, S21, S22 and S23.

The `backend` package ships `clean-backend` and `spec-plan`. The `frontend` package ships `clean-react` and `spec-plan`. `fullstack` ships all three for repositories with separate backend and frontend products. `frontend` and `fullstack` also install the two pinned skills from `vercel-labs/agent-skills`.

The standing specs live under `openspec/specs`, decisions under `openspec/adr`, and work orders under `openspec/changes`.

## Build a package

```bash
pnpm install
```

```bash
pnpm run factory:dev build backend
```

The package lands in `dist/backend`. `pnpm run factory:dev build backend --check` says whether what is there is still what a build would give, and names every resource that changed.

## Release

Use Conventional Commits on changes merged to `main`. The release workflow derives the next version from the commits since the previous source tag. A fix increments the patch, a feature increments the minor version, and a breaking change increments the major version. Documentation-only changes leave the version as it is.

After checks pass, the workflow updates `package.json` in a release commit, tags the source `v<version>`, and uses Factory to publish the three packages together as `packages-v<version>`. For verification or recovery, follow the release runbook.

## Work on this repository

```bash
pnpm run check
```

It type-checks, verifies that the generated tests and the schemas under `openspec/schemas` are as fresh as what they come from, and runs the checks that hold the tests. Each check runs again only when a file it read has changed:

- Each context of `factory/` is a package with its tests inside (`factory/<context>/test/`), and `pnpm run factory:dev line certify` checks it by workstream: it runs the rules and the tests of the parts no closing commit attests, or that changed since, and with nothing uncommitted it writes the commit that attests them. `pnpm run factory:dev line prepare` writes its `package.json`.
- The checks of the root are in `vite.config.ts`: one per holder of workstreams (every core, and every schema with workstreams of its own), run with that holder's defaults (`FACTORY_HOLDER`), so a layer's examples are verified with the defaults of whoever holds its workstream; one for `tools`; one for `test/schemas`; and one for the tests that read the whole repository, which most changes repeat.

After each task, `pnpm run test:changed` runs the test files whose imports reach the edits. At the close of each phase, `pnpm run factory:dev stage certify <change> <phase>` proves the contexts and writes the commit that attests them, and `pnpm exec vp run checks` repeats the other checks the change reaches; with `--dry-run` it only names them. Merge a branch with its commits intact, never squashed: rewritten, a closing commit attests nothing. Run `pnpm run check` once before the pull request: GitHub does not test it again. Before publishing, the release workflow runs on a clean machine only the types, the generated tests, `check:tools` and `check:repository`. `pnpm run` uses the Node of the release, which `package.json` pins.

A change of the package holds however a project uses it. Its plan lists the combinations of use it must hold (how many products, of which kinds, platforms and schemas, how they are joined, with products declared or not, with changes in the folder or in GitHub), a task tries each of them with the real command, and the plan says what the change does not cover. A command or a check takes an exception as an explicit parameter (of the command, of the project's configuration or of the artifact it judges) and does its usual work, instead of ending in an error whose only way forward is a step by hand.

After cloning, run `pnpm install` and then `pnpm exec factory equipment inspect --fix` to link `openspec/schemas` to the installed release. Changes go through the same five skills as any project (`plan`, `implement`, `verify`, `archive` and `feedback`). Use `clean-backend` for changes to `factory/` and choose the schema that fits the intention for other changes.

To exercise one semantic rule, put a counterexample and a matching reference under the row in the layer's `.examples.md`. Declare `yes` or `no` in each case's `expect` block. Select the model in `review.model`. For example, `pnpm run factory:dev expect domain --case S17/wrapper-id --changed` refreshes `domain.scores.json` for that case, reusing the latest matching measurement for the selected model, question and files. Switching models uses the same acceptance declarations. Run `pnpm exec vitest run schemas/shared/cores/clean-core/workstreams/app-domain/domain.feature.test.ts` to replay that layer offline. The report shows confidence in the expected answer (p for yes, 1−p for no). It passes at 95% or higher, passes with a warning from 90% to below 95%, and fails below 90%. A shift of at least 20 points from the mean of all earlier scores adds a separate warning.

A change of this repository goes through the same commands as a change of a project: `factory work-order validate`, `factory stage start`, `factory work-order inspect` and `factory work-order standardize`. While a change is ready, the tests of its delta specs are generated straight from the change, each next to the step adapter of its spec; no delta is copied into `openspec/specs` by hand, the archive merges it. For a repository spec without a generated adapter, `factory work-order inspect` runs its checked-in `test/schemas/<spec>.test.ts` when present. The suite names each requirement and each concrete scenario compiled from the delta. A missing, skipped or failed example prevents verification. `architecture/linting`, `implementer` and `flow/plan` use this route. For a spec with neither a suite nor an adapter, `factory work-order inspect <change> --proved <spec>` records the person’s confirmation. This repository runs two factories. `pnpm exec factory <command>` is the last release, installed with APM like in any project: the skills, the write guard and the completion gate call it, and so do the flow commands above. `pnpm run factory:dev <command>` is the working tree: use it for what builds or checks this repository's own code (`build`, `release`, `gauge make`, `expect`, `line check`, `line audit`). A change to the factory reaches the harness one release later, when the release workflow installs it.
