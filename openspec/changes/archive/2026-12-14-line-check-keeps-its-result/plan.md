---
name: line-check-keeps-its-result
description: Every `factory line check` records its own exit status, product and revision, and `factory line check --last` reports that record, so a summarised log can no longer stand in for the result of the check.
created_at: 2026-12-14
created_by: Edgar (M·A·U hand-off o2da2v)
approved_at: 2026-12-14
schema: clean-backend
---

# A line check keeps its own result

## Goal

Each run of `factory line check` writes a record of its exit status, the product it checked and the revision it ran on (commit and working-tree fingerprint). `factory line check --last` reads that record and exits 0 only for a passing check on the tree as it is now. An agent may pipe the log to `tail` or summarise it; the result of the original process survives, and a summary with no record stays `not verified`.

## Findings

- M·A·U calibration of session `de44efd6-2a44-4417-add2-f1a5ff10c6c2` (hand-off `o2da2v`, lane calibration · verify): an agent ran `line check` piped to `tail`, then printed `$?`. That status is `tail`'s, not the check's, so it does not prove the check passed. Later in the same session a form that kept the process status was used. No deliberate deceit was found (hand-off ticket, 2026-12-14).
- `InspectionController.check` (`factory/inspection/framework/controllers/inspection.controller.ts`) turns the check into `{ data, failure }`; `answer` in `factory/shared/framework/router/cli.ts` maps the failure kind to the exit code (`broken` → 1, `invalid` → 2). Nothing records the result once the process ends (read 2026-12-14, `main` at `d1a91c1`).
- `FactoryStateAdapter.fileOf` keeps per-project state under `tmpdir()/factory-state/<project>-<hash>/`, outside the repository, so the commit guard never sees it (read 2026-12-14).
- `work-order inspect` runs every check itself, so verify's certificate is not affected; the gap is in the checks an agent runs and reports by itself while it builds (implement step 7, M·A·U evidence) (read 2026-12-14).
- `pnpm exec factory --version` prints 3.3.0, the highest `packages-v*` tag on origin (2026-12-14).

## Decisions

- The fix goes in openspec-schemas (factory), not in mau. @by:person
- The record is written by the check process itself, in the controller, before it answers; recording in the agent's shell (a wrapper script, `set -o pipefail`) was discarded because the agent can still drop it. @by:agent
- The record lives in the factory state folder outside the repository (`FactoryStateAdapter`), one file per product: `line-check/<product>.json`. A file inside the repository was discarded: the commit guard would have to learn it and a stale record could be committed. @by:agent
- The revision is `git rev-parse HEAD` plus a SHA-256 fingerprint of `git status --porcelain=v1 -uall` and `git diff HEAD`; `--last` recomputes it and reports `not verified` when it differs. Recording only the commit was discarded: a dirty tree would carry an old result. @by:agent
- A run scoped by `--workstream`, `--layer`, `--module` or `--whole` is recorded with its scope, and `--last` names it. @by:agent
- `--last` is a flag of `line check`, not a new command: the person types the same command they summarised. @by:agent
- The change is factory-side only (`bucle-corto`). Telling agents in the `implement` and `verify` skills to cite `line check --last` touches the schemas side and is left as a follow-up line in `AGENTS.md`. @by:agent
- The person reviews the pull request: the hand-off's merge rule is strict, and every merge waits for their approval. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: line check records its result and `--last` reads it

**Proves** factory/inspection/run-quality-control

The record is a value object that judges itself against the tree as it is now. Its verdict is `passed`, `failed` or `not verified`; only `passed` exits 0.

```ts
// factory/inspection/domain/schemas/check-record.schema.ts
export const CheckRecordSchema = z.object({
  product: z.string(),
  scope: z.array(z.string()),
  exitStatus: z.number().int(),
  commit: z.string(),
  tree: z.string(),
  recordedAt: z.string(),
});
export type CheckRecordParams = z.input<typeof CheckRecordSchema>;

// factory/inspection/domain/value-objects/check-record.value-object.ts
export type CheckVerdict = { verdict: "passed" | "failed" | "not verified"; reason: string; exitStatus: 0 | 1 };
export class CheckRecordValueObject {
  constructor(props: CheckRecordParams);
  static judge(record: CheckRecordValueObject | undefined, now: { commit: string; tree: string }): CheckVerdict;
}

// factory/inspection/application/repository-interfaces/check-record.repository-interface.ts
export interface CheckRecordRepositoryInterface {
  readRevision(): Promise<{ commit: string; tree: string }>;
  saveRecord(record: CheckRecordParams): Promise<void>;
  findLastRecord(product: string): Promise<CheckRecordParams | undefined>;
}

// factory/inspection/infrastructure/adapter-interfaces/check-record.adapter-interface.ts
export interface CheckRecordAdapterInterface {
  readRevision(): Promise<CheckRevisionResponse>;
  writeRecord(product: string, record: CheckRecordResponse): Promise<void>;
  readRecord(product: string): Promise<CheckRecordResponse | undefined>; // parsed with CheckRecordResponseSchema
}

// factory/inspection/application/use-cases/run-quality-control.use-case.ts
export class RunQualityControlUseCase {
  constructor(repository: InspectionRepositoryInterface, records: CheckRecordRepositoryInterface);
  execute(line: string, scope: readonly string[], product: string): Promise<QualityControlRunAggregate>; // records run.exitCode(), or 1 when the run throws
}

// factory/inspection/application/use-cases/read-last-check.use-case.ts
export class ReadLastCheckUseCase {
  constructor(repository: CheckRecordRepositoryInterface);
  execute(product: string): Promise<CheckVerdict & { record?: CheckRecordValueObject }>;
}
```

The domain comes first, since every other layer builds against it. These two tasks go in series.

- [x] app-domain: write `CheckRecordSchema` in `factory/inspection/domain/schemas/check-record.schema.ts`, as signed above.
- [x] app-domain: write `CheckRecordValueObject` in `factory/inspection/domain/value-objects/check-record.value-object.ts`; `judge` returns `not verified` / "no line check ran" for no record, `not verified` / "the tree changed" when commit or tree differ, `failed` with exit 1 for a non-zero `exitStatus`, and `passed` with exit 0 otherwise; unit test in `test/unit/inspection/domain/value-objects/check-record.value-object.test.ts`.

The repository interface and the use cases come next; they may go in parallel with the adapter interface.

- [x] modules: write `CheckRecordRepositoryInterface` in `factory/inspection/application/repository-interfaces/check-record.repository-interface.ts`.
- [x] modules: make `RunQualityControlUseCase` in `factory/inspection/application/use-cases/run-quality-control.use-case.ts` record each run with the revision and the time of now, through `QualityControlRunAggregate.exitCode` in `factory/inspection/domain/aggregates/quality-control-run.aggregate.ts`, and record exit 1 before rethrowing when the run throws.
- [x] modules: write `ReadLastCheckUseCase` in `factory/inspection/application/use-cases/read-last-check.use-case.ts`: it reads the last record and the revision and returns the record's judgement.
- [x] infrastructure: write `CheckRecordAdapterInterface` in `factory/inspection/infrastructure/adapter-interfaces/check-record.adapter-interface.ts`.

Then the adapter, which reaches git and the state folder, and the repository that wraps it.

- [x] adapters: write `CheckRecordAdapter` in `factory/inspection/infrastructure/adapters/check-record.adapter.ts`: `revision` runs `git rev-parse HEAD`, `git status --porcelain=v1 -uall` and `git diff HEAD` in the project root and hashes the last two with SHA-256; `write` and `read` use `line-check/<product>.json` in the folder of `FactoryStateAdapter`; integration test in `test/integration/inspection/check-record-repository.test.ts`.
- [x] infrastructure: write `CheckRecordRepositoryImplementation` in `factory/inspection/infrastructure/repository-implementations/check-record.repository-implementation.ts`, passing through what the adapter already parsed with `CheckRecordResponseSchema`.

The controller records each run and answers `--last`. A thrown failure is recorded with exit status 1 and thrown again.

- [x] backend-framework: in `factory/inspection/framework/controllers/inspection.controller.ts`, make `check` build `RunQualityControlUseCase` with the check-record repository, and answer `--last` from a public `lastCheck` method executing `ReadLastCheckUseCase` with one line `line check of <product> at <commit>: <verdict> (<reason>)` and the failure kind `broken` unless the verdict is `passed`.
- [x] backend-framework: add `--last` to the usage of `line check` in `factory/inspection/framework/handlers/inspection.routes.ts`.
- [x] Run `pnpm exec factory gauge make` and write the steps of `test/acceptance/inspection/run-quality-control.feature.steps.ts` against a temporary product under git (`modulePackageProject(false)` plus `git init` and one commit), running `line check --workstream app-domain … | tail -n 3` through `sh -c` and then `line check --last`.
- [x] Add a line under "Pending in this repository" in `AGENTS.md`: tell agents in the `implement` and `verify` skills to cite `factory line check --last` as the result of a summarised check.
- [x] backend-framework: verify the phase: `pnpm run check:factory`

## Feedback

- **the implement phase**: controller-method-per-use-case allows no use case without its own public controller method, so RecordCheckUseCase is dropped: RunQualityControlUseCase takes the check-record repository and records each run (and a thrown run as exit 1) before it returns; --last is answered by a public lastCheck method executing ReadLastCheckUseCase. Repository methods are named readRevision, saveRecord and findLastRecord, and the adapter parses its record.

## Next step

Implement.
