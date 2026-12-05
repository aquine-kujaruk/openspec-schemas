---
name: gate-waits-on-work-in-flight
description: The completion gate stops re-prompting a main agent whose phase is being built by a helper or waits on the person, and holds only the session that started the stage.
created_at: 2026-12-05
created_by: Edgar
schema: clean-backend
approved_at: 2026-12-05
---

# The gate waits on work in flight

## Goal

A main agent can tell the completion gate what its phase waits on: a helper that is building it, or the person, who must take the next task. The gate then lets that agent end its turn without re-prompting while the checks pass. It still reports failing checks, and it re-prompts once the helper finishes or the person's task is ticked. The gate also holds only the session that started the stage, so a session sharing a checkout is no longer held by another session's change. The linked change `implement-declares-work-in-flight` teaches the `implement` skill to declare the wait.

## Findings

- `factory stage hold` (the Stop hook, `schemas/shared/hooks/guards.json`) judges every change that `buildingWorkOrders` lists: a change under `openspec/changes/` whose `.openspec.yaml` has `x-stage` and that validates ready (`ListBuildingWorkOrdersUseCase`, `factory/floor/application/use-cases/list-building-work-orders.use-case.ts`). It does not look at which session started the stage (read 2026-12-05).
- With passing checks and a task pending, `HoldStageUseCase` always refuses the main agent with `<change>: continue <phase> — <task>` (`BuildingStageEntity.continuation`, `factory/inspection/domain/entities/building-stage.entity.ts`). The hold record (`hold.json` in the factory state, `FactoryStateAdapter.fileOf`) has `phase`, `failures`, `waitingFor` (`the agent` or `the person`) and `findings`. `waitingFor: "the person"` is set only after three failures in a row (read 2026-12-05).
- mau session `9c2ee896`, 2026-12-04 23:12–23:34 UTC: the main agent delegated Phase 3 of `api-chatgpt-connector` to a subagent. The gate refused it 7 times while the subagent built the phase. 5 of those were `continue Phase 3: … add readOnly?: boolean …` with passing checks. At 23:20 the gate caught a real failing integration test, and the main agent redirected the subagent (transcript, read 2026-12-05).
- mau session `134eafae`, 2026-12-03 20:13–20:14 UTC: the gate refused 3 times with `cloud-workspace: … Run the procedure cloud-session with the person`, a step only the person could take in claude.ai (transcript, read 2026-12-05). On 2026-12-03 13:06 the same session was refused twice while Codex Work built Phase 1 of `api-cloud-production` in the same checkout.
- mau session `d4416e8c`, 2026-12-04 08:12:43 UTC: the gate refused with `adapt-to-rules-2-1-0: verify the change`, a change that another session was archiving in the same checkout. mau commit `7755843` archived it at 08:13:03 UTC (`git log`, read 2026-12-05).
- `stage start` already writes the hold record: `StageStartAdapter.prepareStage` writes `{ phase, failures: 0, waitingFor: "the agent", findings: [] }` to `hold.json` (`factory/floor/infrastructure/adapters/stage-start.adapter.ts`, read 2026-12-05).
- The gate reads the hook's JSON input (`input: true` on `stage hold`, `factory/inspection/framework/handlers/inspection.routes.ts`). Claude Code passes `session_id` in that input. It also exposes the same id to the commands an agent runs as `CLAUDE_CODE_SESSION_ID`, and its subagents share it. Probe: in this session, `CLAUDE_CODE_SESSION_ID` began `e299d84e`, the id of this session's transcript (2026-12-05).
- Codex passes `session_id` to its hooks, but the environment of its recent sessions names only `CODEX_HOME`, `CODEX_INSTALL_DIR` and `CODEX_NON_INTERACTIVE` (`~/.codex/sessions/2026/11/*/rollout-*.jsonl`, read 2026-12-05). So under Codex, `stage start` records no owner and the gate keeps today's behaviour for that change.
- A Stop hook's output reaches the agent only when the hook refuses. An allowed finish with warnings is not shown to the model (Claude Code hooks contract, 2026-12-05).

## Decisions

- The wait is declared with a new command, `factory stage wait <change> --on helper|person`, in the inspection module next to `stage hold`, because it writes the hold record that the gate reads. The discarded option was for the gate to detect delegation on its own by reading the transcript, which depends on each agent's transcript format. @by:agent
- A wait on a helper lasts until a helper's gate (`stage hold --helper`) passes for that change, or until the phase changes. A wait on the person lasts until the task it named is ticked. The discarded option was a time limit, which re-prompts a slow helper or a person who is away. @by:agent
- While a helper builds, failing checks still refuse the main agent, but a set of findings already reported in that wait does not refuse it again, and a refusal while waiting on a helper does not count toward the three-attempt handoff. The helper's own gate holds the helper to the same checks. The discarded options were to refuse on every failure, which hands the change to the person after three turns of a helper's half-done work, and to stop reporting failures while a helper builds, which loses the regression the gate caught at 23:20 in session `9c2ee896`. @by:agent
- While the person is awaited, a failing check refuses and counts as it does today: nobody else is building, so the failure is the agent's. @by:agent
- The owner of a stage is the agent session that ran `stage start`. It is kept in the hold record, which lives in the factory state of that checkout, outside the repository. The discarded option was `x-owner` in `.openspec.yaml`: it would travel with the branch, so a new checkout of the same change (a cloud session, a worktree) would never be held. @by:agent
- A change with no recorded owner holds every session, as today, so a project whose agent exposes no session id loses nothing. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

### Decision: phases-in-one-run · A started implementation builds every pending phase in one run

@modifies:phases-in-one-run @base:2026-11-17-carry-approved-plans-through-verification @area:product @topic:flow @applies:phases @enforced:implement-skill,completion-gate @basis:no-fork @by:agent

The main agent SHALL start in the checkout of the approved plan, build its pending phases in order, close each with its verification task and continue through verification. On an attempted stop, a passing phase with pending work SHALL return the next action, unless the main agent declared with `factory stage wait` that the phase waits on a helper building it or on the person. Feedback, a check that repeatedly fails, input only the person can give and a phase a helper is building remain valid stops. The completion gate SHALL hold only the session that started the stage, when the stage records one.

**Why** The person already approved the ordered work. The recorded incident required a further prompt after a passing phase. A main agent that hands a phase to a helper, or waits on the person, was re-prompted on every turn while the work was in hand, and a session was held by another session's change in the same checkout (mau, 2026-12-03 and 2026-12-04).

**Alternatives** Detecting delegation from the agent's transcript, which ties the gate to each agent's transcript format. No change to the gate, which keeps the re-prompts. No option changes what the product can do or for whom: the gate still holds the same checks.

**Consequences** The implement skill must declare the wait (linked change `implement-declares-work-in-flight`). A change started by an agent that exposes no session id holds every session in that checkout, as before.

## Procedures

## Screens

## Phases

### Phase 1: A stage knows the session that started it

**Proves** factory/floor/start-stage

This change touches the factory side. The linked schemas change (`implement-declares-work-in-flight`) starts after Phase 2, because the skill it writes names the new command.

The hold record gains the owner and the wait. Every writer of the record keeps both fields: `stage start` writes `owner` and no wait, and the gate keeps whatever it read.

```ts
// factory/inspection/domain/schemas/stage-hold.schema.ts
const StageAwaitingSchema = z.object({
  /** Who the phase waits on. */
  waitsOn: z.enum(["a helper", "the person"]),
  /** The phase being built when the wait was declared. */
  phase: z.string(),
  /** The first pending task when the wait was declared. */
  task: z.string(),
  /** Findings already reported while waiting on a helper. */
  reported: z.array(z.string()).default([]),
});

export const StageRecordSchema = z.object({
  phase: z.string().optional(),
  failures: z.number(),
  waitingFor: z.enum(["the agent", "the person"]),
  findings: z.array(z.string()),
  /** The agent session that started the stage; absent when the agent exposes none. */
  owner: z.string().optional(),
  awaiting: StageAwaitingSchema.optional(),
});
```

These two tasks go in series:

- [x] app-domain: add `StageAwaitingSchema`, `StageAwaitingParams` and the optional `owner` and `awaiting` fields of `StageRecordSchema` in `factory/inspection/domain/schemas/stage-hold.schema.ts`, with `owner?: string` added to `BuildingStageSchema` too.
- [x] infrastructure: keep `owner` and `awaiting` in `GateRecordResponseSchema` of `factory/inspection/infrastructure/adapter-interfaces/stage-hold.adapter-interface.ts`, so that a record written with them reads back whole.

`stage start` learns the session from the environment the agent gives the commands it runs. The controller reads it, so that the use case and the adapter stay free of any agent's names.

```ts
// factory/floor/infrastructure/adapter-interfaces/stage-start.adapter-interface.ts
export type StagePreparation = { code: boolean; line?: string; owner?: string };
```

- [x] infrastructure: add `owner?: string` to `StagePreparation` in `factory/floor/infrastructure/adapter-interfaces/stage-start.adapter-interface.ts`.
- [x] adapters: write `owner` into `hold.json` in `StageStartAdapter.prepareStage` of `factory/floor/infrastructure/adapters/stage-start.adapter.ts` when the preparation carries one, and write no `owner` key otherwise.
- [x] backend-framework: read the session in `FloorController` of `factory/floor/framework/controllers/floor.controller.ts` from `CLAUDE_CODE_SESSION_ID` and pass it as `owner` to the stage preparation; without it, pass none.
- [x] app-domain: run `pnpm run factory:dev gauge make` to regenerate `test/acceptance/floor/start-stage.feature.test.ts` from the delta spec.
- [x] app-domain: write the steps `agentExposesSession` and `stageRecordsOwner` in `test/acceptance/floor/start-stage.feature.steps.ts`: the agent exposes `session s-1` or nothing, and the hold record names `s-1` or no owner.

Run `pnpm run test:changed` after each task, then close the phase with the factory check.

- [x] Verify the phase with `pnpm run check:factory`.

### Phase 2: The agent declares what a phase waits on, and the gate respects it

**Proves** factory/inspection/await-stage, factory/inspection/hold-stage

`stage wait` is its own use case. It refuses a change that is not in implementation, and it records the wait against the phase and the first pending task the stage shows now.

```ts
// factory/inspection/application/use-cases/await-stage.use-case.ts
export class AwaitStageUseCase {
  constructor(records: StageHoldRepositoryInterface);
  /** Records that the started phase of `stage` waits on `waitsOn`; throws QualityException when the stage has no pending task. */
  execute(stage: BuildingStageParams, waitsOn: "a helper" | "the person"): Promise<StageAwaitingParams>;
}
```

- [x] app-domain: add `awaitingOf(waitsOn)` to `BuildingStageEntity` in `factory/inspection/domain/entities/building-stage.entity.ts`, returning the wait on the next phase and its first pending task, and throwing `QualityException` when no task is pending.
- [x] app-domain: write `AwaitStageUseCase` in `factory/inspection/application/use-cases/await-stage.use-case.ts`: it reads the record, sets `awaiting` from `awaitingOf` and saves it, keeping `owner`.
- [x] backend-framework: add the source `wait: { command: "stage wait", usage: "stage wait <change> --on <helper|person>: records that the phase being built waits on a helper or on the person" }` and its route to `factory/inspection/framework/handlers/inspection.routes.ts`.
- [x] backend-framework: add `InspectionController.wait` in `factory/inspection/framework/controllers/inspection.controller.ts`. It finds the change among `loadStages`, refuses as `invalid` when the change is not in implementation or `--on` is neither `helper` nor `person`, and prints `<change>: <phase> waits on <a helper|the person> until <its end>`.

The gate decides per change, in this order: a change owned by another session is skipped; the harness and feedback rules stay as they are; then the wait shapes the verdict.

```ts
// factory/inspection/application/use-cases/hold-stage.use-case.ts
execute(helper: boolean, building: StageInspection[], session?: string): Promise<StageHoldOutcome>;
```

```ts
// factory/inspection/domain/entities/building-stage.entity.ts
/** The wait still holds: same phase for a helper, same first pending task for the person. */
isAwaiting(awaiting: StageAwaitingParams | undefined): boolean;
/** The notice a held-back continuation becomes while the phase waits. */
awaitingNotice(awaiting: StageAwaitingParams): string;
/** The stage belongs to another session than the one finishing. */
isOwnedElsewhere(session: string | undefined): boolean;
```

- [x] app-domain: add `isAwaiting`, `awaitingNotice` and `isOwnedElsewhere` to `BuildingStageEntity` in `factory/inspection/domain/entities/building-stage.entity.ts`. `isOwnedElsewhere` is true only when both the stage's `owner` and the session are known and differ.

`HoldStageUseCase.execute` changes in these places, all in one file:

1. It skips a stage for which `isOwnedElsewhere(session)` is true.
2. With checks passing, a main agent whose record `isAwaiting` is allowed. The reason is `awaitingNotice`, in place of the continuation. A wait that no longer holds is cleared from the record.
3. A helper whose checks pass clears a wait on `a helper`.
4. With checks failing and a wait on `a helper`, findings equal to `awaiting.reported` allow the main agent. New findings refuse it once, are stored in `awaiting.reported`, and leave `failures` unchanged.
5. With checks failing and a wait on `the person`, the three-attempt handoff applies as today.
6. Every `saveRecord` keeps `owner` and, unless cleared above, `awaiting`.

- [x] app-domain: apply those six rules in `HoldStageUseCase` of `factory/inspection/application/use-cases/hold-stage.use-case.ts`.
- [x] backend-framework: pass `request.input.session_id`, when it is a string, as `session` from `InspectionController.gate` in `factory/inspection/framework/controllers/inspection.controller.ts`, and add the record's `owner` to each stage that `loadStages` builds.
- [x] app-domain: run `pnpm run factory:dev gauge make` to regenerate `test/acceptance/inspection/hold-stage.feature.test.ts` and `test/acceptance/inspection/await-stage.feature.test.ts` from the delta specs.
- [x] app-domain: write the steps `phaseAwaits`, `findingsAlreadyReported`, `awaitedEventHappened`, `stageStartedBy` and `sessionFinishing` in `test/acceptance/inspection/hold-stage.feature.steps.ts`, seeding the record's `awaiting` and `owner` in `InMemoryStageHoldRepository` and passing the session to `execute`.
- [x] app-domain: write the steps of `test/acceptance/inspection/await-stage.feature.steps.ts`: `changeInState`, `declareWait` and `waitOutcome`, over `AwaitStageUseCase` and the in-memory repository.
- [x] Add `stage wait` to `docs/flow.md` beside the completion gate: what it records, when each wait ends, and that the gate holds only the session that ran `stage start`.

Run `pnpm run test:changed` after each task, then close the phase with the factory check.

- [x] Verify the phase with `pnpm run check:factory`.

## Feedback

- **the verify phase**: The modules and backend-framework checks failed on the new code: blank lines around multi-line statements, identifiers shorter than three letters, one use case per controller method, an unused export. Fixed in the code with no change to a decision or to a delta spec: the awaited party is named waitsOn instead of on, the session reaches the check through HoldStageSaga so that InspectionController.gate executes one saga, and StageAwaitingSchema is not exported.

## Next step

Approve the plan, then implement Phase 1 and Phase 2, then the linked change `implement-declares-work-in-flight`, then verify, archive and merge both.
