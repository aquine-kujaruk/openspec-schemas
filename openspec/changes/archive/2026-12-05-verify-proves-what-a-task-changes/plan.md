---
name: verify-proves-what-a-task-changes
description: Verify proves a ticked task when one path it names changed, accepts a deleted, git-ignored or outside path, and trusts a task tagged `@unchanged`, so that a task can name what it reads without being sent back.
created_at: 2026-12-05
created_by: Edgar
schema: clean-backend
approved_at: 2026-12-05
---

# Verify proves what a task changes

## Goal

Verify stops sending a change back for paths a ticked task names but was never meant to change. A ticked task is proved when one path it names changed on the branch. It is also proved when every path it names is one the branch cannot show: deleted by that task, ignored by git, or outside the repository. A task tagged `@unchanged` (a check or a read) is proved without any change. The rule moves from the `implementer` spec into the use case that runs it, `factory/inspection/inspect-work-order`. The linked change `tasks-say-what-they-leave-unchanged` removes the old requirement, makes validation hold `@unchanged` to the same rule before and after ticking, and teaches the plan instruction.

## Findings

- `FinalInspectionEntity.taskProofs` (`factory/inspection/domain/entities/final-inspection.entity.ts`) demands that every backticked file path of a ticked task appear in `git diff --name-only <merge-base>` or in the untracked files (`FinalInspectionAdapter.changedPaths`, `factory/inspection/infrastructure/adapters/final-inspection.adapter.ts`). A path the task only reads, a path created and deleted on the branch, a git-ignored path and a path outside the repository all fail it (read 2026-12-05).
- The consolidated requirement "Verify checks every path a ticked task names" (`openspec/specs/implementer/spec.md`) already says a path passes when it "is gone when the task says it removes it", but the code only accepts a removed path that existed in the base (read 2026-12-05).
- mau verify findings of this kind, from the transcripts of 2026-12-03 and 2026-12-04 (read 2026-12-05):
  - Read, not written: `setup.sh` ("after `setup.sh`"), `tsconfig.json` (docs task), `apps/api/src/shared/framework/router/mcp.ts` ("following …"), `openspec/specs/api-legacy/…/spec.md` ("every row of …"), `framework.exceptions.json` ("from …"), `apps/api-legacy/test/acceptance/framework` ("move … from …").
  - Created and deleted on the branch: `apps/web/src/desk/framework/controllers/system-map.stub.ts`.
  - Ignored by git: `.vercel/output/config.json`, written by a build command.
  - Needed no change: `apps/api/src/calibration/infrastructure/adapters/stored-session-source.adapter.ts` ("check that … changing nothing when it does"), and `e2e.config.ts`.
- The workaround agents used was to drop the backticks from the path the task reads (mau change `api-map-context`, Feedback, 2026-12-01). That breaks `task-names-target` once a task has no backticked name left, which is what mau's AGENTS.md reports as "checks `task-names-target` only on ticked tasks". The validator itself checks every task, ticked or not (`taskNamesTarget`, `schemas/spec-plan/validators/standard/validator.ts`, read 2026-12-05).
- `git check-ignore --stdin` names the paths git ignores, read from standard input (git 2.x, 2026-12-05).

## Decisions

- A task that names several paths is proved when one of them changed, because a task names its target and often the files it follows or reads. The discarded option was a tag on each read-only path, which makes every plan heavier for a rare false pass. The decision model's judgement that each task changes one thing, and the code review, still catch a task that changes fewer files than it should. @by:agent
- A deleted path is proved by being gone when the task says it deletes or removes it (`delete`, `deletes`, `remove`, `removes`, `removed`, `deleted`). This needs no git history, so it holds before the branch is committed. The discarded option was to search the branch's commits for the path, which misses work that is not committed yet. @by:agent
- A path outside the repository is one that starts with `/`, `~` or `../`. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person
- A task that names several paths passes when one of them changed. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Verify proves a task by what it changes

**Proves** factory/inspection/inspect-work-order

This change touches the factory side. The linked schemas change (`tasks-say-what-they-leave-unchanged`) starts after this phase, because it removes the `implementer` requirement and the test `test/schemas/implementer/task-proof.ts` that this phase replaces.

The domain decides with what the repository tells it about each named path. Two facts need git and the file system, so the repository gains two reads. Both receive only the paths the ticked tasks name.

```ts
// factory/inspection/application/repository-interfaces/final-inspection.repository-interface.ts
/** The given paths that git ignores. */
ignoredPaths(paths: string[]): Promise<string[]>;
/** The given paths that exist in the working tree now. */
presentPaths(paths: string[]): Promise<string[]>;
```

```ts
// factory/inspection/domain/entities/final-inspection.entity.ts
type PathFacts = { changed: string[] | undefined; known: string[] | undefined; ignored: string[]; present: string[] };
taskProofs(facts: PathFacts): TaskProofParams[];
/** Every file path the ticked tasks name, for the repository to look up. */
get namedPaths(): string[];
```

These tasks go in series:

- [x] infrastructure: add `ignoredPaths(paths)` and `presentPaths(paths)` to `FinalInspectionAdapterInterface` in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts`.
- [x] adapters: implement them in `FinalInspectionAdapter` of `factory/inspection/infrastructure/adapters/final-inspection.adapter.ts`: `ignoredPaths` runs `git check-ignore --stdin -z` in the project root over the paths that do not leave the repository, and returns none when git fails; `presentPaths` keeps the paths that exist under the project root.
- [x] infrastructure: add both reads to `FinalInspectionRepositoryInterface` in `factory/inspection/application/repository-interfaces/final-inspection.repository-interface.ts` and pass them through in `factory/inspection/infrastructure/repository-implementations/final-inspection.repository-implementation.ts`.
- [x] app-domain: add `namedPaths` and the new `taskProofs(facts)` to `FinalInspectionEntity` in `factory/inspection/domain/entities/final-inspection.entity.ts`. A task tagged `@unchanged` gets a proof with an empty `unchanged`. A named path is exempt when it starts with `/`, `~` or `../`, when it is in `ignored`, or when the task says it deletes or removes it and it is not in `present`. A task is proved when one named path was touched or every named path is exempt. Its `unchanged` lists the paths that are neither touched nor exempt when it is not proved, and is empty when it is.
- [x] app-domain: pass the facts in `InspectWorkOrderUseCase` of `factory/inspection/application/use-cases/inspect-work-order.use-case.ts`, reading `ignoredPaths` and `presentPaths` for `inspection.namedPaths`.
- [x] app-domain: keep `FinalInspectionEntity.pathsNamedIn` in `factory/inspection/domain/entities/final-inspection.entity.ts` from reading the tag `@unchanged` as a path.

With the domain in place, the acceptance test follows the delta spec.

- [x] app-domain: run `pnpm run factory:dev gauge make` to regenerate `test/acceptance/inspection/inspect-work-order.feature.test.ts` from the delta spec.
- [x] app-domain: write the steps `tickedTask` and `namedPathsState` in `test/acceptance/inspection/inspect-work-order.feature.steps.ts`, seeding `changed`, `known`, `ignored` and `present` in `InMemoryFinalInspectionRepository` for each state of the Examples.
- [x] infrastructure: add `ignored` and `present` to the seed of `test/acceptance/inspection/repositories/in-memory-final-inspection.repository.ts`, defaulting to none, so the other scenarios keep their results.
- [x] infrastructure: add a case to `test/integration/inspection/final-inspection-repository.test.ts`, beside the cases of `changedPaths`, that `ignoredPaths` names a path listed in a temporary repository's `.gitignore` and not a tracked one.

Run `pnpm run test:changed` after each task, then close the phase with the factory check.

- [x] Verify the phase with `pnpm run check:factory`.

## Feedback

- **the verify phase**: the whole-product check fails code-breathes in factory/inspection/domain/entities/final-inspection.entity.ts: taskProofs needs a blank line between statements around a multi-line one; fix it and verify again, the plan and the delta spec stay as they are

## Next step

Approve the plan, then implement Phase 1, then the linked change `tasks-say-what-they-leave-unchanged`, then verify, archive and merge both.
