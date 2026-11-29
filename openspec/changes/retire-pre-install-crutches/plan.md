---
name: retire-pre-install-crutches
description: Removes what compensated for this repository not having the factory installed, and makes the installed release measure the factory's own repository with the working tree's tools, while it keeps deciding with its own.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# Retire the crutches of a repository without its factory installed

## Goal

Until `factory-runs-on-its-last-release`, this repository ran the factory from its own working tree and had no skills, guard or gate installed. Several instructions and code paths compensated for that, and some now mislead or break. After this change:

- The instructions treat this repository like any project that has the factory installed.
- The guard and the gate still decide with the installed release.
- What the release measures in the factory's own repository (generated tests, checks after archiving, the commands a stage runs) it measures with the working tree's command, as `pnpm run check` already does, so the release and the working tree stop disagreeing about generated tests.
- The workarounds this transition needed are undone: the eleven plans whose `approved_at` was held back, and the `AGENTS.md` note on pnpm 12.

## Findings

- `schemas/shared/phases/implement/SKILL.md` line 10 says "In a consumer, check installed hooks with `pnpm exec factory equipment inspect`. In the factory source repository, follow CONTRIBUTING.md." This repository is now a consumer of its own release. Source: that file, 2026-11-29.
- `CONTRIBUTING.md` line 81 says to run `gauge make` once after cloning, "since `openspec/schemas` is not in git and the specification tool reads this repository's schemas from there", and that "the repository's own changes are opened with `spec-plan`". `openspec/schemas` now holds links to the installed release, which `equipment inspect --fix` creates. Changes to `factory/` need `clean-cli`, because the guard opens product code only to a schema that builds it. Source: that file; `factory-runs-on-its-last-release`, Phase 4 feedback, 2026-11-29.
- `runFactory` (the `self` every stage, gate and archive step uses) runs `join(PACKAGE_ROOT, "factory", "main" + SOURCE_EXT)`, that is, the installed release's command, even in the factory's repository. Source: `factory/shared/infrastructure/adapters/process.adapter.ts` lines 148–161, 2026-11-29.
- During `factory-runs-on-its-last-release`, release 1.0.0's completion gate ran its own `gauge make --check`. It projected the deltas of every ready change, while the working tree projected only the change in implementation, and it held the turn twice. The workaround was to hold back `approved_at` on the eleven later plans. Source: that change's Feedback, 2026-11-29.
- Release 1.0.0 recognised the factory's repository only when it ran from it. `factory-runs-on-its-last-release` fixed that with `FACTORY_REPOSITORY`, so from release 1.0.1 the installed command sees this repository as the factory's. Source: `process.adapter.ts`, `gherkin.adapter.ts`, 2026-11-29.
- `AGENTS.md` holds the note "Pendiente: avisar a Edgar al empezar" on `factory doctor` and pnpm 12, to be deleted once the fix is published. `factory-runs-on-its-last-release` carries the fix. Source: `AGENTS.md`, 2026-11-29.
- The person asked that whatever this change of installation left obsolete, which used to force the work to be done right while nothing was installed, be dealt with too. Source: the person, 2026-11-29.

## Decisions

- In the factory's repository, `self` runs the working tree's `factory/main.ts`; everywhere else it runs the installed command as before. The guard is not affected: the agent's hook calls `pnpm exec factory write authorize`, which is the release. Running the release's own generator in its own repository was discarded: it is one release behind the code it checks. @by:agent
- The eleven held-back approvals are restored in this change, after release 1.0.1 is installed, because 1.0.1 projects only the changes in implementation. @by:agent
- `CONTRIBUTING.md` says that after cloning, `pnpm install` and `pnpm exec factory equipment inspect --fix` set the repository up, and that changes go through the same five skills as any project. @by:agent

## Open questions

## Architecture decisions

### Decision: release-decides-working-tree-measures · In the factory's repository, the release decides and the working tree measures

@adds @area:production @topic:release @applies:repository,ci @enforced:self-runs-working-tree-test @by:person

In the factory's own repository, the installed release SHALL keep deciding through its guard and its completion gate. What those decisions measure (generated tests, the checks of a stage, the check after archiving) SHALL be measured with the working tree's command.

**Why** The release is one version behind the code it judges. Measuring with it made the gate and `pnpm run check` disagree about generated tests, and held the first change twice (2026-11-29).

**Alternatives** Measure with the release: discarded for that reason. Decide with the working tree too: discarded, because one edit would switch the guard off.

**Consequences** A broken working-tree generator fails the gate in this repository, as it fails `pnpm run check`.

## Procedures

## Screens

## Phases

### Phase 1: The instructions treat this repository as a project with the factory installed

**Seams**

```ts
// no new signature: instructions only
```

**Tests**

- `test/schemas/contributing.test.ts` (new): `CONTRIBUTING.md` no longer says that the repository's changes are opened with `spec-plan`, and names `pnpm exec factory equipment inspect --fix` as the step after cloning. The implement skill no longer names "the factory source repository".

- [x] modules: remove "In the factory source repository, follow CONTRIBUTING.md." from line 10 of `schemas/shared/phases/implement/SKILL.md`, keeping the consumer sentence for every project
- [x] modules: rewrite the end of line 81 of `CONTRIBUTING.md`: after cloning, `pnpm install` and `pnpm exec factory equipment inspect --fix` link `openspec/schemas` to the installed release; changes go through the five skills, with `clean-cli` for `factory/` and the schema the intention calls for otherwise
- [x] modules: write `test/schemas/contributing.test.ts` with the checks under **Tests**
- [x] modules: verify the phase: `pnpm exec vitest run test/schemas/contributing.test.ts`

### Phase 2: The release measures the factory's repository with the working tree

**Seams**

```ts
// factory/shared/infrastructure/adapters/process.adapter.ts
const runFactory: (root: string, args: string[], env?: NodeJS.ProcessEnv) => { status: number; output: string };
// runs join(FACTORY_REPOSITORY, "factory", DEVELOPING ? "main.ts" : `main${SOURCE_EXT}`)
```

**Tests**

- `test/schemas/process.adapter.test.ts` (new): in a scratch project named `factory` holding `factory/main.ts`, `self` runs that file; in a scratch project named otherwise, it runs the installed command.

- [x] adapters: make `runFactory` in `process.adapter.ts` run the working tree's `factory/main.ts` when `DEVELOPING`, and the installed command otherwise
- [x] adapters: write `test/schemas/process.adapter.test.ts` with the two cases under **Tests**
- [x] modules: confirm with `pnpm exec factory stage hold` (release 1.0.1 or later, installed) that the gate's generated-tests check now agrees with `pnpm run factory:dev gauge make --check`, and record its output under Feedback
- [x] modules: verify the phase: `pnpm run check`

### Phase 3: The transition's workarounds are undone

**Seams**

```ts
// no new signature
```

**Tests**

- `pnpm exec factory work-order validate <change>` prints `ready` for each of the eleven restored changes.

- [x] modules: confirm `pnpm exec factory --version` prints `1.0.1` or later before restoring anything
- [x] modules: restore `approved_at: 2026-11-29` in the front matter of the plans of `guard-opens-rules-to-changes`, `plan-tasks-small-and-checkable`, `names-say-what-they-are`, `domain-rules-catch-corruption`, `controllers-only-translate`, `checks-see-what-the-editor-sees`, `adapters-parse-what-they-read`, `plant-owns-its-areas`, `process-owns-its-work-centers`, `audit-without-services` and `factory-knows-no-schema`, and remove from each the Feedback line that held it back
- [x] modules: delete the section "Pendiente: avisar a Edgar al empezar" (the pnpm 12 failure) from `AGENTS.md`, keeping Edgar's other notes uncommitted
- [x] modules: verify the phase: `pnpm exec factory work-order validate guard-opens-rules-to-changes` prints `ready`

## Feedback

- `pnpm exec factory stage hold` (1.0.2) exited 2 and reported `the check of modules fails`. Fallow reported `test/unit/shared/infrastructure/adapters/process.adapter.test.ts: unit → adapters` and ArchUnit reported `unit-test-targets-core-file`. The gate reported no generated-test findings. `pnpm run factory:dev gauge make --check` passed after `pnpm run factory:dev gauge make` generated the missing local `clean-react` schema. Release 1.0.2 still runs its packaged CLI for the gate check.
- **the implement phase**: The adapter test cannot live under test/unit: the modules check (unit-test-targets-core-file, unit → adapters) admits only domain and application files there, and the adapters workstream has no product tests. It moves to test/schemas/process.adapter.test.ts, where the repository's other process.adapter tests already live.
- After moving the test, `pnpm exec factory stage hold` (1.0.2) exited 2 with its continuation message below. It reported zero generated-test findings, matching `pnpm run factory:dev gauge make --check` (exit 0). Release 1.0.2 ran its packaged generator.

  > retire-pre-install-crutches: continue Phase 2: The release measures the factory's repository with the working tree — modules: confirm with `pnpm exec factory stage hold` (release 1.0.1 or later, installed) that the gate's generated-tests check now agrees with `pnpm run factory:dev gauge make --check`, and record its output under Feedback

## Next step

Implement every phase in order, after the changes before it in the implementation order.
