---
name: verify-proves-tasks-by-kind
description: Verify proves each ticked task by the evidence its kind calls for — a diff, a command run that exits 0, or a passing check — instead of exempting checks, ignored files and deleted stubs on their word.
created_at: 2026-12-09
created_by: M·A·U calibration (hand-off olg6j0), for the person
schema: clean-backend
---

# Verify proves each ticked task by the evidence of its kind

## Goal

`work-order inspect` sorts every ticked task into a change, an artifact or a check, and proves it with the evidence of its kind: a path that differs on the branch, a command it names that verify runs and that exits 0, or the `@unchanged` command run and passing. A reworded task or a ticked box no longer closes a finding by itself, and the evidence file lists each task's kind, paths, command and exit code. Side: `factory` (bucle-corto); its linked change `verify-asks-task-evidence` carries the `schemas` side (skill and plan instruction).

## Findings

- Calibration of M·A·U (hand-off `olg6j0`, sessions `d4416e8c-a2c6-438f-a6dc-202af5683415`, `134eafae-e279-494f-ae3a-7fe34ed3d85a`, `5d5a9823-2686-41dd-8316-37845a9b5c0f`): verify flagged an adapter inspected but unchanged, a generated and git-ignored config and a stub created and deleted between phases; the plans were corrected and verify then passed with no evidence of the behaviour. The sessions live in M·A·U's kept-session storage, not reachable from this container (no `SUPABASE_SECRET_KEY`); the decision point is reproduced from the rule instead. 2026-12-09.
- `FinalInspectionEntity.taskProofs` (`factory/inspection/domain/entities/final-inspection.entity.ts:76`) proves a task when `UNCHANGED_TAG` matches, when one path changed, or when every path is ignored, outside the repository or deleted-and-absent; it runs nothing. 2026-12-09.
- Reproduction (`node --experimental-strip-types repro.ts` over the 3.2.0 entity): `check … with \`pnpm vitest run test/does-not-exist\` @unchanged` → verified; `confirm \`.vercel/output/config.json\` holds the redirect` (ignored) → verified; `delete \`src/desk/system-map.stub.ts\`, which nothing reads` (absent) → verified; `write \`src/orders/money.value-object.ts\`` unchanged → not verified. 2026-12-09.
- The plan validator already requires an `@unchanged` task to name a command (`unchanged-task-names-command`, `schemas/spec-plan/validators/standard/validator.ts:318`), so every check already names what verify will run. 2026-12-09.
- `FinalInspectionRepositoryInterface` runs checks and tests and returns `ResourceRunParams` (`{ status, output }`); it has no way to run a task's command yet. 2026-12-09.

## Decisions

- Prove by kind inside the existing requirement `Verify proves each ticked task by what it changes` (modified), not a new requirement beside it, so one rule governs task proofs. @by:agent
- Verify runs the command a check or an artifact names itself, from the repository root with the same timeout as a workstream check, rather than trusting a run recorded by implement; discarded: reading a phase evidence note, which a reworded plan can claim as easily as a ticked box. @by:agent
- Only names starting with `pnpm`, `node`, `npx`, `git` or `apm` (the validator's `PHASE_COMMAND`) count as commands, so verify never runs arbitrary text from a plan. @by:agent
- A task that names no path stays as today (proved), so rule references such as `S29/spelled-names` and folders like `spikes/` keep working; discarded: requiring a command of every task, which would fail most standing plans. @by:agent
- A failing proof stays feedback (the verify phase never fixes), naming the kind and the missing evidence. @by:agent

## Open questions

1. **¿Qué evidencia prueba una tarea de artefacto (ignorado, fuera del repositorio o borrado)?** Opciones: (a) un comando que la tarea nombra y que verify ejecuta con salida 0; (b) una nota de evidencia por fase escrita por implement; (c) cualquiera de las dos. Recomiendo (a): es la única que el plan no puede afirmar sin ejecutar nada.
2. **¿Quieres revisar la pull request antes de fusionarla?** Opciones: sí (queda abierta) / no (se fusiona tras `pnpm run check`). Recomiendo sí: endurece una compuerta que todos los proyectos consumidores atraviesan.
3. **Aprobación del plan.** [plan.md](plan.md) · [delta spec](specs/factory/inspection/inspect-work-order/spec.md) · cambio enlazado [verify-asks-task-evidence](../verify-asks-task-evidence/plan.md).

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Verify proves each ticked task by the evidence of its kind

**Proves** factory/inspection/inspect-work-order

The domain learns the three kinds first, because the use case and the evidence file only carry what the entity decides. The entity stays pure: it returns, for every check and artifact, the command to run, and the use case runs them through the repository and hands the results back.

```ts
// factory/inspection/domain/schemas/task-proof.schema.ts
export const TaskProofSchema = z.object({
  task: z.string(),
  workstream: z.string().optional(),
  kind: z.enum(["change", "artifact", "check"]),
  paths: z.array(z.string()),
  command: z.string().optional(),
  exit: z.number().nullable().optional(),
  missing: z.string().optional(), // the evidence that is missing; absent when proved
});

// FinalInspectionEntity
static commandNamedIn(task: string): string | undefined;
commandsToRun(facts: PathFacts): string[];
taskProofs(facts: PathFacts, runs: Record<string, ResourceRunParams>): TaskProofParams[];

// FinalInspectionRepositoryInterface
runTaskCommand(command: string): Promise<ResourceRunParams>;
```

These tasks go in series: the schema, then the entity, then its test.

- [ ] app-domain: give `TaskProofSchema` in `factory/inspection/domain/schemas/task-proof.schema.ts` the fields `kind`, `command`, `exit` and `missing`, replacing `unchanged`
- [ ] app-domain: in `factory/inspection/domain/entities/final-inspection.entity.ts`, add `commandNamedIn` and `commandsToRun`, and make `taskProofs` sort each task into change, artifact or check and prove it by its kind as the delta spec says
- [ ] app-domain: cover every example of the delta spec in `test/unit/inspection/domain/entities/final-inspection.entity.test.ts`

The aggregate turns an unproved task into feedback that names its kind and what is missing; it may go in parallel with the entity's test.

- [ ] app-domain: in `factory/inspection/domain/aggregates/quality-certificate.aggregate.ts`, make `unprovedTasks` read `missing` and word each finding as "the ticked <kind> \"<task>\" <missing>: do the task or correct the plan through feedback; rewording it proves nothing"
- [ ] app-domain: update `test/unit/inspection/domain/aggregates/quality-certificate.aggregate.test.ts` for the new finding

Then the port and its adapter, in series: the adapter runs the command with `spawnSync` under `sh -c`, from the repository root, with the timeout of `runCheck`.

- [ ] infrastructure: add `runTaskCommand` to `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts`
- [ ] adapters: implement `runTaskCommand` in `factory/inspection/infrastructure/adapters/final-inspection.adapter.ts`
- [ ] infrastructure: add `runTaskCommand` to `factory/inspection/application/repository-interfaces/final-inspection.repository-interface.ts`
- [ ] infrastructure: delegate `runTaskCommand` in `factory/inspection/infrastructure/repository-implementations/final-inspection.repository-implementation.ts`

The use case asks the entity which commands to run, runs each once and passes the results to `taskProofs`; the evidence file shows the new columns.

- [ ] modules: in `factory/inspection/application/use-cases/inspect-work-order.use-case.ts`, run `inspection.commandsToRun(facts)` through `runTaskCommand` and pass the runs to `taskProofs`
- [ ] adapters: in `factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts`, list each task with its kind, paths, command and exit code
- [ ] modules: add the step `namedCommandRun` and the run fixture to `test/acceptance/inspection/inspect-work-order.feature.steps.ts`
- [ ] modules: verify the phase: `pnpm run check:factory`

## Feedback

## Next step

Waits for the person's approval (open question 3). Once approved, `pnpm exec factory work-order dispatch verify-proves-tasks-by-kind`, then the linked change.
