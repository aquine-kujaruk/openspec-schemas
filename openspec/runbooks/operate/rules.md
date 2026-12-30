# rules

### Procedure: maintain-architecture-rules · Read, change and verify a Clean Core rule

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @env:local @by:agent -->

**When** A maintainer investigates a diagnostic or adds, tightens, relaxes or retires an architectural rule.

**Requires** This repository with its dependencies. Deterministic and semantic cases run with Vitest. Live evidence uses the configured evaluator and its credentials. Follow the decision model access procedure when you need live access. Every command below runs the working tree through `pnpm run factory:dev`; `pnpm exec factory` is the installed release and does not see the rule being changed.

**Steps**

1. Locate the layer and its requirement under `openspec/specs/architecture/<layer>/spec.md`, or the rubric row under the core's or schema's `review/RUBRIC.md`. Search the slug or row id under `schemas/shared/cores/clean-core/workstreams/` or in the framework workstream of its owning schema.
2. Read the requirement, the rule in `<layer>.rules.ts` or the row's question, its cases and their `expect` blocks in `<layer>.examples.md`, and the valid reference in the same file.
3. Follow the sequential change runbook. In the delta, give the rule a stable slug, and show the smallest case that breaks it and the closest valid case. Include the imported files for checks that resolve imports.
4. For a relaxed rule, exercise the newly accepted example and a nearby violation that should still fail. For a retired rule, remove its requirement, registration, cases and outcome together, and verify neighbouring rules.
5. For a rule of one transport, check it only when the product's `transports` include that transport, and give it a case in a product that lists another.
6. Choose a reproducible check where the facts permit it: Fallow for references across resolved files, Oxlint for syntax, imports and globals, ArchUnit for conventions and relationships specific to the architecture. Keep a rubric row for what only interpretation decides.
7. Reproduce the missed violation before changing the check, and keep a legitimate near miss in the reference.
8. For a deterministic rule, add the check in the owning layer and run `pnpm run factory:dev gauge make` and `pnpm run factory:dev expect <layer>`. Inspect the recorded diff: the new example must identify the intended file and tool.
9. For a rubric row, write its binary question and, under `## <row> · <slug>` in the layer's `examples.md`, a counterexample and a closely matched valid case, with every file the judgement needs. Declare `yes` or `no` in each case's `expect` block. Configure the evaluator separately.
10. Run `pnpm run factory:dev expect <layer> --case <row>/<case> --changed` to refresh the matching evidence in `<layer>.scores.json`.
11. Read p, the probability of a yes. The case passes on the side its answer expects of `review.threshold`, 0.53 by default. Under 95 % of confidence it passes with a warning, which says when it is under 90 %.
12. When the case fails, inspect the mismatch before changing the example or the question.
13. Run the generated Vitest suite for the layer, the slug/case consistency tests and `pnpm run factory:dev line check` on Factory. Then run `pnpm run factory:dev line audit` with the key set when the change requires a live product audit.
14. Compare each raw score with the mean of its earlier observations: a shift of at least 20 points warns even when the case passes. Inspect the named model, question or file changes and retain all observations.
15. Rerun a review that reports itself incomplete once the cause is fixed.
16. Follow the configuration through the consuming schema and the built package; Clean Core is shared by `clean-backend` and `clean-react`.
17. Resolve findings within the existing workflow: the person decides at planning, or reviews and gives feedback at verification. Record a correction or an evidenced justification for every review warning before closing.

For example, `adapter-interface-paired` has an `adapter-interface-without-adapter` case: ArchUnit identifies `src/module/infrastructure/adapter-interfaces/invoice.adapter-interface.ts`. A rubric pair may be two independent cycle detections against one detection and a caller that delegates to it.

**Verification** A maintainer can find the slug or row, reproduce the diagnostic or judgement and verify the reference. A semantic refresh only changes execution evidence. The layer replays offline when the matching evidence exists. For a live product audit, the evidence records its completion and the disposition of every warning.
