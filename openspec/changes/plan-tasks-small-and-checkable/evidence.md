---
change: plan-tasks-small-and-checkable
verdict: verified
digest: 0f1d103c56fa3051181c754c7889e88b531b62d97ad6eed18885647206ca65a9
---

# Evidence of plan-tasks-small-and-checkable

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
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
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `0.40` with the key `configured` is `not ready` | passed |
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `unreachable` with the key `configured` is `not ready` | passed |
| flow/plan-validation | The decision model judges whether each task is one checkable step | a task the decision model holds at `unreachable` with the key `absent` is `ready` | passed |
| flow/plan | A plan lists one task per step a verifier checks | the plan instruction teaches small tasks | passed |
| implementer | Verify checks every path a ticked task names | a ticked task naming ``src/orders/domain/value-objects/money.value-object.ts`` that is `changed` on the branch makes the change `verified` | passed |
| implementer | Verify checks every path a ticked task names | a ticked task naming ``src/orders/domain/value-objects/money.value-object.ts`` that is `unchanged` on the branch makes the change `not verified` | passed |
| implementer | Verify checks every path a ticked task names | a ticked task naming ``src/orders/domain/value-objects/money.value-object.ts`` that is `absent` on the branch makes the change `not verified` | passed |

## Checks

Every check passes.

## Review

Skipped: the project configures no OPENAI_API_KEY.

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| app-domain: write `taskNamesTarget` in `validator.ts`: a task with no backticked text is a finding naming the task and its phase | `validator.ts` | changed |
| app-domain: write `phaseClosesWithCommand` in `validator.ts`: a phase whose last task holds no backticked command (text starting with `pnpm`, `node`, `npx`, `git` or `apm`) is a finding naming the phase | `validator.ts` | changed |
| app-domain: write `taskJudgements` in `validator.ts`, returning one `JudgementRequest` per task with block `task:<phase>.<task>`, state `<phase title>\n\n<task text>` and the question under Decisions | `validator.ts` | changed |
| app-domain: write `taskIsOneStep` in `validator.ts`, mirroring `decisionBasisHolds`: no answer, an error or an answer under `SURE` is a finding telling the agent to split the task into one task per file, object or command | `validator.ts` | changed |
| app-domain: write the steps `phaseTaskAt` and `taskJudgedAt` in `plan-validation.feature.steps.ts`, and run `pnpm run factory:dev gauge make` | `plan-validation.feature.steps.ts` | changed |
| app-domain: rewrite `PHASES` in `schemas/spec-plan/schema.ts` to say a task names in backticks the one file, object or command it changes, and a phase's last task names its verifying command, with the example: broad "Model Plant, Line and WorkOrder" split into "write `PlantEntity` in `…/plant.entity.ts`", "write `LineEntity` in `…/line.entity.ts`" and "write `WorkOrderEntity` in `…/work-order.entity.ts`" | `schemas/spec-plan/schema.ts` | changed |
| app-domain: rewrite `PHASES` in `schemas/clean-cli/schema.ts` the same way, keeping `<workstream>: <task>` | `schemas/clean-cli/schema.ts` | changed |
| app-domain: rewrite `PHASES` in `schemas/clean-react/schema.ts` the same way, keeping its spike sentence | `schemas/clean-react/schema.ts` | changed |
| app-domain: rewrite `PHASES` in `schemas/clean-lambda/schema.ts` the same way | `schemas/clean-lambda/schema.ts` | changed |
| app-domain: update the template's task lines in `schemas/spec-plan/templates/plan.md` to `- [ ] <workstream>: <one step, naming in backticks the file, object or command it changes>` and `- [ ] <workstream>: verify the phase: \`<command>\`` | `schemas/spec-plan/templates/plan.md` | changed |
| app-domain: write `test/schemas/flow/plan-instruction.ts` with the checks under **Tests**, imported by `test/schemas/flow/plan.test.ts` | `test/schemas/flow/plan-instruction.ts`, `test/schemas/flow/plan.test.ts` | changed |
| app-domain: write `TaskProofSchema` and `TaskProofProps` in `factory/inspection/domain/schemas/task-proof.schema.ts` | `factory/inspection/domain/schemas/task-proof.schema.ts` | changed |
| app-domain: write `TaskProofValueObject` with `proved` in `factory/inspection/domain/value-objects/task-proof.value-object.ts` | `factory/inspection/domain/value-objects/task-proof.value-object.ts` | changed |
| app-domain: add `tasks: TaskProofProps[]` to `QualityCertificateSchema` in `quality-certificate.schema.ts` | `quality-certificate.schema.ts` | changed |
| infrastructure: add `changedPaths(root)` to `final-inspection.adapter-interface.ts` | `final-inspection.adapter-interface.ts` | changed |
| adapters: implement `changedPaths` in `final-inspection.adapter.ts` with `git diff --name-only $(git merge-base HEAD main)` plus untracked files | `final-inspection.adapter.ts` | changed |
| infrastructure: in `final-inspection.repository-implementation.ts`, expose the ticked tasks of the plan (from `PlanDocument`) and the changed paths to the use case | `final-inspection.repository-implementation.ts` | changed |
| adapters: in `quality-certificate-file.adapter.ts`, write a `## Tasks` section to `evidence.md` with one row per ticked task: task, paths checked, result | `quality-certificate-file.adapter.ts`, `evidence.md` | changed |
| app-domain: write the outline "a ticked task naming `<named>`…" with its givens `tickedTaskNaming` and `namedPathState` in `test/schemas/implementer/task-proof.ts`, imported by `test/schemas/implementer.test.ts` | `test/schemas/implementer/task-proof.ts`, `test/schemas/implementer.test.ts` | changed |
| app-domain: write `test/unit/inspection/domain/value-objects/task-proof.value-object.test.ts` with the case under **Tests** | `test/unit/inspection/domain/value-objects/task-proof.value-object.test.ts` | changed |
| app-domain: add the unproved-task cases to `test/unit/inspection/domain/aggregates/quality-certificate.aggregate.test.ts` | `test/unit/inspection/domain/aggregates/quality-certificate.aggregate.test.ts` | changed |
| infrastructure: add the `changedPaths` case to `test/integration/inspection/final-inspection-repository.test.ts` | `test/integration/inspection/final-inspection-repository.test.ts` | changed |
| app-domain: add to `schemas/shared/phases/verify/SKILL.md`, step 4, that a `not verified` naming a task means the task's named file did not change, and that the fix is to do the task or correct the plan through feedback | `schemas/shared/phases/verify/SKILL.md` | changed |

## Procedures

None.
