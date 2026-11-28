---
name: bounded-contexts-and-sagas
description: The doubts of the Change Control review, decided with the person on Easel on 2026-11-28, applied to every factory module and to clean-core and clean-backend; controllers compose their module, modules talk through XState sagas in the framework, protected areas leave the domain, one adapter wraps one external system, and the bounded contexts are drawn again from a domain map the person corrects.
created_at: 2026-11-28
created_by: Edgar
schema: spec-plan
---

# Bounded contexts and sagas

## Goal

Factory's modules are the bounded contexts the person approves on a domain map, each with its clean architecture. A module reaches another only through a saga in its framework, run in process by XState, so no repository calls another module. Each controller composes its own module, and the transport glue lives in shared. The domain holds no path of OpenSpec, Claude, Codex or npm, and one adapter class wraps one external system. Every rule this change adds holds in all modules and in every clean-core product.

## Findings

- A Temporal Worker needs a connection to a Temporal Service to poll tasks and runs workflows in a separate JavaScript context; `@temporalio/testing` downloads a test server binary (docs.temporal.io, TypeScript SDK, read 2026-11-28).
- `xstate` 5.33.4 and `effect` 4.1.7 run in process; `workflow` 5.8.0 needs its runtime and a compile step; `node-sagas` 0.0.6 was last published in 2022 (`npm view`, 2026-11-28).
- Factory has 53 adapters (26 in quality, 12 in production), of which 32 are functions rather than classes; 9 production adapters read or write the OpenSpec changes folder, each with methods shaped for one need (grep over `factory/*/infrastructure/adapters`, 2026-11-28).
- Six repositories receive another module's operation as a `<Name>Port` and parse what it returns: `released-work-order`, `process`, `drawing`, `inspection`, `work-order-validation` (twice) (grep, 2026-11-28).
- Change Control's domain lists the protected areas with OpenSpec, Claude, Codex and npm paths (`write-boundary.aggregate.ts`), and maintenance keeps the agents' install paths in its own adapter interface (`equipment.adapter-interface.ts`): the same knowledge twice (2026-11-28).
- The consolidated specs still say ACL where the change `change-control-review-fixes` did not reach: the `infrastructure-vocabulary`, `only-adapters-touch-environment` and `repository-returns-records` requirements of `architecture/infrastructure`, one requirement of `architecture/acceptance`, and the purposes of `adapters`, `infrastructure` and `integration` (grep over `openspec/specs`, 2026-11-28).
- The rubric review of `change-control-review-fixes` left 58 warnings across factory, among them S25 in `validate-work-order`, `project-drawings` and `hold-stage`, S10 in the equipment, gauge-run and sample-inspection adapters, and S24 in 20 files (`openspec/changes/archive/2026-11-28-change-control-review-fixes/evidence.md`).

## Decisions

- Each controller composes its module: it builds the module's adapters, repositories and use cases, exposes one public method per use case, and translates what the transport brings; the transport glue (hook payload, CLI routing, HTTP) lives once in shared. @by:person
- Modules talk through sagas: a saga in a module's framework orchestrates use cases, also of other modules, and passes what it read (records or only identifiers) as input to the next use case; the internal `<Name>Port`s and their parse go away. @by:person
- Sagas belong to the backend framework (clean-backend) for now; a frontend state machine (XState in a UI) is another concern. Whether a project uses sagas, and with which engine, is chosen by the person when the project starts. @by:person
- Factory's sagas run in process on XState; Temporal is discarded for this project, and no saga library of our own is written. @by:person
- A saga lives in `<module>/framework/sagas/<name>.saga.ts` and its class ends in `Saga`; the controller decides whether an entry goes to a saga or straight to a use case. @by:agent
- The plan draws a saga, whole or the part a change touches, in Mermaid: `flowchart` for a saga (happy path, dashed error edges, compensations in a table) and `stateDiagram-v2` for a state machine. @by:person
- Change Control's domain holds the entities Plant, Line and WorkOrder, composed by the WriteBoundary aggregate, subject to the domain map. @by:person
- An entity is identified by an attribute of its own that tells it apart (a line's name, a country's ISO code), not by an invented id; that attribute comes first in its schema with a comment that says it is the identity, and an audit row checks it. @by:person
- A module with a domain and no entity, and a domain service outside shared, raise an audit warning that proposes the object the logic belongs to; neither fails `factory check`. @by:person
- The paths of the protected areas leave the domain: a layout JSON in the framework, inferred from the configurations above it, which the framework hands to the core; the domain knows the kinds of area in the plant's language. A project may add areas in `factory.config.ts` and may not remove the standard ones. @by:person
- One adapter class wraps one external system with generic methods, like an internal SDK (for OpenSpec: read, write, update and list artifacts); it lives in shared when several modules use it, in the module otherwise. Every adapter is a class. @by:person
- The bounded contexts are drawn again in this change, over every module: the agent proposes a domain map (contexts, ubiquitous language, sagas) from the code, the standing decisions and these answers, and the person corrects it on Easel. Archiving becomes standardizing (the standardizer fits a change into the standards, adding, removing or renaming pieces), andon gets a name the person understands, production may split into several contexts, and a folder never overrules a context. @by:person
- Standardization's model is the standardizer: `StandardizationAggregate` composes the standing records (`StandingRecordEntity`, identified by its slug) and the work order's revisions, and `standardize` returns the files that change; it replaces `StandingRecordsService` and `WorkOrderClosingService`. @by:agent
- Change Control's domain names the kinds of protected area in the plant's language (plant configuration, gauges, installed processes, work instructions, controls, installed command, standard work, closed work orders); the paths of each come from the layout JSON. @by:agent
- Factory's bounded contexts are eight, each found by asking who would do its use cases if they were a person: planning (validate, assess, reading copies, raising feedback), floor (dispatch, start a stage, list released work orders), standardization (standardizing a closed work order), inspection (quality control, stage hold, gauges, final inspection, projecting drawings), audit (the rubric review), engineering (processes, preparing a line), change-control (write authorization) and maintenance (equipment, suspect procedures). Production splits into planning, floor and standardization; quality into inspection and audit. @by:person
- Each bounded context is a top-level module of factory (`factory/planning`, `factory/floor`, `factory/standardization`, `factory/inspection`, `factory/audit`), so `factory.config.ts` keeps `modules: "factory/*"` and the module rules hold as they are. Discarded: contexts nested inside a department folder. @by:person
- Andon becomes Feedback in the code and in the glossary, the same word as the `factory feedback` command, the `feedback` skill and the Feedback section of the plan (`RaiseFeedbackUseCase`, `FeedbackValueObject`); feedback leaves the glossary's words to avoid. Discarded: Rework, which would give one thing two names. @by:person
- Closing a work order is standardizing it, and what it leaves is standard work, the Toyota Production System's term for the documented way in force: standardized specifications (`openspec/specs`), standardized decisions (`openspec/adr`) and standardized procedures (`openspec/runbooks`). *Standard* keeps meaning a rule a part meets. Discarded: renaming the rule Tolerance. @by:person
- The use cases that move take the new language: `pull-andon` becomes `raise-feedback` in planning and `close-work-order` becomes `standardize-work-order` in standardization; their product specs move with them, unchanged but for that wording. @by:agent
- Factory has five sagas, drawn from today's calls between modules (the entry files' cross imports and the six internal ports): `authorize-write` in change-control (floor lists released work orders, engineering lists lines, change-control authorizes), `standardize` in standardization (inspection reads the quality certificate, standardization standardizes, floor archives the work order, compensated by undoing the standardized files when archiving fails), `hold-stage` in inspection (quality control, then planning raises feedback on failure), `inspect` in inspection (engineering loads the process, inspection inspects, planning raises feedback on failure) and `validate` in planning (engineering loads the process, planning validates); maintenance reads standard work through the first step of `validate`. @by:person
- What these sessions settled is the core's, not this project's: clean-core and clean-backend teach it to every product through their skills, decisions and rules, and the corrections the person made in recent archived changes are read as patterns to carry over. @by:person
- The decisions, skills and specs are written in the established vocabulary of Domain-Driven Design (Evans: ubiquitous language, bounded context, context map, entity identity, aggregate as a consistency boundary, domain service only for a process no entity or value object owns, module) and of process coordination (saga, process manager), naming the source; the person's analogies are the input, not the wording. The standardized specifications, decisions and procedures that state these ideas are revised to the same vocabulary. @by:person
- A backend's framework enters through handlers: a handler is the entry of one transport (an HTTP request, an event from a bus, a websocket message, a command of a CLI); it hands what arrives to a router in shared, together with its module's controllers and a typed route table. The route table maps each source (a path and a method, an event, a command) to a controller and one of its methods, and keeps what is configured apart from what arrives. The rule is a backend's; each framework implements its own handler, and the CLI framework implements a CLI handler. @by:person
- A controller's methods are static, so a route names its target as `XController.method.name` and the routing stays typed; the controller file composes its module once, at module level. @by:person
- Factory has one CLI entry file; the composition files `factory/<module>.ts` move into the framework of their module, behind its handler and route table. @by:person
- In factory each context has `framework/handlers/<context>.handler.ts` and `framework/handlers/<context>.routes.ts`; the shared router lives in `shared/framework/router`, with one routing strategy per source (a CLI command, a hook payload) and a registry of controllers; controllers extend a `BaseController` and expose static methods. @by:agent
- A schema is the clean core plus one framework: the clean core (domain, application, infrastructure and adapters, and how they are modelled) is the same for a CLI, an HTTP or Lambda backend and a React frontend, and only the framework varies. `clean-backend` becomes `clean-cli`, whose framework workstream `controllers` becomes `cli-framework`; `clean-react`'s workstream `react` becomes `react-framework`. Installed projects move to the new schema name. @by:person
- The packages keep their names (`backend`, `frontend`, `fullstack`); `backend` and `fullstack` carry `clean-cli`. @by:agent
- The CLI's commands follow its resources, as a REST interface does: the route table is redesigned around them instead of keeping today's flat names. @by:person
- The handler rule lives in a layer shared by every backend framework: handler, route table, shared router and static controller methods are checked the same way in each backend framework, and each framework implements its own handler. @by:person
- An AWS Lambda framework joins the CLI framework: `clean-lambda`, the clean core plus `lambda-framework`, whose handlers route API Gateway requests and domain events to static controller methods through the shared router, as the person's reference project does. @by:person
- The Lambda framework is written from the reference project's pattern, not copied from its files: that project belongs to the person's employer, and this repository is public. Its scaffolds (handler, route table, router, base controller) are the core's own. @by:agent
- The shared backend layer lives in `schemas/shared/frameworks/backend/`, holding the rules, samples and scaffolds of handlers and routing that `cli-framework` and `lambda-framework` both include. @by:agent
- The `backend` and `fullstack` packages carry `clean-lambda` beside `clean-cli`. @by:agent
- Factory's commands become noun-verb, the order the Command Line Interface Guidelines recommend (`factory work-order validate`, `factory write authorize`, `factory stage hold`, `factory equipment inspect`, `factory gauge make`, `factory line check`…), and today's names are retired in this change, since factory is the only product using them; every CLI built with the CLI framework follows the same rule, written in its skill and checked. @by:person
- The repository's own tool commands (`build`, `release`, `expect`, `proof`) are not factory's product CLI and keep their names. @by:agent
- Every rule this change adds applies to all modules at once. @by:person
- The ACL wording left in consolidated specs and the 58 audit warnings of the previous change are fixed here. @by:agent
- The rules of these decisions are written now as delta specs, independent of the domain map: `controller-composes-its-module`, `controller-method-per-use-case`, `saga-orchestrates-use-cases`, `controllers-vocabulary` with sagas, `repository-parses-nothing`, `repository-depends-on-adapter-interface` without ports, `adapter-interface-paired` without ports, `adapter-is-a-class`, the protected areas a project adds, and the Mermaid drawing of a saga in the plan. @by:person
- The three audit rows (a module with no entity, a domain service outside shared, an entity's identity) go to the core's `RUBRIC.md` with a counterexample and a reference each; like S25, a rubric row carries no requirement of its own in the layer specs. @by:agent

## Open questions

- Approval of this plan: [plan.md](plan.md), [architecture/controllers](specs/architecture/controllers/spec.md), [architecture/infrastructure](specs/architecture/infrastructure/spec.md), [architecture/adapters](specs/architecture/adapters/spec.md), [architecture/acceptance](specs/architecture/acceptance/spec.md), [flow/plan](specs/flow/plan/spec.md), [factory/change-control/authorize-write](specs/factory/change-control/authorize-write/spec.md), [factory/planning/raise-feedback](specs/factory/planning/raise-feedback/spec.md), [factory/planning/make-reading-copies](specs/factory/planning/make-reading-copies/spec.md), [factory/floor/dispatch-work-order](specs/factory/floor/dispatch-work-order/spec.md), [factory/standardization/standardize-work-order](specs/factory/standardization/standardize-work-order/spec.md), [factory/inspection/hold-stage](specs/factory/inspection/hold-stage/spec.md), [factory/inspection/inspect-work-order](specs/factory/inspection/inspect-work-order/spec.md), [factory/audit/audit](specs/factory/audit/audit/spec.md), [factory/production/close-work-order](specs/factory/production/close-work-order/spec.md), [factory/production/dispatch-work-order](specs/factory/production/dispatch-work-order/spec.md), [factory/production/make-reading-copies](specs/factory/production/make-reading-copies/spec.md), [factory/production/pull-andon](specs/factory/production/pull-andon/spec.md), [factory/quality/audit](specs/factory/quality/audit/spec.md), [factory/quality/hold-stage](specs/factory/quality/hold-stage/spec.md), [factory/quality/inspect-work-order](specs/factory/quality/inspect-work-order/spec.md), [architecture/handlers](specs/architecture/handlers/spec.md), [architecture/lambda](specs/architecture/lambda/spec.md), [architecture/linting](specs/architecture/linting/spec.md), [implementer](specs/implementer/spec.md).

## Architecture decisions

### Decision: factory-departments · The factory's modules are its bounded contexts

@modifies:factory-departments @base:2026-11-17-factory-as-clean-backend @area:product @topic:modules @applies:factory @enforced:modules-are-isolated @by:person

The factory's modules SHALL be its bounded contexts, each a model with its own ubiquitous language and its own clean architecture: `planning` (validates and assesses work orders, makes reading copies, raises feedback), `floor` (dispatches work orders, starts stages, lists the released ones), `standardization` (standardizes a closed work order into standard work), `inspection` (gauges, quality control, stage hold, final inspection), `audit` (the rubric review), `engineering` (processes, work centers, parts, standards, samples; prepares a line), `change-control` (what an operator may write) and `maintenance` (the plant's equipment), with `shared` holding only what every context names. No module SHALL import another: contexts meet only in sagas.

**Why** A bounded context is where a model applies and its language holds (Evans, *Domain-Driven Design*, ch. 14); production held four people's work and four services with no owner, the sign of models drawn by folder instead of by context.

**Alternatives** Keeping the five departments; nesting contexts inside a department folder.

**Consequences** Production and quality disappear as modules, and seven product specs move with their use cases.

### Decision: factory-speaks-the-plant-language · The factory's code speaks the language of a plant

@modifies:factory-speaks-the-plant-language @base:2026-11-17-factory-as-clean-backend @area:product @topic:language @applies:factory @enforced:review @by:person

The factory's code, its plans and its decisions SHALL name its concepts with these terms, taken from *The Goal*, *The Phoenix Project* and the Toyota Production System and, where they are silent, from a plant's vocabulary, and SHALL NOT use the words each term avoids. The commands follow the resources they act on, noun then verb.

| Term | What it is | Avoid |
| --- | --- | --- |
| Work order | A unit of work a person asks for, from its opening to its closing; OpenSpec stores it as a change | change, ticket |
| Release | The constraint approving a work order's plan, which lets it into production | approval |
| Stage · Operation | A part of a work order worth having on its own · one step of a stage | phase · task |
| Feedback | What anyone raises when work misses its drawing or a decision is missing; the work order goes back to planning | andon, non-conformance |
| Inventory · Throughput | The work orders open · the work orders closed | backlog · velocity |
| Constraint | The person who releases work orders and reviews what comes out, the resource that sets the plant's pace | user, reviewer |
| Operator | The agent that does the operations of a stage | agent, implementer |
| Process · Base process | How a line manufactures: work centers, parts, standards · a process others extend | schema · core |
| Work center | A part of a process that makes some parts and is checked on its own | workstream, station |
| Part · Standard | A kind of file a work center makes · a rule a part meets | layer · rule |
| Sample · Golden sample | Parts showing one way of breaking a standard · the parts that break none | example · reference module |
| Drawing · Drawing revision | The behaviour a use case must show · how a work order changes it | spec · delta spec |
| Standardize · Standard work | Fitting a closed work order's revisions, decisions and procedures into what is in force · the documented way in force: standardized specifications, decisions and procedures | archive · consolidated spec, current drawing |
| Gauge · Fixture | A test made from a drawing · the code that connects it to the use case | generated test · step adapter |
| Quality control · Defect | Measuring the work against standards and gauges in front of the constraint, holding the operator until it passes · one place that breaks a standard | check, gate · finding |
| Final inspection · Quality certificate | Proving a whole work order · the record it leaves | verify · evidence |
| Audit | A review against a rubric by a decision model, whose warnings fail nothing | rubric review |
| Plant · Line · Module | The project · a folder one process manufactures · a bounded context of what a line makes | project · product · feature |
| Equipment · Work instruction | What a plant installs: command, processes, work instructions, controls · a written procedure an operator follows | installed package · skill |
| Change control · Maintenance | Letting an operator write only what a released work order allows · checking and repairing the equipment | write guard · setup, doctor |

**Why** The person reads a plant better than a pipeline. *Standard work* is the Toyota Production System's name for the documented way in force from which every improvement starts; *feedback* is the word the command, the skill and the plan already use.

**Alternatives** Andon and rework for feedback; standard, with the rule renamed tolerance, for standard work.

**Consequences** `PullAndonUseCase`, `AndonAdapter` and `AndonPullValueObject` are renamed, and closing a work order is standardizing it.

### Decision: cli-composition-in-framework · A controller composes its module

@modifies:cli-composition-in-framework @base:2026-11-28-factory-cli-through-controllers @area:product @topic:clean-core @applies:schemas,factory @enforced:controller-composes-its-module,controller-method-per-use-case @by:person

Each module's controller SHALL be the composition root of its module: it builds the module's adapters, repository implementations and use cases, exposes one public method per use case or saga, and translates what a transport brings into a call and its result into output and an exit status through an `Io` port. The transport's glue (reading a hook payload, routing a command, mounting a route) SHALL live once in shared, and an outer entry SHALL only hand each controller what another context gives through a saga.

**Why** A controller that only received a bag of functions hid where its module is built; reading a controller should show every use case of the module.

**Alternatives** The entry composing the module and the controller receiving built use cases.

**Consequences** `ChangeControlPorts` and the other bags of functions go away, and the entry files shrink to the wiring of sagas.

### Decision: internal-ports-composed-directly · An adapter wraps an external system; contexts meet in sagas

@modifies:internal-ports-composed-directly @base:2026-11-28-adapters-wrap-external-systems @area:product @topic:clean-core @applies:schemas,factory @enforced:adapter-wraps-external-system,repository-depends-on-adapter-interface,repository-parses-nothing,saga-orchestrates-use-cases @by:person

An adapter SHALL wrap an external system (a package, an API, the disk, the environment) or an in-memory stand-in for one. A backend whose bounded contexts need each other SHALL coordinate them in a saga in the framework of the context that owns the entry: a process manager that calls the use cases in order, passes each one what the previous returned (records or only identifiers), and declares the compensation of every step that writes. No repository SHALL call another context.

**Why** A saga coordinates a long-running process as a sequence of local steps, each with a compensating action (Garcia-Molina and Salem, *Sagas*, 1987); a process manager keeps that sequence in one place (Hohpe and Woolf, *Enterprise Integration Patterns*). The internal ports hid that coordination inside repositories.

**Alternatives** Keeping internal ports with their parse in the repository.

**Consequences** The six `<Name>Port`s go away, and factory gets five sagas: `authorize-write`, `standardize`, `hold-stage`, `inspect` and `validate`.

### Decision: saga-engine-chosen-at-start · A project picks its saga engine when it starts

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:review @by:person

Whether a backend uses sagas, and the engine that runs them, SHALL be chosen by the person when the project starts, and the first saga of a product SHALL ask it; the plan SHALL draw each saga in Mermaid. Factory's sagas SHALL run in process on XState, declared as state machines, with no saga library of its own.

**Why** The engine depends on where the product runs (a cloud orchestrator, an event bus, a single process); factory is a command that runs before every write of an agent, so a workflow server is out of reach.

**Alternatives** Temporal, which needs a Temporal Service running wherever factory runs; Effect, whose style takes over the error handling of the whole codebase.

**Consequences** Factory depends on `xstate`; a frontend state machine stays outside this decision.

### Decision: adapter-per-external-system · One adapter wraps one external system

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:adapter-is-a-class,review @by:person

An adapter SHALL be a class that wraps one external system with generic operations, as an internal SDK does (for OpenSpec: read, write, update and list artifacts), and SHALL live in shared when several contexts use it; a repository states which artifact or query it needs.

**Why** One adapter per need gave factory 53 adapters, nine of them over the same OpenSpec folder; an adapter is the boundary with one system, not with one use case.

**Alternatives** One class per system with methods shaped per need; keeping the adapters per module.

**Consequences** Around a dozen adapters remain, all classes.

### Decision: protected-areas-in-the-layout · The paths of the harness come from the layout

@adds @area:product @topic:change-control @applies:factory @enforced:authorize-write-acceptance @by:person

Change control's domain SHALL name the kinds of protected area in the plant's language, and the paths of each SHALL come from a layout the framework reads from the installed equipment and hands to the core. A project MAY add protected areas in its factory configuration and SHALL NOT remove one of the harness.

**Why** The domain listed OpenSpec, Claude, Codex and npm paths, and maintenance kept the agents' paths a second time.

**Alternatives** A JSON of paths inside the domain; areas fixed until a release.

**Consequences** Another specification tool or agent changes the layout, not the guard.

### Decision: model-the-domain · The domain is modelled from the process it serves

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:domain-helpers-are-private,review @by:person

A product's model SHALL come from the process it serves, named in its ubiquitous language. An entity SHALL be identified by an attribute of its own that tells it apart, placed first in its schema with a comment that says so; a module with a domain and no entity, and a domain service outside shared, SHALL be flagged by the audit with the object the logic belongs to; an aggregate SHALL compose entities and value objects only when it guards a rule over the group.

**Why** An entity is defined by a thread of continuity and identity, a domain service is for a significant process that is not the natural responsibility of an entity or value object, and an aggregate marks a consistency boundary (Evans, *Domain-Driven Design*, chs. 5 and 6). A service with no owner is usually a missing object, as `StandingRecordsService` was the missing standardizer.

**Alternatives** Failing `factory check` on a module with no entity or a service outside shared.

**Consequences** Three audit rows join the core's rubric: entity identity, module without entity and domain service outside shared.

### Decision: core-plus-framework · A schema is the clean core plus one framework

@modifies:core-plus-framework @base:2026-11-15-share-the-clean-core @area:product @topic:schemas @applies:schemas,toolkit @enforced:build-spec @by:person

A schema that builds product code SHALL name one core and add one framework workstream named after that framework (`cli-framework`, `lambda-framework`, `react-framework`). A core SHALL be a folder of `schemas/shared/cores/` that holds its workstreams, lists them and says which waits for which, and it SHALL name no framework and no package of one. A schema's name SHALL start with the short name of its core and end with its framework: `clean-cli`, `clean-lambda`, `clean-react`. What every backend framework shares SHALL live once in `schemas/shared/frameworks/backend/`.

**Why** The clean core models a product the same way for a CLI, a Lambda backend or a React frontend; only the framework varies, so the framework, not the kind of product, names the schema.

**Alternatives** Renaming only the workstreams; a backend layer inside the core, which React shares.

**Consequences** `clean-backend` becomes `clean-cli`, and installed projects move to the new name.

### Decision: backend-enters-through-handlers · A backend enters through handlers and a typed route table

@adds @area:product @topic:clean-core @applies:schemas,factory @enforced:handler-enters-one-transport,route-table-is-typed,controller-methods-are-static @by:person

Every backend framework SHALL enter through handlers, one per transport, which hand what arrives to a router in shared together with the module's controllers and a route table. Each route SHALL map a source to a controller and one of its static methods, named as `XController.method.name`. A CLI's commands SHALL be noun then verb.

**Why** The transport changes (a CLI command, an API Gateway request, a domain event) while the path to the core does not; a typed route table keeps that path visible in one place per module, and static methods let a route name its target.

**Alternatives** One entry per command with its own glue; resource-free command names.

**Consequences** Factory has one CLI entry, its commands become noun-verb and today's names are retired; `clean-lambda` routes API Gateway requests and domain events the same way.

## Procedures

## Screens

## Phases

### Phase 1: The core teaches contexts, sagas and one adapter per system

**Seams**

```ts
// schemas/clean-backend/workstreams/controllers/controllers.rules.ts
id: "controller-composes-its-module"; id: "controller-method-per-use-case"; id: "saga-orchestrates-use-cases"
// schemas/shared/cores/clean-core/workstreams/adapters/adapters.rules.ts
id: "adapter-is-a-class" // adapter-interface-paired no longer exempts a Port
// schemas/shared/cores/clean-core/workstreams/infrastructure/infrastructure.rules.ts
id: "repository-parses-nothing" // replaces repository-parses-only-ports; a Port is no longer accepted
// schemas/shared/cores/clean-core/review/RUBRIC.md: rows for entity identity, module without entity, domain service outside shared
```

**Tests**

- The tests generated from `architecture/controllers`, `architecture/infrastructure`, `architecture/adapters` and `architecture/acceptance`, with a counterexample and the reference for each rule; the rubric cases of the three new rows.

- [ ] Write the rules, their cases and the rubric rows; record them with `pnpm exec factory expect`, refreshing only changed rubric cases, and generate the tests
- [ ] Rewrite the `controllers`, `app-domain`, `infrastructure`, `adapters` and `modules` skills and the plan instruction in the vocabulary of Domain-Driven Design and process coordination, naming the sources, and teach the Mermaid drawing of a saga and the first-saga question
- [ ] Revise the standardized specifications, decisions and procedures that still say ACL or anti-corruption layer, and their purposes
- [ ] Verify the phase: `pnpm run check`

### Phase 2: Factory's modules are its eight bounded contexts

**Seams**

```ts
// factory/{planning,floor,standardization,inspection,audit}/{domain,application,infrastructure,framework}
// factory/planning/application/use-cases/raise-feedback.use-case.ts            (was production/pull-andon)
// factory/standardization/application/use-cases/standardize-work-order.use-case.ts  (was production/close-work-order)
```

**Tests**

- The gauges of the seven moved product specs, generated at their new paths; every factory test passes.

- [ ] Move production's and quality's use cases, domain and infrastructure into planning, floor, standardization, inspection and audit, with `git mv`
- [ ] Rename andon to feedback and closing to standardizing in code, gauges and fixtures
- [ ] Verify the phase: `pnpm run check`

### Phase 3: One adapter class per external system

**Seams**

```ts
// factory/shared/infrastructure/adapters/openspec.adapter.ts
export class OpenSpecAdapter { readArtifact(ref); writeArtifact(ref, text); updateArtifact(ref, edit); listArtifacts(kind) }
// likewise agents, file-system, process, decision-model, terminal, environment; typescript, gherkin, lint where one context uses them
```

**Tests**

- Integration tests of the shared adapters over a temporary plant; every repository's integration test passes over them.

- [ ] Replace the 53 adapters with one class per external system, in shared when several contexts use it, and make the remaining adapters classes
- [ ] Verify the phase: `pnpm run check`

### Phase 4: Contexts meet in sagas and controllers compose their module

**Seams**

```ts
// factory/change-control/framework/sagas/authorize-write.saga.ts  (an XState machine)
// factory/standardization/framework/sagas/standardize.saga.ts      (compensates the standardized files)
// factory/inspection/framework/sagas/{hold-stage,inspect}.saga.ts; factory/planning/framework/sagas/validate.saga.ts
// factory/<context>/framework/controllers/<context>.controller.ts builds its module; transport glue in factory/shared/framework
```

**Tests**

- One unit test per saga walks its happy path and each failure edge; the compensation of `standardize` leaves standard work as it was when archiving fails.

- [ ] Add `xstate` and write the five sagas, each drawn in Mermaid
- [ ] Remove the six internal ports and their parse; repositories take only adapter interfaces
- [ ] Make each controller compose its module, one public method per use case or saga, and move the transport glue to shared
- [ ] Verify the phase: `pnpm run check`

### Phase 5: Change control and standardization model their process

**Seams**

```ts
// factory/change-control/domain/entities/{plant,line,work-order}.entity.ts; WriteBoundaryAggregate composes them
// factory/change-control/framework/layout.json; factory.config.ts → protectedAreas: [{ name, paths, guidance }]
// factory/standardization/domain/aggregates/standardization.aggregate.ts; entities/standing-record.entity.ts
```

**Tests**

- The gauges of `factory/change-control/authorize-write` (protected areas a project adds and removes none); unit tests of `WriteBoundaryAggregate` and `StandardizationAggregate`.

- [ ] Model Plant, Line and WorkOrder, and read the protected areas from the layout and the project's additions
- [ ] Model the standardizer and the standing record, replacing `StandingRecordsService` and `WorkOrderClosingService`
- [ ] Settle the audit warnings `change-control-review-fixes` left, and every warning the new rows raise, by a correction or a written justification
- [ ] Verify the phase: `pnpm run check`

### Phase 6: The frameworks: CLI, Lambda and React by name

**Seams**

```ts
// schemas/clean-cli/ (was clean-backend), workstream cli-framework (was controllers)
// schemas/clean-lambda/, workstream lambda-framework; schemas/clean-react/ workstream react-framework (was react)
// schemas/shared/frameworks/backend/: handlers.rules.ts, handlers.examples.md (handler, route table, router, BaseController scaffolds)
// factory/main.ts → the single CLI entry; factory/<context>/framework/handlers/<context>.{handler,routes}.ts; factory/shared/framework/router
```

**Tests**

- The tests generated from `architecture/handlers`, `architecture/lambda` and the CLI rule of `architecture/controllers`; the build test of the three schemas and packages; every factory test with the noun-verb commands.

- [ ] Rename `clean-backend` to `clean-cli` and the framework workstreams to `cli-framework` and `react-framework`, in schemas, packages, tests and the installed `openspec/schemas`
- [ ] Write the shared backend layer and `clean-lambda` from the person's pattern, with their rules, samples and scaffolds, and teach them in the framework skills, the noun-verb rule included
- [ ] Give factory one CLI entry, a handler and a route table per context and the shared router; rename the commands to noun-verb in the route table, the skills, the hooks the equipment installs, the docs and the runbooks
- [ ] Verify the phase: `pnpm run check`

## Feedback

- **the person**: the plan holds no delta spec although several decisions are rules: controllers that compose their module, sagas in the framework, no internal ports, adapters as classes, protected areas a project extends, Mermaid for sagas in the plan; write them now, independent of the domain map

## Next step

The person approves the plan; the implementation then builds every phase in order.
