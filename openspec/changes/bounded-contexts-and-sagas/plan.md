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
- Every rule this change adds applies to all modules at once. @by:person
- The ACL wording left in consolidated specs and the 58 audit warnings of the previous change are fixed here. @by:agent
- The rules of these decisions are written now as delta specs, independent of the domain map: `controller-composes-its-module`, `controller-method-per-use-case`, `saga-orchestrates-use-cases`, `controllers-vocabulary` with sagas, `repository-parses-nothing`, `repository-depends-on-adapter-interface` without ports, `adapter-interface-paired` without ports, `adapter-is-a-class`, the protected areas a project adds, and the Mermaid drawing of a saga in the plan. @by:person
- The three audit rows (a module with no entity, a domain service outside shared, an entity's identity) go to the core's `RUBRIC.md` with a counterexample and a reference each; like S25, a rubric row carries no requirement of its own in the layer specs. @by:agent

## Open questions

- The domain map: which bounded contexts, ubiquitous language and sagas does factory have? I will publish my proposal on Easel for you to correct; the architecture decisions, delta specs and phases of this plan are written from the map you approve.
- Approval of this plan, once the map is folded in: [plan.md](plan.md), [architecture/controllers](specs/architecture/controllers/spec.md), [architecture/infrastructure](specs/architecture/infrastructure/spec.md), [architecture/adapters](specs/architecture/adapters/spec.md), [architecture/acceptance](specs/architecture/acceptance/spec.md), [factory/change-control/authorize-write](specs/factory/change-control/authorize-write/spec.md), [flow/plan](specs/flow/plan/spec.md).

## Architecture decisions

## Procedures

## Screens

## Phases

## Feedback

- **the person**: the plan holds no delta spec although several decisions are rules: controllers that compose their module, sagas in the framework, no internal ports, adapters as classes, protected areas a project extends, Mermaid for sagas in the plan; write them now, independent of the domain map

## Next step

Publish the domain map on Easel, fold the person's corrections into the architecture decisions, the delta specs (controllers, sagas, adapters, domain, the plant language) and the phases, then ask for approval.
