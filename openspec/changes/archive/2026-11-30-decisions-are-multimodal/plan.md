---
name: decisions-are-multimodal
description: A decision can be a spike in any medium, seen and annotated by the person while they decide, with reading copies for the spikes that hold text; and the controller methods no route reaches are removed.
created_at: 2026-11-30
created_by: Edgar
approved_at: 2026-11-30
schema: clean-cli
---

# Decisions are multimodal

## Goal

A decision is not only text. When it is better seen or heard than read, the plan makes its spike while the question is open, in whatever medium it calls for: a self-contained HTML page, an image, an audio or a video. The person sees the spike and leaves notes on it where they decide. The decision line names the spike. A spike that holds text gets a reading copy in the person's language; one with no text is shown as it is. The factory also loses the use case nothing needs, with its controller method.

## Findings

- The schema knows spikes only as the HTML screens of a web schema's spike workstream (`## Screens`, `@spike`, rule `screen-approved`). A decision under Decisions cannot name one. Source: `schemas/spec-plan/schema.ts`, `schemas/spec-plan/validators/standard/validator.ts` (`isSpike` requires `.html`), `openspec/adr/product/flow.md` (`spike-while-planning`), 2026-11-30.
- In `mau`, `02-interactive-journeys` (clean-react) was decided on Easel, but its spike `spikes/desk.html` was written after the synthesis was approved. The person never saw it while deciding and could not leave notes on it. Source: `~/Documents/dev/personal/mau/openspec/changes/archive/2026-11-27-02-interactive-journeys/plan.md`, and the pending note in this repository's `AGENTS.md`, 2026-11-30.
- The Easel side (rendering an artifact by local path, notes anchored on it, skip and reopen) is pending in `~/Documents/dev/personal/agent- web-interface/AGENTS.md`, which says to agree it here first. Source: that file, 2026-11-30.
- `factory artifact read` already accepts any file under `openspec/`, spikes included, and fingerprints its bytes. The flow instruction that tells the agent how to write a copy names only Markdown artifacts and Markdown keywords. Source: `factory/planning/domain/services/reading-copy.service.ts`, `schemas/shared/instructions/flow.md`, 2026-11-30.
- `controller-method-per-use-case` requires one public controller method per use case of a module, so `buildingWorkOrders`, `archiveOrder` and `findSuspectProcedures` stand for use cases the plant and `MaintainEquipmentUseCase` still run, and stay. Source: `schemas/shared/frameworks/backend/controllers.rules.ts`, a failed `line check`, 2026-11-30.
- No route reaches `FloorController.buildingWorkOrders`, `archiveOrder` or `releasedWorkOrders`, or `MaintenanceController.findSuspectProcedures`: the routes use only `implement`, `handoff` and `doctor`, and the plant calls the use cases directly. `ListReleasedWorkOrdersUseCase` and `WorkOrderAggregate.isReleased` are used only by `releasedWorkOrders`. All of them date from `ce2849d`. Source: `npx fallow dead-code --format json` checked with `git grep -w`, `factory/*/framework/handlers/*.routes.ts`, 2026-11-30.
- `tools/release.ts` exports `BRANCH` and `refOf`, which only that file uses. Source: `git grep -n "BRANCH\b\|refOf"`, 2026-11-30.

## Decisions

- Decisions are multimodal: a spike is one way of writing a decision, like a Decisions line or an architecture decision, and the person approves it while deciding. Writing the spike after the synthesis was discarded. @by:person
- A spike can be a self-contained HTML page, an image, an audio or a video. HTML is the default and the usual medium of a software change; an image, an audio or a video is the exception, for a decision a page cannot show. HTML only, as today, was discarded: a sound or a motion cannot be judged in a page that only describes it. @by:person
- A spike with no text (an image, an audio or a video) is shown to the person as it is; `factory artifact read` reports it `as is`. A translated transcript or subtitles beside it was discarded: a second artifact to keep in step, for what is the exception. @by:person
- A spike lives in the change, at `openspec/changes/<change>/spikes/<file>`, and is archived with it. The Decisions line it settles names it with `@spike:spikes/<file>`. A separate folder per medium was discarded, and so was a spike outside the change. @by:agent
- Screens keep their own `## Screens` blocks, with `screen-approved` unchanged: a screen is the web case of a decision, and its journeys become end-to-end tests. Folding screens into Decisions was discarded: it would break the spike workstream's contract. @by:agent
- Spikes are written in English, like every artifact of the project. The person reads them through reading copies, never through a translation written in the project. @by:agent
- Easel's part (an artifact rendered from a local path, notes anchored on it) belongs to `agent- web-interface`. This change only says where the spike is shown ("the design session's page") and that notes are answers. Building it here was discarded. @by:agent
- The dead code is removed in the same change because the person asked for one change. A separate `remove-unrouted-controller-methods` change was discarded. @by:person
- Phase 1 counts as verified when `line check` passes and `pnpm run check` fails only on the generated tests of Phases 2 and 3, which `stage start` writes at once. @by:agent
- The pending section of `AGENTS.md` is a local edit that was never committed. Once this change ships in a release, the delivery restores `AGENTS.md` to `HEAD`, which removes it. @by:agent

## Open questions

## Architecture decisions

### Decision: decisions-are-multimodal · A decision better seen than read is decided on its spike

@adds @area:product @topic:flow @applies:phases,schemas @enforced:decision-spike-held,plan-skill @by:person

A decision of any schema's change MAY be written as a spike: a file under the change's `spikes/` folder a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision. The plan phase SHALL make it while the question is open, SHALL show it to the person where they decide, SHALL take their notes on it as their answer, and SHALL name it on the decision it settles with `@spike:spikes/<file>`. A spike SHALL NOT be written after the decision it shows was taken. A spike that holds text SHALL be read through a reading copy; one that holds none SHALL be shown as it is.

**Why** In `mau`, the person approved a synthesis whose spike was written afterwards, so they never saw it on the page and could not correct it. A sound, a motion or a layout cannot be judged from text that describes it.

**Alternatives** Spikes only for a web change's screens, written after the synthesis, was discarded: it is the gap that was found. One folder per medium was discarded: one `spikes/` folder is all validation and archive need.

**Consequences** Any change may hold binary files under `spikes/`. The skill that runs the design session has to show a spike from its file and return the notes on it. Validation refuses a decision whose spike the change does not hold.

## Procedures

## Screens

## Phases

### Phase 1: No use case is left that nothing needs

**Seams**

```ts
// factory/floor/framework/controllers/floor.controller.ts
export class FloorController extends BaseController {
  static buildingWorkOrders(request: CliRequest): Promise<ControllerResult>;
  static archiveOrder(request: CliRequest): Promise<ControllerResult>;
  static handoff(request: CliRequest): Promise<ControllerResult>;
  static implement(request: CliRequest): Promise<ControllerResult>; // releasedWorkOrders is gone
}
```

**Tests**

- No suite changes: no test calls a removed method. `line check` and `pnpm run check` stay green.

- [x] cli-framework: remove `releasedWorkOrders` from `factory/floor/framework/controllers/floor.controller.ts`, with its import of `ListReleasedWorkOrdersUseCase`
- [x] app-domain: delete `factory/floor/application/use-cases/list-released-work-orders.use-case.ts`
- [x] app-domain: remove `isReleased` from `factory/floor/domain/aggregates/work-order.aggregate.ts`
- [x] modules: make `BRANCH` and `refOf` module-private in `tools/release.ts`
- [x] modules: verify the phase: `pnpm run factory:dev line check` and `pnpm run check`

### Phase 2: A spike with no text is shown as it is

**Seams**

```ts
// factory/planning/domain/services/reading-copy.service.ts
export class ReadingCopyService {
  shownAsIs(path: string): boolean; // an image, an audio or a video: .png .jpg .jpeg .gif .webp .mp3 .wav .ogg .m4a .mp4 .webm .mov
}
// factory/planning/application/use-cases/make-reading-copies.use-case.ts
type Reading = { source: string; copy: string; fresh: boolean } | { source: string; asIs: true };
// printed line for one shown as it is: "<source> as is"
```

**Tests**

- `test/acceptance/planning/make-reading-copies.feature.test.ts` gains the four rows of "A spike with no text is shown as it is". `commandNamesCopy` accepts `the artifact as it is`, a reading whose line is `<source> as is`.

- [x] app-domain: write `shownAsIs` in `factory/planning/domain/services/reading-copy.service.ts`
- [x] app-domain: make `MakeReadingCopiesUseCase` in `factory/planning/application/use-cases/make-reading-copies.use-case.ts` name a spike `shownAsIs` as `<source> as is`, with no copy path and no fingerprint recorded
- [x] app-domain: handle `the artifact as it is` in `commandNamesCopy` of `test/acceptance/planning/make-reading-copies.feature.steps.ts`
- [x] app-domain: add a unit case for `shownAsIs` in `test/unit/planning/domain/services/reading-copy.service.test.ts`, a new file
- [x] app-domain: in `schemas/shared/instructions/flow.md`, add spikes to the artifacts shown through reading copies: a copy of an HTML spike translates only the text the page shows and keeps its markup, styles and scripts; a spike `factory artifact read` reports `as is` is linked as it is
- [x] app-domain: verify the phase: `pnpm run test:changed`

### Phase 3: A decision is decided on its spike

**Seams**

```ts
// schemas/spec-plan/validators/standard/validator.ts
const isSpike: (dir: string, path: string, extension?: string) => boolean; // `.html` only for a screen
const decisionSpikeHeld: Rule; // rule "decision-spike-held": each Decisions line tagged @spike names an existing file under spikes/
// schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts
decisionSpike(path: string, spike: string): Promise<void>;
```

**Tests**

- `plan-validation.feature.test.ts` gains the five rows of "A decision's spike is a file the change holds".
- `test/schemas/flow/plan-instruction.ts` checks that the plan instruction and the plan skill say a decision may be a spike in any of the four media, shown where the person decides, with `@spike:spikes/<file>` on the decision, and never written after it.

- [x] app-domain: widen `isSpike` in `schemas/spec-plan/validators/standard/validator.ts` to any file under the spikes folder, with screens still requiring an HTML file
- [x] app-domain: write `decisionSpikeHeld` in `schemas/spec-plan/validators/standard/validator.ts` and add it to `RULES` after `screenApproved`
- [x] app-domain: write the step `decisionSpike` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`, and run `pnpm run factory:dev gauge make`
- [x] app-domain: in the plan instruction of `schemas/spec-plan/schema.ts`, add the paragraph on spikes as decisions: any schema, the four media, made while the question is open, shown where the person decides, notes as answers, `@spike:spikes/<file>` on the Decisions line
- [x] app-domain: update the comment under `## Decisions` in `schemas/spec-plan/templates/plan.md` to show a line ending in `@spike:spikes/<file> @by:person`
- [x] app-domain: add the step for decision spikes to `schemas/shared/phases/plan/SKILL.md`, before the approval: make the spike while the question is open, show it where the person decides (the design session's page, or linked beside the question), apply the notes, show it again, record it
- [x] app-domain: generalize `schemas/shared/phases/plan/references/spike.md` to decisions: one file and one question per spike, HTML by default and an image, audio or video only when a page cannot show the decision, the HTML rules kept for pages, an image, audio or video kept short and named after its question
- [x] app-domain: describe decision spikes in `docs/flow.md` next to the web change's screens
- [x] app-domain: add the checks to `test/schemas/flow/plan-instruction.ts`
- [x] app-domain: verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: controller-method-per-use-case requires one public controller method per use case: buildingWorkOrders, archiveOrder and findSuspectProcedures stay, as the controller methods of use cases still in use. Phase 1 now removes only releasedWorkOrders, ListReleasedWorkOrdersUseCase, isReleased and the two exports of tools/release.ts.
- **the verify phase**: The isSpike task named the spikes folder and the .html extension in backticks, which the task proof reads as paths; they are now plain words.

## Next step

Implement every phase in order.
