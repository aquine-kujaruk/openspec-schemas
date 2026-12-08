---
name: multi-part-intentions-in-one-session
description: An intention with several parts is decided whole in one hash-it-out session, before any change opens, and its changes are opened afterwards, linked to the synthesis of that session.
created_at: 2026-12-08
created_by: Edgar
schema: spec-plan
---

# An intention with several parts is decided in one session

## Goal

When an intention has several parts to resolve (for example a bug, a redesign, tests and telemetry), the `plan` skill takes every decision of every part with the person in one `hash-it-out` session before it opens any change. It never plans one part and leaves the others for another session. The session saves one synthesis that covers all the parts; only then are the changes opened, each linked to that synthesis, to be built in the background. An intention with one part keeps today's flow, and no runner or dispatch setting is turned on.

## Findings

- Hand-off `ipn88a` from M·A·U (2026-12-08) states the intention and its proof: an intention that combines a bug, a redesign, tests and telemetry is decided in one session, no change is open before it, and every change links the same synthesis.
- Step 4 of `schemas/shared/phases/plan/SKILL.md` says: "When the questions go to a design session, open the change before its first one and write each question under Open questions"; its heading says "never gather them for a synthesis" (read 2026-12-08).
- The standing decision `decisions-enter-the-plan-as-taken` (`openspec/adr/product/flow.md:115`, `@by:person`) says a phase writes each decision "in the change's artifacts" in the step that receives it and never gathers them; the consolidated requirement "Each answer updates the artifacts at once" (`openspec/specs/flow/plan/spec.md:46`, `@by:person`) says it "SHALL NOT wait for a synthesis". The new rule needs decisions taken before any change exists, so this change modifies both (read 2026-12-08).
- The decision `artifacts-are-declared` (`openspec/adr/product/flow.md:67`) forbids a change folder from holding a file its schema does not declare, so a synthesis written before any change exists has no place in a change folder (read 2026-12-08).
- `x-linked` is the only link between changes that validation checks (`factory/planning/domain/services/work-order-assessment.service.ts:78`); a link to a synthesis would need a new key and factory code, which would make this change touch both sides of `bucle-corto` (read 2026-12-08).
- As context, `openspec/changes/archive/2026-11-27-domain-contracts-and-topology/plan.md:28-30` already did this by hand: three plans written from one hash-it-out synthesis, approved by approving it.
- `test/schemas/flow/plan.test.ts` proves the plan phase's requirements by reading the text of its skill (read 2026-12-08).
- `pnpm exec factory equipment inspect` repaired two schema links and printed only notes (2026-12-08).

## Decisions

- The side of this change is `schemas`: it edits `schemas/shared/phases/plan/SKILL.md`, `test/schemas` and `docs`, and no factory code. @by:agent
- An intention has several parts when it would open more than one change: more than one schema or product, or parts each worth a change of its own. One part keeps today's flow, untouched. Discarded: asking the person each time whether the intention has several parts. @by:agent
- Each plan opened from the synthesis cites it on one line under Decisions with its address and date, tagged `@by:person`, and the plans list each other under `x-linked`. Discarded: a new `x-synthesis` key in `.openspec.yaml`, which needs factory code. @by:agent
- Approving the synthesis approves every plan opened from it, recorded as `approved_at` with the synthesis's date, so the changes can be built in the background without asking again. Discarded: asking the approval of each plan after the session, which brings the person back once per part. @by:agent
- The changes are built one after another, each as `pnpm exec factory work-order dispatch <name>` says; this change turns on no runner and changes no dispatch setting. @by:person
- The person reviews the pull request: no; it merges after `pnpm run check` passes, as the delivery runbook says. @by:agent

## Open questions

1. **Where the synthesis lives.** Options: (a) where the design session keeps it (its page in M·A·U), each plan citing its address; (b) a new declared artifact in the repository, such as `openspec/syntheses/<date>-<slug>.md`, which needs schema and factory changes; (c) a validated `x-synthesis` key in each `.openspec.yaml`, which needs factory code. I pick (a): no new file type and no factory code, and the session already holds it.
2. **How the standing decision `decisions-enter-the-plan-as-taken` changes.** It is yours (`@by:person`). Options: (a) modify it: for an intention with several parts, each decision enters the session's synthesis the moment it is taken, and the changes are opened from it once the session ends; one-part intentions keep writing into the change from the first question; (b) replace it with a rule that every intention is decided in a synthesis first. I pick (a), written below as `@modifies`, since the hand-off asks not to change the flow of simple intentions.
3. **Approval.** Approve the plan [plan.md](plan.md) and the delta spec [specs/flow/plan/spec.md](specs/flow/plan/spec.md).

## Architecture decisions

### Decision: decisions-enter-the-plan-as-taken · A decision enters the plan the moment it is taken

@modifies:decisions-enter-the-plan-as-taken @base:2026-12-08-phases-write-to-github @area:product @topic:flow @applies:phases @enforced:plan-skill,completion-gate @by:person

A phase SHALL write each decision in the change's artifacts in the step that receives it, before asking or showing anything else, whatever the channel it came through and wherever the artifacts live. It SHALL NOT gather decisions to write them at the end. When an intention has several parts, the plan phase SHALL decide all of them with the person in one design session before it opens any change, SHALL write each decision in that session's synthesis the moment it is taken, and SHALL then open the changes from the synthesis, each linking it and the others.

**Why** An artifact is the handoff of what is being decided in real time. Gathered decisions are lost when a session ends, and nobody else can start from them meanwhile. The parts of one intention decide each other: planning one first fixes choices the others had to weigh, and leaving the rest for another session loses what the first one settled.

**Alternatives** Writing the plan from the approved synthesis: it left hours of decisions in one conversation only. Opening one change per part before the session: it splits one conversation across several plans and lets one part be planned while the others wait.

**Consequences** A one-part plan exists, unapproved, from the first question, and changes with every answer. A several-part intention has no change until its session ends; its synthesis holds every decision meanwhile, and approving it approves every plan opened from it.

## Procedures

## Screens

## Phases

### Phase 1: The plan skill decides a several-part intention in one session

**Proves** flow/plan

The rule lives in the skill the person's agents follow, so it goes there first: step 3 already decides how many changes an intention opens, so that is where the skill learns that several parts stop it before any change opens.

- [ ] In `schemas/shared/phases/plan/SKILL.md`, add to step 3: when the intention has several parts (more than one change), open none yet; take every decision of every part with the person in one `hash-it-out` session, never planning one part and leaving the others for another; write each decision in the session's synthesis as it is taken; once the person approves the synthesis, open the linked changes from it, each citing the synthesis under Decisions with `approved_at` its date, and build them one after another in the background as `pnpm exec factory work-order dispatch <name>` says. One-part intentions go on as today.
- [ ] In `schemas/shared/phases/plan/SKILL.md`, limit the last sentence of step 4 (open the change before the first question of a design session) to a one-part intention.

The documentation and the proof follow the skill; these may go in parallel.

- [ ] Add to `docs/flow.md` a paragraph "An intention with several parts": one session, one synthesis, then the linked changes.
- [ ] Add to `test/schemas/flow/plan.test.ts` the rule "An intention with several parts is decided in one session before any change opens", one case per example of its outline, reading the skill's text.
- [ ] Verify the phase with `pnpm run check:schemas`. @unchanged

## Feedback

## Next step

Waits for the person's approval (open questions 1–3). Once approved: `implement`, `verify`, `archive`, and delivery as the delivery runbook says.
