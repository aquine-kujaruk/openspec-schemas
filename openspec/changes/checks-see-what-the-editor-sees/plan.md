---
name: checks-see-what-the-editor-sees
description: The check fails on what the editor shows and on code repeated with other names, and the factory's current duplicates are removed.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# The checks see what the editor sees

## Goal

The repository check fails on the type errors the editor shows, and the duplication check catches code with the same shape above 2 % of the lines. The factory merges repeated framework and inspection composition, saga steps, and the clone groups shared by the Gherkin and lint adapters.

## Findings

- In the session the editor showed four problems in the former change-control composition file, underlining the destructured name, schema, product and builds on line 24. Source: capture 20261129-120647, 24:00–24:33, frame 2278.
- The repository's TypeScript 6.0.3 and M·A·U's TypeScript 7.0.2 reported zero errors with the repository's `tsconfig.json`. Source: typecheck commands, 2026-11-29.
- Before the controller migration, semantic duplication detection found 850 duplicated lines (3.7 %) across 56 files. Source: pnpm exec fallow dupes factory --mode semantic, 2026-11-29.
- Before the controller migration, eight controllers each had a module-level wiring variable and a configure function. Source: capture 20261129-120647, 02:18–02:56, 2026-11-29.

## Decisions

- Clone detection uses fallow's `semantic` mode with a 2 % threshold. A 1 % threshold was discarded because small, legitimate repetition such as the shapes of test fixtures would fail it. @by:agent
- The released controller migration removed the old wiring variables and composition files. This change merges the structural clones that remain in the current controllers, entry and related framework code. @by:agent
- The type check and the editor use the local compiler installed from the runtime TypeScript pin in `package.json`. @by:agent
- The 4 problems the editor showed come from VS Code's settings for this project being out of line with the repository's toolchain, as the person said; the fix is to align the workspace settings, not to chase each message. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The editor and the check use one compiler

**Seams**

```ts
// no new signature: configuration only
```

**Tests**

- `test/schemas/check.test.ts` verifies that the typecheck script and editor settings point to the same local TypeScript installation.
- `test/schemas/implementer.test.ts` proves the editor-error scenario.

- [x] modules: record in `openspec/changes/checks-see-what-the-editor-sees/plan.md` the selected VS Code TypeScript version against the package pin and the workspace linter extensions against the check
- [x] modules: write `.vscode/settings.json` to select the repository TypeScript SDK, prompt for its use and disable other linter extensions that report on factory TypeScript
- [x] modules: write `.vscode/extensions.json` recommending only the linters exercised by the repository check
- [x] modules: set the typecheck script in `package.json` to invoke node_modules/.bin/tsc explicitly
- [x] modules: open the change-control controller and the plant entry with the workspace SDK selected and record their Problems diagnostics in `openspec/changes/checks-see-what-the-editor-sees/plan.md`, fixing any type errors found
- [x] modules: add the checks under **Tests** to `test/schemas/check.test.ts`
- [x] modules: prove the approved editor-error scenario in `test/schemas/implementer.test.ts`
- [x] modules: verify the phase: `pnpm run typecheck`

### Phase 2: Duplication counts code with the same shape

**Seams**

```ts
// schemas/shared/cores/clean-core/checks.ts
{ id: "duplication-below-threshold", args: ["dupes", "--mode", "semantic", "--threshold", "2", "--quiet"], config: /* unchanged */ }
```

**Tests**

- `test/schemas/check.test.ts`: a fixture product with two 12-line functions that differ only in names breaks `duplication-below-threshold`, and the reference module keeps it.

- [x] modules: change the duplication check args in `schemas/shared/cores/clean-core/checks.ts` to semantic mode with a threshold of 2
- [x] modules: add the structural-clone fixture and its case to `test/schemas/check.test.ts`
- [x] modules: prove the approved duplication scenarios in `test/schemas/implementer.test.ts` and run pnpm run factory:dev gauge make
- [x] cli-framework: extract the shared steps from `factory/change-control/framework/sagas/authorize-write.saga.ts` and `factory/standardization/framework/sagas/standardize.saga.ts` into `factory/shared/framework/saga.ts`, and call them from both
- [x] modules: merge the remaining inspection composition clones in `factory/inspection/framework/controllers/inspection.controller.ts` and `factory/plant.ts` where fallow locates the moved code
- [x] adapters: extract the clone groups shared by `factory/inspection/infrastructure/adapters/gherkin.adapter.ts` and `factory/inspection/infrastructure/adapters/lint.adapter.ts` into a base adapter named after the tool both run in `factory/shared/infrastructure/adapters/`
- [x] modules: merge the remaining clone groups fallow reports under `factory/` until duplication is under 2 %, and record the merged groups under Feedback
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: Change-control composition moved into the controller and factory/plant.ts. Verify their Problems diagnostics in the aligned workspace.
- **the implement phase**: Inspection composition moved to its controller and factory/plant.ts. Fallow reports 3.78% at baseline. Use its current groups to consolidate the moved inspection wiring and repeated framework wiring in the modules that own them.
- **the implement phase**: Keep the existing runtime TypeScript dependency in package.json and explicitly invoke its local compiler in the typecheck script. VS Code uses the same installation.
- **the implement phase**: Implement and generate the editor-error acceptance scenario in Phase 1 alongside the configuration regression test. The approved specification remains the same.
- **Phase 1 editor baseline**: The VS Code TypeScript version picker selected its bundled 6.0.3. The workspace option and the runtime pin in `package.json` also reported 6.0.3. ESLint was installed with editor diagnostics disabled in user settings. No other installed linter targeted factory TypeScript. The repository check runs TypeScript, gauge freshness and Vitest. Factory's architecture checks use Fallow, Oxlint and ArchUnit.
- **Phase 1 editor diagnostics.** The workspace SDK's tsserver 6.0.3 loaded `tsconfig.json` for `factory/change-control/framework/controllers/change-control.controller.ts` and `factory/plant.ts`. Both returned zero syntactic, semantic and suggestion diagnostics. Oxlint reported zero diagnostics on both files. The language-server requests ran from the terminal.
- **the implement phase**: Use the existing implementer Vitest suite for the approved editor-error and duplication scenarios. The final inspection already matches its tests against the delta; creating the planned step adapter would also generate 100 standing scenarios with 91 pending steps. Keep the approved requirements and examples.
- **Phase 2 saga workflows.** Shared XState invocation and execution in `factory/shared/framework/saga.ts` for change-control and standardization. Authorization, planning and both inspection sagas share a staged workflow. The inspection sagas share delivery of findings.
- **Phase 2 CLI wiring.** Consolidated router construction across the eight handlers and active work-order lookup across the floor, planning and inspection controllers in `factory/shared/framework/router/index.ts`.
- **Phase 2 composition.** Bound inspection drawing readiness once in `factory/plant.ts` and reused the parsed plan and catalog services in `factory/inspection/framework/controllers/inspection.controller.ts`. Shared the planning decision-judge setup and validation-process loading with the plant.
- **Phase 2 adapter tooling.** Shared Node command execution and validated result collection in `factory/shared/infrastructure/adapters/node-tool.adapter.ts`. Removed repeated forwarding of Node filesystem, path and process operations in Gherkin, lint, sample and gauge wiring.
- **Phase 2 records and exports.** Reused the stage-hold validation schemas for adapter records, grouped the write-boundary location fields, and consolidated the static service exports in `factory/sdk.ts`.
- **Phase 2 duplication measurement.** Whole-product Fallow with the configured exclusions dropped from 864 of 16,097 lines (5.37%) to 310 of 15,792 (1.96%). The unconfigured scan scoped to findings under `factory/` reported 335 duplicated lines (1.4%).

**Verification review.** All 45 cited excerpts match origin/main line for line. Ten excerpts moved or sit in files edited elsewhere by this change. The review dispositions apply to the approved scope of editor parity and clone consolidation.

| File | Rubric and lines | Disposition |
| --- | --- | --- |
| `factory/engineering/domain/aggregates/process.aggregate.ts` | S24 64–67, 159–173 | Existing workstream validation and execution-order traversal. Their formatting belongs to the engineering aggregate. |
| `factory/engineering/infrastructure/adapters/catalog.adapter.ts` | S10 453–462 | Existing project-config loader and assertion. Validation of the config import is a separate boundary change. |
| `factory/engineering/infrastructure/adapters/catalog.adapter.ts` | S24 810–832 | Existing process listing and response validation. The shared validation-process loader is elsewhere in the file. |
| `factory/floor/application/use-cases/dispatch-work-order.use-case.ts` | S24 11–46, S25 11–46 | Existing readiness, dispatch selection and launch handling. Both notices concern dispatch behavior and formatting outside this refactor. |
| `factory/floor/application/use-cases/start-stage.use-case.ts` | S25 11–41 | Existing stage eligibility and start sequence. Moving those decisions would change stage orchestration. |
| `factory/floor/infrastructure/adapters/stage-start.adapter.ts` | S24 23–42 | Existing preparation and gauge invocation sequence. Its formatting is independent of the deduplicated router. |
| `factory/floor/infrastructure/repository-implementations/work-order.repository-implementation.ts` | S10 7–40 | Existing work-order record forwarding. The OpenSpec adapter is the boundary for source documents. |
| `factory/inspection/application/use-cases/hold-stage.use-case.ts` | S25 25–56, 58–61 | Existing hold decisions and check sequencing. The saga refactor still delegates these to the same use case. |
| `factory/inspection/domain/schemas/stage-hold.schema.ts` | S26 18–27 | The reused building-stage schema describes a snapshot with name as its first field. The reuse preserves the snapshot shape. |
| `factory/inspection/framework/controllers/inspection.controller.ts` | S24 56–63 | Existing gauge generation operation. The composition change affects the dependencies it uses. |
| `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` | S10 6–6 | This type declares the input to runtime validation. The final-inspection adapter parses the snapshot before returning it. |
| `factory/inspection/infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts` | S10 18–22 | Raw end-to-end reports are explicitly unknown here. The gauge adapter parses them with its report schema before mapping test results. |
| `factory/inspection/infrastructure/adapters/architecture-samples.adapter.ts` | S10 292–303 | Existing ArchUnit violation extraction. It checks that the projected path is a string before returning it. A typed decoder for the full violation union is a separate change. |
| `factory/inspection/infrastructure/adapters/architecture-samples.adapter.ts` | S10 410–469 | Fallow and Oxlint reports pass their schemas before collection. The ArchUnit library result follows the existing path extractor above. |
| `factory/inspection/infrastructure/adapters/final-inspection.adapter.ts` | S24 42–60 | Existing report execution, file read and parse stages. Their formatting is independent of the extracted Node-port composition. |
| `factory/inspection/infrastructure/adapters/gherkin.adapter.ts` | S24 13–31, 126–159, 197–220 | Existing scenario parsing, generator invocation and projection traversal. The shared adapter consolidates record collection and tool access. |
| `factory/inspection/infrastructure/repository-implementations/final-inspection.repository-implementation.ts` | S10 14–22, 24–37, 59–61, 67–69, 71–73 | Existing adapter forwarding and mapping for the snapshot, Vitest report, review warnings, changed paths and certificate. The results use the existing adapter contract. |
| `factory/maintenance/application/repository-interfaces/equipment.repository-interface.ts` | S18 13–21 | S18 concerns atomic use cases. This excerpt declares the equipment repository contract. |
| `factory/maintenance/application/use-cases/find-suspect-procedures.use-case.ts` | S19 4–17 | Existing holdings and procedures go to the suspect-procedure domain service. Revising hydration would change that use case. |
| `factory/maintenance/infrastructure/adapters/equipment.adapter.ts` | S10 24–24 | Parsed package JSON goes directly into the manifest schema before use. |
| `factory/maintenance/infrastructure/adapters/equipment.adapter.ts` | S24 173–190, 191–198, 199–206, 214–230 | Existing equipment diagnostics and repair code. Those formatting notices are outside the clone refactor. |
| `factory/planning/application/use-cases/assess-work-order.use-case.ts` | S19 27–29 | Existing work-order assessment input handling. The refactor shares construction of the judge and loading of process settings. |
| `factory/planning/application/use-cases/make-reading-copies.use-case.ts` | S19 22–43 | Existing reading-copy orchestration and record handling. This change only shares active-order lookup in the planning controller. |
| `factory/planning/domain/services/work-order-assessment.service.ts` | S12 6–6, 7–39, 49–51, 53–75 | Existing work-order assessment policy placement. Moving those decisions to entities or aggregate methods is outside this change. |
| `factory/planning/infrastructure/repository-implementations/reading-artifact.repository-implementation.ts` | S10 5–34 | Existing reading-artifact adapter contract and forwarding. Changes to its validation boundary are outside this work. |
| `factory/shared/domain/schemas/plan-document.schema.ts` | S24 111–147 | Existing plan parser and state transitions. The inspection controller now reuses a parsed plan. |
| `factory/shared/infrastructure/adapters/openspec.adapter.ts` | S24 73–80, 128–136 | Existing document-loading and change-record formatting. The shared controller lookup uses those existing adapter methods. |
| `factory/shared/infrastructure/adapters/process.adapter.ts` | S24 135–143 | Existing package runner. The reported block already separates options destructuring from process execution with a blank line. |
| `factory/standardization/application/use-cases/standardize-work-order.use-case.ts` | S24 6–43 | Existing standardization use-case formatting. The saga shares invocation mechanics and retains its compensation behavior. |

## Next step

Implement every phase in order, after the changes before it in the implementation order.
