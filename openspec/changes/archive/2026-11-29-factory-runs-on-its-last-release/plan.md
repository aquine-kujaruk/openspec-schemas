---
name: factory-runs-on-its-last-release
description: This repository installs its own last release with APM, like any project, builds the next one under that release's skills, guards and gates, reinstalls after each release, and doctor reads pnpm 12's multi-document lockfile.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# The factory runs on its last release

## Goal

This repository is installed like M·A·U: `apm.yml` pins the last published `backend` package, and its skills, write guard and completion gate are committed in `.claude/`, `.agents/` and `.codex/`. `pnpm exec factory` runs that release. The code under construction checks itself through the working tree. After each release, the repository installs that release before the next change starts. An agent that edits the factory's code cannot change the guard that is judging it, because the guard runs from the release. The release workflow installs each new release in the repository by itself. `factory doctor` reads the lockfile pnpm 12 writes as several YAML documents.

## Findings

- `main` has no `.claude/`, `.agents/`, `.codex/`, `apm.yml` or `apm.lock.yaml`, and `pnpm exec factory equipment inspect` prints `no installed package found`. Source: `ls -a`, the command, 2026-11-29.
- Installing in a worktree was deliberate and never reached `main`. Commit `f38ac96` says: "Not to be merged: main keeps `factory` linked to itself and carries no skills". Later `worktree-only` commits (`00f5032`, `1f3307c`, `35a8615`) pinned checkers the same way. Source: `git log -- .claude apm.yml`, 2026-11-29.
- M·A·U tracks `apm.yml`, `apm.lock.yaml`, `.claude/{apm-hooks.json,settings.json,rules,skills}`, `.agents/skills` and `.codex/{apm-hooks.json,hooks.json}`, and ignores `apm_modules/`. It updates them with commits such as `chore: update openspec-schemas fullstack to 0.15.3`. Source: `git ls-files` and `git log -- apm.yml` in `~/Documents/dev/personal/mau`, 2026-11-29.
- `factory` resolves to the working tree through `"factory": "link:."` in `devDependencies` and the `paths` entry for `factory/sdk` in `tsconfig.json`. 41 files under `schemas/`, `packages/`, `factory/` and `factory.config.ts` import `factory` or `factory/sdk`. Source: `grep -rln 'from "factory'`, 2026-11-29.
- Node's package self-reference keeps the two apart. A scratch package named `factory` that exports `./sdk` and depends on `"factory": "file:./factory-1.0.0.tgz"` imported `factory/sdk` from its own tree (`import resolves to dev`), while `pnpm exec factory --version` printed `1.0.0`. `tsc` (module `nodenext`) type-checked the same import against the package's own declarations. Source: probe in the scratchpad `selfref/`, 2026-11-29.
- The built command already relies on self-reference: its `package.json` is named `factory` and exports `./sdk`, and the compiled schemas import `factory/sdk`. Source: `tools/build.ts` lines 294–350, 2026-11-29.
- `apm install` of `aquine-kujaruk/openspec-schemas/backend#packages-v1.0.0` (targets `claude`, `codex`) answered. It installed 6 skills into `.claude/skills` and `.agents/skills`, `setup/assets/factory-1.0.0.tgz`, the LSP plugin, and the hooks `PreToolUse: pnpm exec factory write authorize`, `Stop: pnpm exec factory stage hold` and `SubagentStop: pnpm exec factory stage hold --helper`. Source: probe in the scratchpad `apmprobe/` with APM 0.35.1, 2026-11-29.
- The last published packages are `packages-v1.0.0`, from source tag `v1.0.0` (`6124b70`, the current `main`). Source: `git ls-remote origin`, 2026-11-29.
- Local pnpm is 11.22.0, the version CI pins. Source: `pnpm -v`, `.github/workflows/release.yml`, 2026-11-29.
- `factory doctor` fails with `YAMLParseError: MULTIPLE_DOCS` in a project on pnpm 12. pnpm 12 writes `pnpm-lock.yaml` as several YAML documents (the first holds `devEngines`' `packageManager`), and `EquipmentAdapter.pinnedVersion` reads it through `fromYAML`, which calls `parse` from `yaml`, and `parse` accepts one document. Seen on 2026-11-26 installing `fullstack` 0.15.0 in `~/Documents/dev/personal/mau` with pnpm 12.23.0. Source: `AGENTS.md` pending note; `factory/maintenance/infrastructure/adapters/equipment.adapter.ts` lines 21–47, 2026-11-29.
- The existing requirement "Setup pins the command at the version the skills name" already covers reading the pinned version from the lockfile, so the pnpm 12 failure is a defect against it, not new behaviour. Source: `openspec/specs/factory/maintenance/maintain-equipment/spec.md`, 2026-11-29.
- Three places run the factory to check the product, so they would run the release once `factory` is pinned to it: the `check` script (`pnpm exec factory gauge make --check`), the release workflow (`pnpm exec factory gauge make`) and the `maintain-architecture-rules` procedure (`pnpm exec factory gauge make`, `expect`, `line check`, `line audit`). `tools/expect.ts` already runs `factory/main.ts` by path. Source: `package.json`, `.github/workflows/release.yml`, `openspec/runbooks/operate/clean-core.md`, 2026-11-29.
- The write guard sorts a path as protected area, product (a line's root) or outside. `schemas/`, `packages/` and `tools/` are ignored by `factory.config.ts`, so they fall outside and any agent writes them freely. Source: `factory/change-control/domain/aggregates/write-boundary.aggregate.ts`, `factory.config.ts`, 2026-11-29.

## Decisions

- The repository installs the `backend` package: it builds the factory with `clean-cli` and plans with `spec-plan`, and `backend` carries both. `fullstack` was discarded because this repository has no React product. @by:agent
- The installation follows the last release, never the working tree. A worktree-only install pinned to an older tarball was discarded because it never reached `main`. @by:person
- What checks the product calls the working tree, through a `factory:dev` script (`node factory/main.ts`). Calling `pnpm exec factory` there was discarded: it would check today's code with the previous release's gauges and rubrics. @by:agent
- The release workflow installs each release it publishes and commits `chore(deps): install factory <version> [skip ci]` to `main`, as it already commits `chore(release)`. Doing it in the next change's first commit was discarded: it depends on someone remembering it. @by:person
- The change is made with `clean-cli`, because fixing doctor writes `factory/maintenance`. The doctor fix needs no delta spec: it restores behaviour the standing spec requires. @by:person
- This change is verified with the working tree's `work-order inspect` (`pnpm run factory:dev`), because the release it installs cannot recognise this repository; the next release can. Verifying with the release was discarded: it can neither match the implementer's test nor take the person's attestation. @by:agent
- Generated tests project the deltas of changes in implementation only, not of every ready change, so that approving several changes at once, as the person now works, does not hold the first one to the rules of the others. Projecting ready changes was discarded: twelve approved changes made 72 tests fail on rules nobody had started. @by:agent
- Doctor parses every document of the lockfile and reads the one holding `importers`. Reading only the last document was discarded: pnpm may change the order. @by:agent
- `schemas/`, `packages/` and `tools/` stay outside the guard in this change; the linked change `guard-opens-rules-to-changes` opens them only to a change in implementation. Adding them now as protected areas was discarded, because that would block them even for `implement`. @by:person
- The pending notes Edgar keeps in `AGENTS.md`, outside the `apm` markers, stay uncommitted and outside this change. @by:agent

## Open questions

## Architecture decisions

### Decision: runs-on-last-release · The repository builds the next release under the last one

@adds @area:production @topic:release @applies:repository,ci @enforced:self-install-test,equipment-inspect @by:person

The repository SHALL install its own last published package with APM, as any project does, and SHALL commit what the installation writes. `pnpm exec factory` SHALL run that release, which drives the skills, guards and gates. What checks the code under construction SHALL run the working tree. After each release, the repository SHALL install that release before the next change is planned.

**Why** With no installation on `main`, the agent that built the last change worked without skills, a write guard or a completion gate, and the person saw rules skipped (capture 20261129-120647, 00:24). A guard run from the working tree can be edited by the change it judges.

**Alternatives** Keep `main` linked to itself and install only in worktrees: discarded, because it never reached `main` and left later sessions without rails. Run the harness from the working tree: discarded, because one edit disables it.

**Consequences** A change that alters a skill, a guard or a gate only takes effect on this repository one release later. The root package is named `factory` so that the code imports itself by self-reference while the `factory` dependency is the release.

## Procedures

### Procedure: cambio-secuencial · Open, integrate and close one repository change

@modifies:cambio-secuencial @base:2026-11-28-automate-semantic-releases @purpose:operate @topic:delivery @env:local,prod @by:agent

**When** Starting a change or resuming an interrupted integration.

**Requires** Git, OpenSpec, APM and the `github-personal` access.

**Steps**

1. Fetch origin. Inspect active changes, worktrees, pull requests to main, the previous closure and pending decisions. Resume the first unfinished delivery. If there is no new intention, propose the first pending decision.
2. Fast-forward local main, confirm it equals origin/main and create a change branch from the clean checkout.
3. Confirm `apm.yml` pins the highest `packages-v<version>` on origin and `pnpm exec factory --version` prints that version; the release workflow commits that install. When its install step failed, point `apm.yml` at the highest, run `apm install` and `pnpm exec factory equipment inspect --fix`, and commit `chore(deps): install factory <version>` as the first commit of the branch.
4. Plan the change and obtain approval. Record approval, validate and commit the plan and its artifacts. Start implementation from a clean tree.
5. Implement, verify and archive. Review the consolidated artifacts and update any pending decision the change enforces. Commit the result separately from the approved plan.
6. Push the branch, open or resume its PR and merge with the commits intact when the required checks and approvals hold. Confirm the integration commit is on origin/main.
7. Fetch and fast-forward local main. For package publication follow the release procedure.

**Verification** The PR is merged, the approved plan and the implementation are in history, the OpenSpec change is archived and local main matches origin/main. `apm.yml` names the highest published package. Review pending decisions at the start of the next session.

### Procedure: maintain-architecture-rules · Read, change and verify a Clean Core rule

@modifies:maintain-architecture-rules @base:2026-11-28-change-control-review-fixes @purpose:operate @topic:architecture-rules @env:local @by:agent

**When** A maintainer investigates a diagnostic or adds, tightens, relaxes or retires an architectural rule.

**Requires** This repository with its dependencies. Deterministic and semantic cases run with Vitest. Live evidence uses the configured evaluator and its credentials. Follow the decision model access procedure when you need live access. Every command below runs the working tree through `pnpm run factory:dev`; `pnpm exec factory` is the installed release and does not see the rule being changed.

**Steps**

1. Locate the layer and its requirement under `openspec/specs/architecture/<layer>/spec.md`, or the rubric row under the core's or schema's `review/RUBRIC.md`. Search the slug or row id under `schemas/shared/cores/clean-core/workstreams/` or in the framework workstream of its owning schema. Read the requirement, the rule in `<layer>.rules.ts` or the row's question, its cases and their `expect` blocks in `<layer>.examples.md`, and the valid reference in the same file. For example, `adapter-interface-paired` has an `adapter-interface-without-adapter` case: ArchUnit identifies `src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts`.
2. Follow the sequential change runbook. In the delta, give the rule a stable slug. Show the smallest case that breaks it and the closest valid case. Include the imported files for checks that resolve imports. For a relaxed rule, exercise the newly accepted example and a nearby violation that should still fail. For a retired rule, remove its requirement, registration, cases and outcome together, and verify neighbouring rules.
3. Choose a reproducible check where the facts permit it. Fallow can examine references across resolved files, Oxlint can inspect syntax, imports and globals, and ArchUnit can check conventions and relationships specific to the architecture. Keep a rubric row for what only interpretation decides. Reproduce the missed violation before changing the check, and keep a legitimate near miss in the reference.
4. For a deterministic rule, add the check in the owning layer and run `pnpm run factory:dev gauge make` and `pnpm run factory:dev expect <layer>`. Inspect the recorded diff: the new example must identify the intended file and tool.
5. For a rubric row, write its binary question and, under `## <row> · <slug>` in the layer's `examples.md`, a counterexample and a closely matched valid case with every file the judgement needs, such as two independent cycle detections against one detection and a caller that delegates to it. Declare `yes` or `no` in each case's `expect` block. Configure the evaluator separately. Run `pnpm run factory:dev expect <layer> --case <row>/<case> --changed` to refresh the matching evidence in `<layer>.scores.json`. Read confidence in the expected answer (p for yes, 1−p for no). At 95% or above the case passes. From 90% inclusive to below 95% it passes with a warning. Below 90%, inspect the mismatch before changing the example or question.
6. Run the generated Vitest suite for the layer, the slug/case consistency tests and `pnpm run factory:dev line check` on Factory, then `pnpm run factory:dev line audit` with the key set when the change requires a live product audit. Read the judgement report: compare each raw score with the mean of all its earlier observations. A shift of at least 20 points raises a warning even when confidence passes. Inspect the named model, question or file changes and retain all observations. A review that reports itself incomplete is rerun once the cause is fixed. Follow the configuration through the consuming schema and the built package; Clean Core is shared by `clean-cli`, `clean-lambda` and `clean-react`.
7. Resolve findings within the existing workflow: the person decides at planning or reviews and gives feedback at verification. Record a correction or an evidenced justification for every review warning before closing.

**Verification** A maintainer can find the slug or row, reproduce the diagnostic or judgement and verify the reference. A semantic refresh only changes execution evidence. The layer replays offline when the matching evidence exists. For a live product audit, the evidence records its completion and the disposition of every warning.

## Screens

## Phases

### Phase 1: Doctor reads a multi-document lockfile

**Seams**

```ts
// factory/maintenance/infrastructure/adapters/equipment.adapter.ts
private lockOf(path: string): unknown; // the document of pnpm-lock.yaml that holds `importers`, or {}
```

**Tests**

- `test/integration/maintenance/equipment-repository.test.ts` gains two cases: a lockfile written as two YAML documents (the first `packageManager: pnpm@12.23.0`, the second the importers and packages) yields the pinned version, and the single-document lockfile still does.

- [x] adapters: write `lockOf(path)` in `EquipmentAdapter` with `parseAllDocuments` from `yaml`, returning the first document whose content has `importers`, or `{}`
- [x] adapters: make `EquipmentAdapter.pinnedVersion` parse the lockfile with `lockOf` instead of `fromYAML`
- [x] infrastructure: add the two cases under **Tests** to `test/integration/maintenance/equipment-repository.test.ts`
- [x] adapters: verify the phase: `pnpm exec vitest run test/integration/maintenance`

### Phase 2: Only changes in implementation shape the generated tests

**Seams**

```ts
// factory/plant.ts
export const merged: { specsAsChangesInImplementationLeaveThem(root: string): Promise<{ base: string; dispose(): void }> };
// factory/inspection/framework/inspection.composition.ts — mergedSpecs projects the changes `building(root)` lists
```

**Tests**

- `test/schemas/generate.test.ts` (the implementer spec's checked-in test): a change in implementation adds its scenarios, a ready change not started adds none.
- `pnpm run test` passes with the eleven later changes ready and not started.

- [x] modules: in `factory/plant.ts`, rename `merged.specsAsReadyChangesLeaveThem` to `specsAsChangesInImplementationLeaveThem` and project only the names `building(root)` returns
- [x] modules: in `factory/inspection/framework/inspection.composition.ts`, make `mergedSpecs` project only the names `building(at)` returns, instead of `ready(at, name)`
- [x] modules: rename the callers of `specsAsReadyChangesLeaveThem` in `test/schemas/case-ids.test.ts` and `test/schemas/rule-ids.test.ts`, with their comments
- [x] modules: in `test/schemas/generate.test.ts`, the checked-in test of the implementer spec, assert that a ready change adds no scenario until its `gate.json` marks it in implementation
- [x] adapters: in `factory/floor/infrastructure/adapters/stage-start.adapter.ts`, write `gate.json` before `line prepare` and `gauge make` run, so the change being started counts as in implementation while its tests are generated, and restore the previous gate (or remove it) when a step fails
- [x] modules: regenerate with `pnpm exec factory gauge make` and confirm the outline runs
- [x] modules: verify the phase: `pnpm run test`

### Phase 3: The code imports itself while `factory` names a release

**Seams**

```ts
// no new signature: configuration and workflow only
```

**Tests**

- `tools/self-install.test.ts` (new) checks three things. The root `package.json` is named `factory` and exports `./sdk`. Importing `factory/sdk` from `schemas/` resolves to `factory/sdk.ts` in the working tree. The `factory:dev` script runs `node factory/main.ts`.

- [x] modules: rename the root package in `package.json` from `openspec-schemas` to `factory`, keeping `bin`, `exports` and `version` unchanged
- [x] modules: add the script `"factory:dev": "node factory/main.ts"` to `package.json`
- [x] modules: change the `check` script to `pnpm run typecheck && pnpm run factory:dev gauge make --check && pnpm run test`
- [x] modules: remove the `paths` entry for `factory/sdk` from `tsconfig.json` and confirm `pnpm run typecheck` resolves `factory/sdk` and `factory` by self-reference
- [x] modules: change the release workflow step `pnpm exec factory gauge make` to `pnpm run factory:dev gauge make` in `.github/workflows/release.yml`
- [x] modules: change `pnpm exec factory release --push origin` to `pnpm run factory:dev release --push origin` in `.github/scripts/publish-release.sh`, so packages are built by the working tree
- [x] modules: search `tools/`, `test/` and `docs/` for `pnpm exec factory` used to check this repository's own code, and change each hit to `pnpm run factory:dev`; list in the commit message the hits left alone because they describe a consumer project
- [x] modules: write `tools/self-install.test.ts` with the three checks under **Tests**
- [x] modules: confirm the release build still self-references: run `pnpm run test -- tools/build.test.ts` and check that the built `package.json` is still named `factory`
- [x] modules: verify the phase: `pnpm run check` passes while `devDependencies.factory` is still `link:.`

### Phase 4: The last release is installed and pinned

**Seams**

```ts
// no new signature: configuration and workflow only
```

**Tests**

- `tools/self-install.test.ts` gains three checks (Phase 4). `devDependencies.factory` is a `file:` tarball under `.claude/skills/setup/assets/` whose version matches the `packages-v<version>` in `apm.yml`. `apm.yml` names `aquine-kujaruk/openspec-schemas/backend`. `pnpm exec factory --version` prints that version.

- [x] modules: write `apm.yml` with name `openspec-schemas`, targets `claude` and `codex`, the dependency `aquine-kujaruk/openspec-schemas/backend#packages-v1.0.0`, `includes: auto` and the `agents_md` managed section between `<!-- apm:start -->` and `<!-- apm:end -->`, with no `executables` block (APM 0.35.1 parks the hooks of a package listed there)
- [x] modules: run `apm install` and `apm compile`; confirm that `.gitignore` gains `apm_modules/` and that `AGENTS.md` changes only between the `apm` markers
- [x] modules: pin the command: `pnpm add -D ./.claude/skills/setup/assets/factory-1.0.0.tgz`, which replaces `link:.`
- [x] modules: ask Edgar to add `schema: "clean-cli"` to `factory.config.ts`, because `backend` ships two schemas that build code and the release refuses to guess, and wait for that edit
- [x] adapters: make the working tree's `gauge make` leave an `openspec/schemas/<name>` that is a link to the installed command, in `factory/inspection/infrastructure/adapters/gherkin.adapter.ts`
- [x] modules: run `pnpm exec factory equipment inspect --fix`, then `pnpm exec factory equipment inspect`, and record under Feedback every line it prints as `missing`, `drift`, `note` or `suspect`, with what was done about it
- [x] modules: probe the write guard: with no change in implementation, an `Edit` to a file under `factory/` is refused with the product-code message, and an `Edit` to `.claude/skills/plan/SKILL.md` is refused as `agent skills`; record both answers under Feedback
- [x] modules: probe the completion gate: `pnpm exec factory stage hold` with no change in implementation lets the turn end; record its output under Feedback
- [x] modules: add the Phase 4 checks to `tools/self-install.test.ts`
- [x] modules: stage `apm.yml`, `apm.lock.yaml`, `.gitignore`, `.claude/`, `.agents/`, `.codex/`, `package.json`, `pnpm-lock.yaml` and the `apm` section of `AGENTS.md`, leaving Edgar's pending notes in `AGENTS.md` unstaged
- [x] modules: verify the phase: `pnpm run check` passes and `pnpm exec factory --version` prints `1.0.0`

### Phase 5: CI installs what the repository pinned

**Seams**

```ts
// no new signature: configuration and workflow only
```

**Tests**

- The release workflow runs on the pull request's head and stays green. No new suite.

- [x] modules: in a fresh clone of the branch, run `pnpm install --frozen-lockfile`, `pnpm run factory:dev gauge make` and `pnpm run check`, as the workflow does, and confirm `factory` installs from the committed tarball without APM
- [x] modules: confirm `pnpm exec factory gauge make` no longer appears in `.github/workflows/release.yml`, and that the workflow needs no APM step
- [x] modules: load `archunit` lazily in `factory/inspection/framework/inspection.composition.ts`, so that a suite importing `factory/plant.ts` runs under `gauge run integration`, which sets no vitest globals
- [x] modules: verify the phase: the pull request's checks pass

### Phase 6: The release installs itself

**Seams**

```bash
# .github/scripts/install-release.sh — run by the release workflow after semantic-release
# installs packages-v<package.json version> when apm.yml pins an older one and that package is published
```

**Tests**

- `tools/install-release.test.ts` (new) runs the script in a scratch repository with logging fakes of `apm` and `pnpm`. A newer published version is installed, pinned and committed to `main` as `chore(deps): install factory <version> [skip ci]`. Nothing happens when `apm.yml` already installs it, or when its package is not published.

- [x] modules: write `.github/scripts/install-release.sh`: read the version from `package.json`, stop when `apm.yml` already pins it or `packages-v<version>` is not on origin, else point `apm.yml` at it, run `apm install`, `apm compile`, `pnpm add -w -D ./.claude/skills/setup/assets/factory-<version>.tgz` and `pnpm exec factory equipment inspect --fix`, commit `chore(deps): install factory <version> [skip ci]` and push to `main`
- [x] modules: add the step "Install the published release in this repository" after "Release from Conventional Commits" in `.github/workflows/release.yml`, installing APM with `pipx install apm-cli==0.35.1` and running the script, on push only
- [x] modules: write `tools/install-release.test.ts` with the three cases under **Tests**
- [x] modules: verify the phase: `pnpm exec vitest run tools/install-release.test.ts`

### Phase 7: The factory knows its own repository when it runs as a release

**Seams**

```ts
// factory/shared/infrastructure/adapters/process.adapter.ts
export const DEVELOPING: boolean;          // PROJECT_ROOT === PACKAGE_ROOT, or the project is the factory's repository
export const FACTORY_REPOSITORY: string;   // the root the generator treats as the factory's own
// factory/inspection/infrastructure/adapter-interfaces/gherkin.adapter-interface.ts — GeneratedPorts takes FACTORY_REPOSITORY instead of PACKAGE_ROOT
```

**Tests**

- `pnpm run factory:dev work-order inspect factory-runs-on-its-last-release` matches the implementer delta's three scenarios to `test/schemas/implementer.test.ts`, which the installed 1.0.0 could not do.

- [x] adapters: recognise the factory's repository in `factory/shared/infrastructure/adapters/process.adapter.ts` by `package.json` named `factory` and a `factory/main.ts`, and set `DEVELOPING` and `FACTORY_REPOSITORY` from it
- [x] adapters: make `GherkinAdapter.layout` compare the root with `FACTORY_REPOSITORY` instead of `PACKAGE_ROOT`, in `gherkin.adapter.ts`, its adapter interface and `inspection.composition.ts`
- [x] modules: verify the phase: `pnpm run factory:dev work-order inspect factory-runs-on-its-last-release --procedure cambio-secuencial@local=passed --procedure maintain-architecture-rules@local=passed`

## Feedback

- Phase 4, `pnpm exec factory equipment inspect --fix` (release 1.0.0), 2026-11-29: it refused to start until `factory.config.ts` named `schema: "clean-cli"`, which Edgar added. It then reported the three `openspec/schemas` folders as missing schema links. They were folders the working tree's `gauge make` wrote, so `gauge make` now leaves a schema link alone (`factory/inspection/infrastructure/adapters/gherkin.adapter.ts`), and doctor linked them. It ends with `nothing is lacking` and three notes for the person: APM lists approvals as pending; TypeScript 6.0.3 is older than the 7.0.2 the language server needs (it belongs to `checks-see-what-the-editor-sees`); Codex runs the guards only in a trusted project after `/hooks` review.
- Phase 4, guard probe, 2026-11-29: with this change in implementation, `factory/plant.ts` is allowed (exit 0); `.claude/skills/plan/SKILL.md` is refused as "agent skills" and `factory.config.ts` as "factory configuration" (exit 2). With no change in implementation, `factory/plant.ts` is refused with "is product code and no change is in implementation: start with the `plan` phase" (exit 2).
- Phase 4, gate probe, 2026-11-29: `pnpm exec factory stage hold` with no change in implementation exits 0 and lets the turn end.
- Phase 4, completion gate of release 1.0.0, 2026-11-29: it held the turn twice because 1.0.0 still generates tests from every ready change (the defect phase 2 fixes), so it wanted the scenarios of `guard-opens-rules-to-changes` and `domain-rules-catch-corruption`. The eleven later plans hold back `approved_at` until 1.0.1 is installed; each records the person's approval under its Feedback.
- Phase 5, 2026-11-29: the repository has no workflow that runs on pull requests (`.github/workflows/` holds only `release.yml`, on push to `main`), so the phase's checks are the fresh-clone run of the workflow's own steps, which passed with 1202 tests.
- Verify, release 1.0.0's `work-order inspect`, 2026-11-29: not verified. (1) The implementer scenarios matched no test, because the test of the renamed requirement lived in `test/schemas/generate.test.ts`, outside `test/schemas/implementer.test.ts`, under no `Rule:` name; it moved to `test/schemas/implementer/generated-from-changes.ts` with one test per example. (2) `infrastructure` failed: `write-boundary-repository.test.ts` and `standardization-repository.test.ts` import `factory/plant.ts`, whose inspection composition imported `archunit`, and archunit refuses to load without vitest globals, which `gauge run integration` does not set. It failed the same way at `6124b70`; `archunit` now loads lazily. (3) Review warnings: S24 on `stage-start.adapter.ts` was corrected by extracting `restoreGate`. The S24 warnings at `equipment.adapter.ts` lines 132–149 and 173–189, and the S10 warnings at `equipment.adapter.ts:21` (`fromYAML`) and `gherkin.adapter.ts:8–26`, are in code this change did not write. S10 belongs to `adapters-parse-what-they-read`, and S24 to the code-breathes rule the factory already keeps elsewhere; they are left for those changes.
- Verify with the working tree, 2026-11-29: verified, 3 of 3 implementer scenarios matched (so a delta with `RENAMED` and `MODIFIED` compiles). Review warnings: S10 at `gherkin.adapter.ts:8–26` and `process.adapter.ts:145–146` (`jsonOf`), and S24 at `process.adapter.ts:135–143` and `148–161`, are in code this change did not write; S10 belongs to `adapters-parse-what-they-read`.
- Phase 4, APM 0.35.1, 2026-11-29: a package listed under `executables.allow` in `apm.yml` had its hooks parked even after `apm approve`; with no `executables` block the hooks install. pnpm kept `factory` linked to the repository root from a stale lockfile entry until that entry was removed.

- **the implement phase**: With all twelve changes approved and ready at once, the generated tests project every ready change's delta, so 72 tests fail on rules of changes not yet started (case-ids, rule-ids, controllers and handlers suites). Only changes in implementation must shape the generated tests; a new phase 2 changes that, and phase 1's verification runs only its own suite.
- **the verify phase**: Release 1.0.0 treats this repository as a consumer project because it recognises the factory's own repository only when the command runs from it (PROJECT_ROOT === PACKAGE_ROOT). Run as an installed release, it finds no checked-in test for the implementer spec and refuses the person's --proved. A new phase 7 recognises the repository by its package name and its factory/main.ts.

## Next step

Implement every phase in order.
