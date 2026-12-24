---
name: core-speaks-the-business
description: The domain and the application of a product are named in the words of its business, never of a technology, and a use case serves the one request its name says.
created_at: 2026-12-24
created_by: Edgar
approved_at: 2026-12-24
schema: clean-backend
---

# The core speaks the business

## Goal

No module and no file of a product's domain or application is named after a provider or a protocol, and no use case reads its own input to find out which request it was given. Two deterministic rules hold both, a new rubric row judges the names no list can hold, and the plan and app-domain skills stop such a name before code is written for it.

## Findings

- A consumer project shipped `ConnectGithubUseCase`, whose `execute({ workspace, departure, grant, account })` holds five branches on its own input: two are steps of an authorization handshake, one reads, one disconnects and one chooses. Its spec folder is `connect-github`. Source: `mau/apps/server/src/repository/application/use-cases/connect-github.use-case.ts` and `mau/openspec/specs/server/repository/connect-github`, 2026-12-24.
- The person said that a provider or an agent is infrastructure, that a use case named after one breaks the model before any branch is written, and that a use case so modelled has almost no reason to hold a conditional. Source: this session, 2026-12-24.
- The use case takes its name from the folder of its spec, written in the plan phase. The app-domain skill receives it named and may not edit the generated test. Source: `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md`, 2026-12-24.
- The app-domain skill says to use the ubiquitous language of the context, with no check and no counterexample behind it. Source: the same file, 2026-12-24.
- S25 lets a use case branch "on whether to read, write or stop", and `use-case-branches-on-no-closed-set` only catches a comparison with a member of a closed set. A branch on an optional parameter passes both. Source: `schemas/shared/cores/clean-core/review/RUBRIC.md` and `application.rules.ts`, 2026-12-24.
- The reference module keeps `if (!props) throw new InvoiceNotFoundException(invoiceId)` in two use cases: a branch on what a repository answered, never on the input. Source: `application.examples.md`, section `reference`, 2026-12-24.
- No file under `factory/*/domain` or `factory/*/application` holds one of the words the new naming rule lists. 18 of the factory's 30 use cases hold a conditional, some on their own input (`origin === undefined` in `publish-artifacts.use-case.ts`, `args.includes("--written")` in `make-reading-copies.use-case.ts`). Source: `find` and `grep` over `factory`, 2026-12-24.
- `factory work-order inspect` of the working tree checks the factory's own code with the rules of the working tree: `use-case-serves-one-request` flags `prepare-line`, `dispatch-work-order`, `hold-stage` and `publish-artifacts`, and `core-names-no-technology` flags nothing. Source: `pnpm run factory:dev work-order inspect core-speaks-the-business`, 2026-12-24.
- `test/integration/inspection/stage-hold-repository.test.ts` fails on `main` at 4.0.0 with `Path is a directory`: `rmSync` refuses a link to a folder on Node 24.13. Source: `pnpm exec vitest run test/integration/inspection/stage-hold-repository.test.ts` in the original checkout, 2026-12-24.
- The decision model's key is in the `.env` of the original checkout and was copied to this worktree, where git ignores it. Source: `git check-ignore .env`, 2026-12-24.

## Decisions

- The person does not review the pull request: it is merged once `pnpm run check` passes. @by:person
- The person approved this plan beforehand, asking for the whole delivery without questions ("planéalo, impleméntalo, mergealo en main", "no me preguntes nada"), on 2026-12-24. @by:person
- The factory keeps the new rule in this same change, in its own phase, because verify checks the factory with the rules of the working tree; a second change after the release was discarded: this one could not be verified without it. @by:agent
- A flag of the command line picks the use case in the controller, which translates the transport; the use case never receives it. @by:agent
- Who builds a stage, the agent or a helper, is a fact of the stage and is held by `BuildingStageEntity`; the rules that read it stay in that entity. The main agent's turn is also held by what GitHub lacks, with or without a stage in implementation, so that request is `HoldTurnUseCase`, over `HoldStageUseCase`, which is all a helper is held by. @by:agent
- Whether a work order can be handed off is decided by a domain object of `floor`, built by the use case from what it read; the use case keeps no test of its input. @by:agent
- Publishing an open change, publishing one whose versions were merged, publishing an archived change and moving one archived before are four requests: each is a use case. What they share, writing the issues over the published ones, is the abstract `ChangePublicationUseCase` they extend; a fifth use case that writes was discarded because `controller-method-per-use-case` would ask for a controller method nothing calls. The refusals are answered by `ChangeIssuesValueObject`. @by:agent
- `DispatchWorkOrderUseCase` takes the session's root always, the approved one when the session gives none. A session root that does not exist now fails before a refusal is said, and when archiving the address of the standing specs is read before a loose file is refused; no spec covers either order. @by:agent
- No behaviour changes in phase 5, so it has no delta spec: the standing specs of `factory/engineering`, `factory/floor`, `factory/inspection` and `factory/planning` keep passing. @by:agent
- `use-case-serves-one-request` flags a test of a parameter of `execute`, or of a name destructured from it: its truthiness in an `if` or a ternary, a comparison with `undefined` or `null`, and the `in` operator. A ban on every conditional was discarded: the reference module stops on what a repository answered, and the person said "almost none". @by:agent
- `core-names-no-technology` reads the module's name and the file names under `domain` and `application` against a closed list of providers and protocols no business owns as a word. Reading every identifier was discarded: a list cannot tell `grant` the handshake step from `grant` the subsidy, and S33 asks the decision model that. @by:agent
- The list holds `github`, `gitlab`, `bitbucket`, `oauth`, `saml`, `jwt`, `http`, `https`, `graphql`, `grpc`, `webhook`, `sql`, `sqlite`, `mysql`, `postgres`, `mongo`, `dynamo`, `dynamodb`, `redis`, `kafka`, `s3`, `lambda`, `aws`, `azure`, `firebase`, `supabase`, `stripe`, `paypal`, `slack`, `openai`, `anthropic` and `llm`. `agent`, `model`, `git` and `issue` stay out: a business may own them. @by:agent
- The rule lives in the modules workstream, with the other rules that bind the whole core, so it has one id for domain and application. @by:agent
- S25 keeps its number and changes its question; S33 is new. A new row for the branch on the input was discarded: the deterministic rule holds it and S25 already owns branches. @by:agent
- The skills change with no delta spec of `flow/plan`: what they teach is held by the two rules and by S33. @by:agent

## Open questions

## Architecture decisions

### Decision: core-speaks-the-business · The core is named in the words of the business

@adds @area:product @topic:naming @applies:domain,application @enforced:core-names-no-technology,S33 @by:person

A module, a use case, a domain object and every parameter of the domain and the application SHALL be named for what the business does or holds, in words that stand when the provider, the protocol or the mechanism is replaced. A provider, a protocol or a mechanism SHALL be named only in infrastructure, behind an adapter interface named for its role.

**Why** A name of a technology in the core brings its steps with it: the use case then asks its input which step it is on, and everything reasoned over that model is bent.

**Alternatives** Leave it to the ubiquitous language the app-domain skill already asks for: discarded, because a shipped module named a provider with that sentence in force.

**Consequences** A spec is named before its code, so the question is asked while planning. A project that names a provider in its core fails the check from the release on and adapts through `adapt-to-rules-<version>`.

### Decision: branch-by-responsibility · A branch lives with the responsibility it decides

@modifies:branch-by-responsibility @base:2026-11-28-change-control-review-fixes @area:product @topic:use-cases @applies:schemas,factory @enforced:S25,authorize-write-acceptance,use-case-branches-on-no-closed-set,use-case-serves-one-request @by:person

A branch that decides a domain policy SHALL live in the domain, and one that picks a source SHALL live in infrastructure. A use case SHALL serve the one request its name says: it SHALL NOT read its own input to find out what is asked, and SHALL NOT compare a value with a member of a domain closed set. The only branch left to a use case is whether to read, write or stop on what a domain object or a repository answered.

**Why** A use case reads as orchestration; a policy branch inside it is a hidden state machine, and a branch on its input is several use cases behind one name.

**Alternatives** Forbid every conditional in a use case: discarded, because stopping on a missing record is orchestration.

**Consequences** An optional parameter that changes what a use case does becomes a use case of its own.

## Procedures

## Screens

## Phases

### Phase 1: A use case serves one request

**Proves** architecture/application

A use case that tests its own parameter is asking which request it was given. The rule reads the parameters of `execute`, the names destructured from them included, and flags a test of one of them.

```ts
// schemas/shared/cores/clean-core/workstreams/app-domain/application.rules.ts
{ id: "use-case-serves-one-request" } // application/use-cases: no test of a parameter of execute
```

The rule comes first, then its two cases, which name no provider so that only this rule flags them. The tasks go in series.

- [x] app-domain: write `use-case-serves-one-request` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.rules.ts`, so a use case that tests a parameter of `execute` (its truthiness in an `if` or a ternary, a comparison with `undefined` or `null`, the `in` operator) is a finding
- [x] app-domain: write the case `optional-input-picks-the-request` under a new `## use-case-serves-one-request` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`: `ChangeAccountUseCase.execute({ workspace, account })` that disconnects when `account === null` and chooses otherwise
- [x] app-domain: write the case `flag-picks-the-request` under `## use-case-serves-one-request` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`: `CloseInvoiceUseCase.execute(invoiceId, archive)` with `if (archive)`
- [x] app-domain: record what the tools report on both cases with `pnpm run factory:dev expect application`, so each `expect` block in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md` names its use case file under archunit
- [x] app-domain: regenerate `schemas/shared/cores/clean-core/workstreams/app-domain/application.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the two new cases
- [x] app-domain: verify the phase: `pnpm exec vitest run schemas/shared/cores/clean-core/workstreams/app-domain/application.feature.test.ts` exits 0 @unchanged

### Phase 2: The core names no technology

**Proves** architecture/modules

The rule reads names, not code: the folder of the module and the base name of every file under its `domain` and `application`, split at hyphens and dots, against the closed list under Decisions.

```ts
// schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts
{ id: "core-names-no-technology" } // a module, and a file of domain or application, named with a word of the list
```

- [x] modules: write `core-names-no-technology` in `schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts`, so a module, or a file of its `domain` or `application`, whose name holds a word of the list is a finding on that file, or on every file of the module
- [x] modules: write the case `use-case-named-after-provider` under a new `## core-names-no-technology` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`: `src/module/application/use-cases/connect-github.use-case.ts`
- [x] modules: write the case `entity-named-after-protocol` under `## core-names-no-technology` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`: `src/module/domain/entities/oauth-grant.entity.ts`
- [x] modules: write the case `module-named-after-provider` under `## core-names-no-technology` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`: `src/stripe/domain/entities/payment.entity.ts`
- [x] modules: record what the tools report on the three cases with `pnpm run factory:dev expect modules`, so each `expect` block in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md` names its file under archunit
- [x] modules: regenerate `schemas/shared/cores/clean-core/workstreams/modules/modules.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the three new cases
- [x] modules: verify the phase: `pnpm exec vitest run schemas/shared/cores/clean-core/workstreams/modules/modules.feature.test.ts` exits 0 @unchanged

### Phase 3: The decision model judges the names and the branches

A list cannot hold every technology, nor tell a parameter named for a step of a handshake. S33 asks the decision model, over the names a file of the core declares, whether one would have to be renamed if the technology were replaced. S25 now also asks whether a use case reads its input to find out what is asked.

```md
| S25 | A branch that decides a business rule lives in the domain; a use case serves the one request its name says, and branches only on what a domain object or a repository answered (`branch-by-responsibility`) | Does this use case decide a business rule in a branch (which case applies, which value wins, what a result means), or test its own input to find out which request it was given, instead of asking a domain object or being split into one use case per request? A branch that reads, writes or stops on what a domain object or a repository answered is not one. | application/use-cases | if/else or switch over a field of a domain object; a literal compared in the use case; more than one return value built in the use case; a parameter compared with undefined or null; a flag parameter; an optional parameter that changes what is done |  |
| S33 | A name of the core says what the business does or holds, never the technology that does it (`core-speaks-the-business`) | Read only the file path and the identifiers this file declares: classes, methods, parameters and properties. Would any of them have to be renamed if the provider, the protocol or the storage behind it were replaced, because it names a company, a product, a protocol or a step of one, rather than what the business calls the thing? | domain, application | the name of a company or of a product; a parameter named for a step of a handshake; a class named for how something is done rather than for what is achieved; a word that only an engineer of that technology would use |  |
```

The rows first, then their cases, then the scores, in series: a score is recorded for the question as it stands.

- [x] app-domain: replace the row `S25` in `schemas/shared/cores/clean-core/review/RUBRIC.md` with the one above
- [x] app-domain: add the row `S33` to `schemas/shared/cores/clean-core/review/RUBRIC.md`, after S32, as above
- [x] app-domain: write the case `request-read-from-input`, expecting `yes`, under `## S25 · policy-branch-in-use-case` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md`: a use case that disconnects or chooses by `account === null`
- [x] app-domain: write the section `## S33 · technology-in-the-core` in `schemas/shared/cores/clean-core/workstreams/app-domain/application.examples.md` with the case `provider-in-use-case`, expecting `yes` (`ConnectGithubUseCase.execute({ workspace, grant })`), and its `reference`, expecting `no` (`ChooseCodeAccountUseCase.execute({ workspace, account })`)
- [x] app-domain: refresh `schemas/shared/cores/clean-core/workstreams/app-domain/application.scores.json` with `pnpm run factory:dev expect application --changed`, so S25 and S33 hold a score for their questions as they stand
- [x] app-domain: verify the phase: `pnpm exec vitest run schemas/shared/cores/clean-core/workstreams/app-domain/application.feature.test.ts test/schemas/audit-rubric.test.ts` exits 0 @unchanged

### Phase 4: The skills stop the name before the code

The name of a use case is born in the plan, so the plan skill asks the question there. The app-domain skill sends a spec so named back instead of building it, and teaches both rules where it teaches the others. These tasks may go in parallel.

- [x] add to step 10 of `schemas/shared/phases/plan/SKILL.md` that, before a delta spec is named, its module and its use case are checked against one question (would the name stand if the provider, the protocol or the mechanism were replaced?) and renamed for what its user achieves when it would not
- [x] app-domain: add to the How paragraph of `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md` that a spec whose module or use case names a provider, a protocol or a mechanism is not built: it goes back as feedback on the change (`core-names-no-technology`, S33)
- [x] app-domain: add to `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md`, where it teaches S18 and S25, that a use case serves the one request its name says and never tests its own input to find out which (`use-case-serves-one-request`)
- [x] modules: add `core-names-no-technology` to the Owns line of `schemas/shared/cores/clean-core/workstreams/modules/SKILL.md`
- [x] verify the phase: `pnpm run check:schemas` exits 0 @unchanged

### Phase 5: The factory keeps the rule

Four use cases of the factory test their own input. Each is remodelled so that the request is known before the use case runs: a flag of the command line picks a use case in the controller, and a fact the domain owns moves into the domain object that already decides with it. No test is renamed to pass the rule: a parameter that still picks what a use case does is the defect, whatever it is called. Behaviour stays as the standing specs say.

```ts
// factory/engineering/application/use-cases/prepare-line.use-case.ts
execute(name: string): Promise<string[]>;
// factory/engineering/application/use-cases/list-stale-module-packages.use-case.ts
export class ListStaleModulePackagesUseCase { execute(name: string): Promise<string[]> }

// factory/inspection/domain/schemas/stage-hold.schema.ts: who builds the stage is a fact of it
BuildingStageParams: { /* as today */ helper: boolean }
// factory/inspection/application/use-cases/hold-stage.use-case.ts
execute(building: StageInspection[], session?: string): Promise<StageHoldOutcome>;
// factory/inspection/application/use-cases/hold-turn.use-case.ts: the main agent's turn, its stages and what GitHub lacks
export class HoldTurnUseCase { execute(building: StageInspection[], session?: string): Promise<StageHoldOutcome> }

// factory/floor/domain/value-objects/handoff.value-object.ts: what was read about a work order to hand off
export class HandoffValueObject { get refusal(): string[] | null; get command(): string | null; get approval(): string }
// factory/floor/application/use-cases/dispatch-work-order.use-case.ts keeps its signature and asks the value object

// factory/planning/application/use-cases
export abstract class ChangePublicationUseCase { /* writes the issues of a change over the published ones; no execute */ }
export class PublishArtifactsUseCase { execute(change: string): Promise<Publication> }
export class PublishMergedArtifactsUseCase { execute(change: string): Promise<Publication> }
export class PublishArchivedArtifactsUseCase { execute(change: string, origin: string): Promise<Publication> }
export class MoveArchivedArtifactsUseCase { execute(change: string, origin: string): Promise<Publication> }
```

The four remodels touch different modules and may go in parallel; inside each, the tasks go in series. Engineering first, as the smallest.

- [x] app-domain: remove the `check` parameter from `PrepareLineUseCase` in `factory/engineering/application/use-cases/prepare-line.use-case.ts`, so it only prepares the roots and the module packages
- [x] app-domain: write `ListStaleModulePackagesUseCase` in `factory/engineering/application/use-cases/list-stale-module-packages.use-case.ts`, returning what `staleModulePackages` answers for the line
- [x] backend-framework: in `factory/engineering/framework/controllers/engineering.controller.ts`, answer `--check` from a `checkPackages` method of its own, which calls `ListStaleModulePackagesUseCase`, and leave `prepare` with `PrepareLineUseCase` (`controller-method-per-use-case`)

In inspection, `helper` travels from the command line to six questions `BuildingStageEntity` answers. It becomes a field of the stage, set where the stages are loaded.

- [x] app-domain: add `helper` to `BuildingStageSchema` in `factory/inspection/domain/schemas/stage-hold.schema.ts`
- [x] app-domain: in `factory/inspection/domain/entities/building-stage.entity.ts`, answer `isWaitingForFeedback`, `canComplete` and `reportedWhileAwaitingHelper` from the stage's own `helper`, with no `helper` parameter, and add `passed`, which says what a passing stage records, refuses and hands over
- [x] app-domain: remove the `helper` parameter from `HoldStageUseCase` in `factory/inspection/application/use-cases/hold-stage.use-case.ts`, so every branch asks the entity
- [x] app-domain: add `withUnpublished` to `StageHoldValueObject` in `factory/inspection/domain/value-objects/stage-hold.value-object.ts`, so the changes GitHub lacks hold the turn
- [x] app-domain: write `HoldTurnUseCase` in `factory/inspection/application/use-cases/hold-turn.use-case.ts`, which holds the main agent by its stages and by what is unpublished: a helper with no stage in implementation leaves no stage to ask
- [x] backend-framework: in `factory/inspection/framework/sagas/hold-stage.saga.ts`, pass the stages with their `helper` and call `check(building, session)`
- [x] backend-framework: in `factory/inspection/framework/controllers/inspection.controller.ts`, set `helper` on the stages `loadStages` returns, and answer `--helper` from a `gateHelper` method that calls `HoldStageUseCase` while `gate` calls `HoldTurnUseCase`
- [x] app-domain: adapt `test/acceptance/inspection/hold-stage.feature.steps.ts` to the new signatures, with the same cases
- [x] app-domain: cover what a helper changes in `BuildingStageEntity` in `test/unit/inspection/domain/entities/building-stage.entity.test.ts`
- [x] backend-framework: adapt `test/schemas/sagas/hold-stage.test.ts` to `check(building, session)`

In floor, the refusals are rules about a work order to hand off, so a value object holds them.

- [x] app-domain: write `HandoffSchema` in `factory/floor/domain/schemas/handoff.schema.ts`: the name, the verdict, whether it is published, the runner, the approved checkout and the session's checkout
- [x] app-domain: write `HandoffValueObject` in `factory/floor/domain/value-objects/handoff.value-object.ts`, whose `refusal` gives the lines of each refusal in today's order, and whose `command` gives the runner's command or null for the session
- [x] app-domain: cover `HandoffValueObject` in `test/unit/floor/domain/value-objects/handoff.value-object.test.ts`: not validatable, not ready, unpublished, another checkout, session, runner
- [x] app-domain: in `factory/floor/application/use-cases/dispatch-work-order.use-case.ts`, read the checkouts, build the value object and ask it, with no test of an input and a `sessionRoot` that is always given
- [x] backend-framework: in `factory/floor/framework/controllers/floor.controller.ts`, give the project root as `sessionRoot` when `--session-root` is absent
- [x] app-domain: give `sessionRoot` in `test/acceptance/floor/dispatch-work-order.feature.steps.ts`

In planning, the options `merged`, `origin` and `moving` are four requests.

- [x] app-domain: in `factory/planning/domain/value-objects/change-issues.value-object.ts`, hold the refusals of a publication (`fromArchived` of a loose file, `requireUnedited`, `requireHeldBy`) and what a checkout records of it (`recordedAs`)
- [x] app-domain: write the abstract `ChangePublicationUseCase` in `factory/planning/application/use-cases/publish-artifacts.use-case.ts`, which the four publications extend, holding the writing of the plan's issue and of each phase's, and the closing of the ones left over
- [x] app-domain: narrow `PublishArtifactsUseCase` in `factory/planning/application/use-cases/publish-artifacts.use-case.ts` to an open change: it refuses what changed in GitHub and records what it published
- [x] app-domain: write `PublishMergedArtifactsUseCase` in `factory/planning/application/use-cases/publish-merged-artifacts.use-case.ts`, which publishes without that refusal
- [x] app-domain: write `PublishArchivedArtifactsUseCase` in `factory/planning/application/use-cases/publish-archived-artifacts.use-case.ts`, which refuses a loose file and confirms what GitHub holds
- [x] app-domain: write `MoveArchivedArtifactsUseCase` in `factory/planning/application/use-cases/move-archived-artifacts.use-case.ts`, which reads the archive's folder and finishes the open issues
- [x] backend-framework: in `factory/planning/framework/controllers/planning.controller.ts`, answer each publication from a method of its own: `publish`, `publishMerged` when `--merged` is given, `publishArchived` and `moveArchived`
- [x] backend-framework: in `factory/plant.ts`, call `PlanningController.moveArchived` or `PlanningController.publishArchived` where `publish(name, { origin, moving })` was called
- [x] app-domain: adapt `test/acceptance/planning/publish-artifacts.feature.steps.ts` to the use case of each scenario
- [x] app-domain: adapt `test/acceptance/planning/fetch-artifacts.feature.steps.ts` to `execute(change)`
- [x] app-domain: adapt `test/acceptance/standardization/standardize-work-order.feature.steps.ts` to `PublishArchivedArtifactsUseCase`
- [x] app-domain: adapt `test/acceptance/standardization/repositories/in-memory-archive.repository.ts` to `MoveArchivedArtifactsUseCase`
- [x] app-domain: verify the phase: `pnpm run factory:dev line check` prints no finding of `use-case-serves-one-request`, and `pnpm run check:factory` exits 0 but for the test of phase 6 @unchanged

### Phase 6: The stage hold test runs on this Node

- [x] in `test/integration/inspection/stage-hold-repository.test.ts`, remove the link to the installed schema with `unlinkSync` instead of `rmSync`, so the test passes where `rmSync` refuses a link to a folder
- [x] verify the phase: `pnpm run check` exits 0 @unchanged

## Feedback

- **the verify phase**: The check of app-domain runs the rules of the working tree over the factory's own code, so the factory keeps use-case-serves-one-request in this change: prepare-line, dispatch-work-order, hold-stage and publish-artifacts test their own input. The integration test stage-hold-repository fails on main 4.0.0 too, on Node 24.13, where rmSync refuses a link to a folder; it is repaired here so the change can be verified. Two phases are added and no phase is undone.

## Next step
