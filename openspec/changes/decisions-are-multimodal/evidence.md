---
change: decisions-are-multimodal
verdict: verified
digest: c90385c50dcfe9611a26f8d973c71e8e16756b3bf9a94effa352680bc2e3c00a
---

# Evidence of decisions-are-multimodal

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/changes/add-orders/plan.md`, `missing`, is reported `stale` | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/changes/add-orders/plan.md`, `written after the artifact`, is reported `fresh` | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/changes/add-orders/plan.md`, `written before the artifact changed`, is reported `stale` | passed |
| factory/planning/make-reading-copies | An artifact to show gets a reading copy outside the repository | the reading copy of `openspec/adr/product/money.md`, `missing`, is reported `stale` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `es` of the project and `none` of the person names `a copy in es outside the repository` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `none` of the project and `pt` of the person names `a copy in pt outside the repository` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `es` of the project and `pt` of the person names `a copy in pt outside the repository` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `none` of the project and `none` of the person names `no copy` | passed |
| factory/planning/make-reading-copies | The person's language overrides the project's | the language `en` of the project and `none` of the person names `no copy` | passed |
| factory/planning/make-reading-copies | Only what the specification tool keeps gets a reading copy | asking a reading copy of `openspec/changes/add-orders/plan.md` exits with `0` | passed |
| factory/planning/make-reading-copies | Only what the specification tool keeps gets a reading copy | asking a reading copy of `src/orders/order.ts` exits with `1` | passed |
| factory/planning/make-reading-copies | Only what the specification tool keeps gets a reading copy | asking a reading copy of `README.md` exits with `1` | passed |
| factory/planning/make-reading-copies | A spike with no text is shown as it is | the spike `openspec/changes/add-orders/spikes/orders.html` is read through `a copy in es outside the repository` | passed |
| factory/planning/make-reading-copies | A spike with no text is shown as it is | the spike `openspec/changes/add-orders/spikes/success.mp3` is read through `the artifact as it is` | passed |
| factory/planning/make-reading-copies | A spike with no text is shown as it is | the spike `openspec/changes/add-orders/spikes/orders.png` is read through `the artifact as it is` | passed |
| factory/planning/make-reading-copies | A spike with no text is shown as it is | the spike `openspec/changes/add-orders/spikes/walkthrough.mp4` is read through `the artifact as it is` | passed |
| flow/plan-validation | A plan with an open question is not ready | a plan listing `0` open question(s) is `ready` | passed |
| flow/plan-validation | A plan with an open question is not ready | a plan listing `1` open question(s) is `not ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `decision` block `money-in-cents` with `1` operation tag(s) makes the change `ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `decision` block `money-in-cents` with `0` operation tag(s) makes the change `not ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `decision` block `money-in-cents` with `2` operation tag(s) makes the change `not ready` | passed |
| flow/plan-validation | Every durable block carries exactly one operation tag | the `procedure` block `prod-logs` with `0` operation tag(s) makes the change `not ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@adds` on `money-in-cents` against the consolidated decisions `none` is `ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@adds` on `money-in-cents` against the consolidated decisions `money-in-cents` is `not ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@replaces:money-in-cents` on `money-as-decimal` against the consolidated decisions `money-in-cents` is `ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@replaces:money-in-cents` on `money-as-decimal` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@modifies:money-in-cents` on `money-in-cents` against the consolidated decisions `money-in-cents` is `ready` | passed |
| flow/plan-validation | An operation tag holds against the consolidated tree | `@removes:no-router` on `no-router` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An operation on a standing block records the origin it saw | `@modifies:money-in-cents` with base `2026-11-01-add-money` on a block of origin `2026-11-01-add-money` is `ready` | passed |
| flow/plan-validation | An operation on a standing block records the origin it saw | `@modifies:money-in-cents` with base `2026-11-01-add-money` on a block of origin `2026-11-08-add-refunds` is `not ready` | passed |
| flow/plan-validation | An operation on a standing block records the origin it saw | `@removes:money-in-cents` with base `none` on a block of origin `2026-11-01-add-money` is `not ready` | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@applies` makes the change not ready | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@enforced` makes the change not ready | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@area` makes the change not ready | passed |
| flow/plan-validation | A decision says where it applies and what enforces it | a decision block lacking `@topic` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure block lacking `@purpose` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure block lacking `@env` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure block lacking `@topic` makes the change not ready | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure of purpose `diagnose` makes the change `ready` | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure of purpose `setup` makes the change `ready` | passed |
| flow/plan-validation | A procedure says its purpose and its environments | a procedure of purpose `misc` makes the change `not ready` | passed |
| flow/plan-validation | A procedure holds where a secret is kept, never the secret | a procedure step holding `the name of the secret's store` makes the change `ready` | passed |
| flow/plan-validation | A procedure holds where a secret is kept, never the secret | a procedure step holding `a value shaped like an access key` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `app-domain` placed `inside a phase` makes the change `ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `react-ui` placed `inside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `app-domain` placed `outside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `none` placed `inside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `none` placed `inside a phase` makes the change `ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `app-domain` placed `inside a phase` makes the change `not ready` | passed |
| flow/plan-validation | Every task belongs to one workstream of the schema | a task naming `none` placed `outside a phase` makes the change `not ready` | passed |
| flow/plan-validation | A change without delta specs says so | `1` delta spec(s) with the no-behaviour mark `absent` is `ready` | passed |
| flow/plan-validation | A change without delta specs says so | `0` delta spec(s) with the no-behaviour mark `set` is `ready` | passed |
| flow/plan-validation | A change without delta specs says so | `0` delta spec(s) with the no-behaviour mark `absent` is `not ready` | passed |
| flow/plan-validation | A change without delta specs says so | `1` delta spec(s) with the no-behaviour mark `set` is `not ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `clean-cli` change naming `api` is `ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `spec-plan` change naming `contracts` is `ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `spec-plan` change naming `api` is `not ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `clean-cli` change naming `web` is `not ready` | passed |
| flow/plan-validation | A change names one declared product of its schema | a `clean-cli` change naming `none` is `not ready` | passed |
| flow/plan-validation | Linked changes name each other | `add-orders-api` linking `add-orders-web`, which links `add-orders-api`, is `ready` | passed |
| flow/plan-validation | Linked changes name each other | `add-orders-api` linking `add-orders-web`, which links `none`, is `not ready` | passed |
| flow/plan-validation | Linked changes name each other | `add-orders-api` linking `missing-change`, which links `none`, is `not ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `2026-11-16` makes the change `ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `declined` makes the change `ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `none` makes the change `not ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `access` probed `yesterday` makes the change `not ready` | passed |
| flow/plan-validation | An access procedure records that it was probed | a procedure of purpose `diagnose` probed `none` makes the change `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `declined` and `1` spike task(s) is `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `none` and `1` spike task(s) is `not ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `yesterday` and `1` spike task(s) is `not ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `not ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `not ready` #2 | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `2026-11-16` and `1` spike task(s) is `not ready` #3 | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `none` and `1` spike task(s) is `not ready` #2 | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-react` change with a screen approved `none` and `0` spike task(s) is `ready` | passed |
| flow/plan-validation | Every screen a web change lists is approved | a `clean-cli` change with a screen approved `none` and `0` spike task(s) is `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:agent` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:person @by:agent` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `line under Decisions` tagged `@by:someone` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `architecture decision` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `architecture decision` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `procedure` tagged `@by:agent` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `procedure` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `screen` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `screen` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `added requirement` tagged `@by:agent` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `added requirement` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | Every decision names who took it | a `modified requirement` tagged `@by:person` makes the change `ready` | passed |
| flow/plan-validation | Every decision names who took it | a `modified requirement` tagged `none` makes the change `not ready` | passed |
| flow/plan-validation | A change is ready only once the person approved its plan | a plan approved `2026-11-17` makes the change `ready` | passed |
| flow/plan-validation | A change is ready only once the person approved its plan | a plan approved `none` makes the change `not ready` | passed |
| flow/plan-validation | A change is ready only once the person approved its plan | a plan approved `yesterday` makes the change `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:person` against the consolidated decisions `none` is `ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:no-fork` against the consolidated decisions `none` is `ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:precedent:rounding` against the consolidated decisions `rounding` is `ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:precedent:rounding` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:hunch` against the consolidated decisions `none` is `not ready` | passed |
| flow/plan-validation | An architecture decision the agent took states its basis | an architecture decision tagged `@by:agent @basis:no-fork @basis:precedent:rounding` against the consolidated decisions `rounding` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `configured` and a model sure at `0.95` is `ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `configured` and a model sure at `0.60` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `configured` and a model sure at `unreachable` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` with the key `absent` and a model sure at `unreachable` is `ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:precedent:rounding` with the key `configured` and a model sure at `0.92` is `ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:precedent:rounding` with the key `configured` and a model sure at `0.40` is `not ready` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` judged at `0.95` is asked `once` when its text `stays` | passed |
| flow/plan-validation | The decision model judges the basis of an agent's architecture decision | a decision tagged `@basis:no-fork` judged at `0.95` is asked `twice` when its text `changes` | passed |
| flow/plan-validation | Every task names what it changes | a task written `app-domain: write `RestrictedAreaValueObject` with `covers(path)`` as `first` makes the change `ready` | passed |
| flow/plan-validation | Every task names what it changes | a task written `app-domain: model the plant and its lines` as `first` makes the change `not ready` | passed |
| flow/plan-validation | Every task names what it changes | a task written `app-domain: verify the phase: `pnpm run test -- test/unit/change-control`` as `last` makes the change `ready` | passed |
| flow/plan-validation | Every task names what it changes | a task written `app-domain: verify the phase` as `last` makes the change `not ready` | passed |
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `0.95` with the key `configured` is `ready` | passed |
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `0.40` with the key `configured` is `ready` | passed |
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `unreachable` with the key `configured` is `ready` | passed |
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `unreachable` with the key `absent` is `ready` | passed |
| flow/plan-validation | A decision's spike is a file the change holds | a decision whose spike `exists` makes the change `ready` | passed |
| flow/plan-validation | A decision's spike is a file the change holds | a decision whose spike `exists` makes the change `ready` #2 | passed |
| flow/plan-validation | A decision's spike is a file the change holds | a decision whose spike `is named but missing` makes the change `not ready` | passed |
| flow/plan-validation | A decision's spike is a file the change holds | a decision whose spike `lies outside the change` makes the change `not ready` | passed |
| flow/plan-validation | A decision's spike is a file the change holds | a decision whose spike `is not named` makes the change `ready` | passed |
| flow/plan | A decision better seen than read is decided on its spike | deciding `the sound the product plays on success` shows `spikes/success.mp3` and records it `with @spike:spikes/success.mp3 @by:person` | passed |
| flow/plan | A decision better seen than read is decided on its spike | deciding `the layout of the order status diagram` shows `spikes/status.html` and records it `with @spike:spikes/status.html @by:person` | passed |
| flow/plan | A decision better seen than read is decided on its spike | deciding `how many times an import is retried` shows `no spike` and records it `as text @by:person` | passed |

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| cli-framework: remove `releasedWorkOrders` from `factory/floor/framework/controllers/floor.controller.ts`, with its import of `ListReleasedWorkOrdersUseCase` | `factory/floor/framework/controllers/floor.controller.ts` | changed |
| app-domain: delete `factory/floor/application/use-cases/list-released-work-orders.use-case.ts` | `factory/floor/application/use-cases/list-released-work-orders.use-case.ts` | changed |
| app-domain: remove `isReleased` from `factory/floor/domain/aggregates/work-order.aggregate.ts` | `factory/floor/domain/aggregates/work-order.aggregate.ts` | changed |
| modules: make `BRANCH` and `refOf` module-private in `tools/release.ts` | `tools/release.ts` | changed |
| app-domain: write `shownAsIs` in `factory/planning/domain/services/reading-copy.service.ts` | `factory/planning/domain/services/reading-copy.service.ts` | changed |
| app-domain: make `MakeReadingCopiesUseCase` in `factory/planning/application/use-cases/make-reading-copies.use-case.ts` name a spike `shownAsIs` as `<source> as is`, with no copy path and no fingerprint recorded | `factory/planning/application/use-cases/make-reading-copies.use-case.ts` | changed |
| app-domain: handle `the artifact as it is` in `commandNamesCopy` of `test/acceptance/planning/make-reading-copies.feature.steps.ts` | `test/acceptance/planning/make-reading-copies.feature.steps.ts` | changed |
| app-domain: add a unit case for `shownAsIs` in `test/unit/planning/domain/services/reading-copy.service.test.ts`, a new file | `test/unit/planning/domain/services/reading-copy.service.test.ts` | changed |
| app-domain: in `schemas/shared/instructions/flow.md`, add spikes to the artifacts shown through reading copies: a copy of an HTML spike translates only the text the page shows and keeps its markup, styles and scripts; a spike `factory artifact read` reports `as is` is linked as it is | `schemas/shared/instructions/flow.md` | changed |
| app-domain: widen `isSpike` in `schemas/spec-plan/validators/standard/validator.ts` to any file under the spikes folder, with screens still requiring an HTML file | `schemas/spec-plan/validators/standard/validator.ts` | changed |
| app-domain: write `decisionSpikeHeld` in `schemas/spec-plan/validators/standard/validator.ts` and add it to `RULES` after `screenApproved` | `schemas/spec-plan/validators/standard/validator.ts` | changed |
| app-domain: write the step `decisionSpike` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`, and run `pnpm run factory:dev gauge make` | `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts` | changed |
| app-domain: in the plan instruction of `schemas/spec-plan/schema.ts`, add the paragraph on spikes as decisions: any schema, the four media, made while the question is open, shown where the person decides, notes as answers, `@spike:spikes/<file>` on the Decisions line | `schemas/spec-plan/schema.ts` | changed |
| app-domain: update the comment under `## Decisions` in `schemas/spec-plan/templates/plan.md` to show a line ending in `@spike:spikes/<file> @by:person` | `schemas/spec-plan/templates/plan.md` | changed |
| app-domain: add the step for decision spikes to `schemas/shared/phases/plan/SKILL.md`, before the approval: make the spike while the question is open, show it where the person decides (the design session's page, or linked beside the question), apply the notes, show it again, record it | `schemas/shared/phases/plan/SKILL.md` | changed |
| app-domain: generalize `schemas/shared/phases/plan/references/spike.md` to decisions: one file and one question per spike, HTML by default and an image, audio or video only when a page cannot show the decision, the HTML rules kept for pages, an image, audio or video kept short and named after its question | `schemas/shared/phases/plan/references/spike.md` | changed |
| app-domain: describe decision spikes in `docs/flow.md` next to the web change's screens | `docs/flow.md` | changed |
| app-domain: add the checks to `test/schemas/flow/plan-instruction.ts` | `test/schemas/flow/plan-instruction.ts` | changed |

## Procedures

None.
