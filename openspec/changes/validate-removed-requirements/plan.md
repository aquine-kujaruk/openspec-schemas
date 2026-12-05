---
name: validate-removed-requirements
description: Validation reports a delta spec whose REMOVED requirement holds text as not ready, naming the requirement, and the delta spec instruction says a removal holds only its heading.
created_at: 2026-12-05
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-05
---

# Validate removed requirements

## Goal

A requirement a delta spec removes holds only its `### Requirement:` heading, with its tags on a line above it. Validation reports a delta spec whose removed requirement holds any text under its heading as not ready, with one finding per requirement that names it and says a REMOVED requirement holds only its name, so the planner cuts the text before the person approves and `work-order inspect` never meets it. The instruction and the template of the delta specs say what a removal holds, and that the reason it goes belongs in the plan.

## Findings

- `work-order validate` prints `ready` for a delta spec that removes a requirement and keeps `**Reason**` and `**Migration**` lines under its heading. Seen by validating a temporary change of a temporary project (`validateChange` of `factory/sdk.ts`, run with `node` from the scratchpad): `ready []`. (observed 2026-12-05)
- The only rule that reads delta specs, `decisionAuthored` of `schemas/spec-plan/validators/standard/validator.ts`, goes through `deltaRequirementsOf` (`factory/shared/domain/schemas/plan-document.schema.ts`), which counts the `ADDED` and `MODIFIED` sections only and skips `REMOVED`. No rule of the validator parses a delta spec with the gherkin adapter. (read 2026-12-05)
- The refusal is in `validateProfile` of opsx-gherkin 1.0.1, `node_modules/opsx-gherkin/dist/converter-CFtzcfoM.mjs`, line 802: ``REMOVED Rule "<name>" must contain only its name``. `GherkinAdapter.scenariosOfDelta` (`factory/inspection/infrastructure/adapters/gherkin.adapter.ts`) runs `opsx-to-feature` and throws a `QualityException` with it; the inspection controller calls it for every delta spec of a change whose schema test exists (`factory/inspection/framework/controllers/inspection.controller.ts`, line 405). (read 2026-12-05)
- `pnpm exec opsx-to-feature <spec.md>` on REMOVED sections, one probe each. Converts: the heading alone; the heading with a backticked tag line above it (`` `@by:person` `` comes out as a tag of the rule); two headings with none. Refuses with ``REMOVED Rule "<name>" must contain only its name``: `**Reason**` and `**Migration**` under the heading; a backticked tag line under the heading; an HTML comment under it; a `#### Scenario:` under it; fenced text under it; text after the last removed requirement, up to the next `##` section; text under the second of two headings (the message names the second). (observed 2026-12-05)
- opsx-gherkin reads a rule's tags from the lines above its heading, and the text of a requirement is every line between its heading and the next requirement heading (or the end of its `##` section), minus the tag lines directly above that next heading (`parseOpenSpecRequirement`, `precedingTags`, `tagBlockStart`; same file). (read 2026-12-05)
- OpenSpec's own archive reads only the names of removed requirements (`parseRemovedNames`, `node_modules/@fission-ai/openspec/dist/core/parsers/requirement-blocks.js`), so a tag line above the heading changes nothing for the archive. (read 2026-12-05)
- The `specs` instruction (the `specs` constant of `schemas/spec-plan/schema.ts`, which `clean-backend` and `clean-react` reuse through `artifacts()`) says nothing about `REMOVED`, and asks for a backticked `@by` line as "the first line of each requirement's text", which sends a planner to write one under a removed heading. `planInstruction` (line 36 of the same file) and `docs/flow.md` ("Who decided what") say the same. The template `schemas/spec-plan/templates/spec.md` names `## REMOVED Requirements` in a comment and says nothing of what it holds. The consolidated requirement "Every decision names who took it" (`openspec/specs/flow/plan-validation/spec.md`) already limits the line to the requirements a delta spec adds or modifies. (read 2026-12-05)
- The pinned skill `opsx-gherkin` (`.claude/skills/opsx-gherkin/SKILL.md`, line 80) says "REMOVED supports the requirement name only"; neither the plan nor the delta spec instruction points to it. (read 2026-12-05)
- Archived context: `openspec/changes/archive/2026-12-05-tasks-say-what-they-leave-unchanged` removed a requirement with its heading alone after the agent cut its `**Reason**` and `**Migration**` by hand (commit `53329e2`). (read 2026-12-05)
- Baseline of this worktree: `pnpm exec vitest run schemas/spec-plan test/schemas/flow` passes 154 tests in 13 s. `pnpm run factory:dev gauge make --check` failed with `out of date: openspec/schemas/clean-react` until `pnpm run factory:dev gauge make` generated that ignored folder; `equipment inspect --fix` restores only the two symlinks. No tracked file changed. (observed 2026-12-05)
- Probe that waits: `gauge make` projects the delta spec of a change into `plan-validation.feature.test.ts` only after `stage start`, so the first run is task 3 of Phase 1, the earliest phase that can run it. Evidence per delta spec: the generated acceptance scenarios for `flow/plan-validation`, the tests of `test/schemas/flow/plan-instruction.ts` for `flow/plan`. No personal attestation is needed.

## Decisions

- The person does not review the pull request: they said so for every change of this calibration on 2026-12-05, so the delivery merges it once it is archived and `pnpm run check` passes. @by:person
- The change touches the `schemas` side only (`schemas/`, `test/schemas`, plus `docs/`), so it is one change with the schema `spec-plan` and no linked change. The rule goes in the validator of `spec-plan`, as the rule `unchanged-task-names-command` did. Discarded: a helper beside `deltaRequirementsOf` in `factory/shared/domain/schemas/plan-document.schema.ts` and a second `clean-backend` change, because the check reads one section of a file and no factory code needs to know about it. @by:agent
- The rule mirrors what the converter refuses (any non-blank line under the heading of a removed requirement, comments and scenarios included, with tags allowed only above the heading) and does not run `opsx-to-feature` from validation. Discarded: spawn the converter for each delta spec, which would also catch its other refusals (an added requirement with no scenario, for one), but would make validation spawn a process per spec and depend on where the installed package finds `opsx-gherkin`. Those other refusals are not part of this change. @by:agent
- A removed requirement may carry its tags (`` `@by:person` ``) on a line above its heading, where opsx-gherkin reads them, and validation does not ask for `@by` on a removal: `decision-authored` judges the requirements a delta spec adds or modifies only. A tag line under the heading is text and is refused. Discarded: asking removals for `@by` too, which no one asked for. @by:agent
- The reason a requirement is removed, and where its behaviour went, goes in the plan: one line under Decisions with the discarded alternative and `@by`. Discarded: the `**Reason**` and `**Migration**` lines the upstream OpenSpec format suggests, which opsx-gherkin 1.0.1 refuses. @by:agent
- The finding is one per removed requirement that holds text, with the rule id `removed-requirement-holds-only-its-name`, and its message names the requirement and the delta spec, says ``a REMOVED requirement holds only its name`` and says where each thing goes: the tags above the heading, the reason in the plan. Discarded: one finding per spec, which would hide which requirement to fix. @by:agent
- The instruction fix also limits the backticked `@by` line to the requirements a spec adds or modifies, in the `specs` constant, in `planInstruction` and in `docs/flow.md`; as written, it asks a planner for a line a removed requirement cannot hold. @by:agent
- Two phases: validation first, which is the fix, and the words after it. The `flow/plan` scenario is proved by a test of `test/schemas/flow/plan-instruction.ts`, as the other scenarios of that spec are. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Validation reports a removed requirement that holds text

**Proves** flow/plan-validation

Validation reads each delta spec of the change and reports, for each requirement listed under `## REMOVED Requirements` that holds text, a finding of the rule `removed-requirement-holds-only-its-name`. The reading follows what the converter refuses, line by line:

- A line inside a fenced block (a line that opens with three backticks or three tildes, up to the line that closes it) is never a heading.
- HTML comments are not stripped: a comment under the heading is text.
- The section is the first line that matches `/^ {0,3}##[ \t]+REMOVED[ \t]+Requirements(?:[ \t]+#+)?\s*$/i` (the expression `removalOnly` in `factory/inspection/domain/entities/final-inspection.entity.ts` uses), up to the line before the next line that matches `/^##\s+/`.
- Inside the section, a requirement starts at a line that matches `/^###\s+Requirement:\s*(.+?)\s*$/i`, and its name is the capture.
- The text of a requirement is every line after its heading up to the line before the next requirement heading, or up to the end of the section for the last one, leaving out the blank lines and the tag lines (lines made only of backticked `@tag` words) that sit directly above that next heading, because those are its tags.
- A requirement holds text when one line of that stretch is not blank.

The tasks go in series: the helper first, then the rule that uses it, then the generated test, then the steps it calls.

- [ ] Write the function `removedRequirementsHoldingText(text: string): string[]` in `schemas/spec-plan/validators/standard/validator.ts`: it returns, in order, the name of each requirement of the first `REMOVED` section of `text` that holds text as the list above defines it, and `[]` for a spec with no `REMOVED` section.
- [ ] Write the rule `removedRequirementHoldsOnlyItsName` in `schemas/spec-plan/validators/standard/validator.ts` and add it to `RULES`: for each path of `c.change.deltaSpecs`, read the file with `readFileSync(join(c.change.dir, spec), "utf8")` and, for each name `removedRequirementsHoldingText` returns, report `{ rule: "removed-requirement-holds-only-its-name", message }` with the message `` the requirement "<name>" that <spec> removes holds text under its heading: a REMOVED requirement holds only its name, so cut what is under the heading (its tags go on a line above it) and write the reason it goes in the plan ``.
- [ ] Run `pnpm run factory:dev gauge make` to regenerate `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts` from the delta spec: it holds the nine rows of the new scenario outline.
- [ ] Write the step `deltaSpecRemovingRequirement(name: string, written: string)` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`: it sets `extraSpecs["orders/list/spec.md"]` to a delta spec made as `written` says, and throws on a `written` it does not know. The nine phrases write: `with its heading alone`, the section `## REMOVED Requirements` and `### Requirement: <name>`; `with a tag line above its heading`, a line `` `@by:person` `` above the heading; `with a reason under its heading`, `**Reason**: It is replaced.` under it; `with a reason and a migration under its heading`, that line and `**Migration**: See the new list.`; `with a tag line under its heading`, `` `@by:person` `` under it; `with a comment under its heading`, `<!-- It is replaced. -->` under it; `with a scenario under its heading`, `#### Scenario: it is listed` and a bold GIVEN step under it; `with a reason, after an added requirement`, a section `## ADDED Requirements` with one requirement tagged `@by:person` first, then the reason case; `with a reason, after a removed requirement that holds none`, a heading `### Requirement: Retire orders` alone first, then `<name>` with a reason.
- [ ] Write the step `removedRequirementFindings(findings: string, name: string)` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`: it expects as many findings of the rule `removed-requirement-holds-only-its-name` as `findings` says, and each message to contain `"<name>"` and `a REMOVED requirement holds only its name`.
- [ ] Verify the phase with `pnpm run check:schemas`.

### Phase 2: The delta spec instruction says what a removal holds

**Proves** flow/plan

The `specs` constant of `schemas/spec-plan/schema.ts` is the instruction a planner reads before writing a delta spec, and the template is what it copies. Both say what a removed requirement holds. The instruction gets one paragraph after the paragraph on who decided each requirement:

> A requirement under `## REMOVED Requirements` holds only its `### Requirement:` heading, with its tags on a backticked line above the heading, and no text under it: not a reason, a migration note, a comment or a scenario. Validation reports the change not ready otherwise. The reason a requirement is removed, and where its behaviour went, go in the plan, under Decisions.

The tasks are independent of each other except the test, which goes first and fails until the other three are done.

- [ ] Write the test "the delta spec instruction says what a removed requirement holds" in `test/schemas/flow/plan-instruction.ts`, in a `describe` named `Rule: The delta spec instruction says what a removed requirement holds`: for each of `clean-backend`, `clean-react` and `spec-plan` it reads the `specs` artifact's `instruction` from `loadSchema` and, once, the file `schemas/spec-plan/templates/spec.md`, and expects the instruction to contain `` holds only its `### Requirement:` heading, with its tags on a backticked line above the heading ``, `go in the plan, under Decisions` and `The first line of the text of each requirement the spec adds or modifies`, and the template to contain `only each requirement's` and `the reason goes in the plan`.
- [ ] Edit the `specs` constant of `schemas/spec-plan/schema.ts`: replace the sentence "The first line of each requirement's text says who decided it, backticked: …" with "The first line of the text of each requirement the spec adds or modifies says who decided it, backticked: …" and add the paragraph quoted above after it.
- [ ] Edit `planInstruction` in `schemas/spec-plan/schema.ts`: in the paragraph on who took each decision, say the backticked line is "the first line of each requirement a delta spec adds or modifies" where it now says "the first line of each requirement's text".
- [ ] Edit the comment of `schemas/spec-plan/templates/spec.md` that names `## REMOVED Requirements`: it reads "`## REMOVED Requirements` with only each requirement's `### Requirement:` heading (the reason goes in the plan)".
- [ ] Say in `docs/flow.md`, in the paragraph "Who decided what", that the backticked line is the first line of each requirement a delta spec adds or modifies.
- [ ] Say in `docs/flow.md`, in a paragraph after the one that ends with the `@unchanged` rule, that a delta spec removes a requirement with its heading alone (its tags on a line above it), that the reason goes in the plan, and that validation reports the change not ready while a removed requirement holds text.
- [ ] Verify the phase with `pnpm run check:schemas`.

## Feedback

## Next step

Approve the plan, then implement it, verify and archive. The delivery merges the pull request without waiting for the person, as the first decision records.
