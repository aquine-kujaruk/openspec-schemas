# clean-core

### Decision: cli-composition-in-framework · A controller composes its module

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:controller-composes-its-module,controller-method-per-use-case @by:person

Each module's controller SHALL be the composition root of its module: it builds the module's adapters, repository implementations and use cases, exposes one public method per use case or saga, and translates what a transport brings into a call and its result into output and an exit status through an `Io` port. The transport's glue (reading a hook payload, routing a command, mounting a route) SHALL live once in shared, and an outer entry SHALL only hand each controller what another context gives through a saga.

**Why** A controller that only received a bag of functions hid where its module is built; reading a controller should show every use case of the module.

### Decision: domain-hydrates-through-factory · The use case hydrates once through a domain factory

[@origin:2026-11-28-use-cases-hydrate-through-the-domain](https://github.com/aquine-kujaruk/openspec-schemas/issues/204) @applies:schemas,factory @enforced:repository-returns-records,required-part-throws-in-domain @by:person

A repository SHALL return validated records, and the use case SHALL call a static factory of the domain once to obtain the complete aggregate. The domain SHALL own the error for a missing required part, and SHALL keep the optional lookup for callers that accept absence.

**Why** `PlantRepositoryImplementation` built `PlantEntity` and `PrepareLineUseCase` handled a missing line itself.

### Decision: domain-contracts-execute · A schema in the domain validates at runtime

[@origin:2026-11-27-domain-contracts-and-topology](https://github.com/aquine-kujaruk/openspec-schemas/issues/177) @applies:schemas,factory @enforced:schema-validates-at-runtime,class-name-carries-role @by:person

A domain contract named as a schema SHALL be an executable validation with its inferred type, reused at the boundary when the shapes match. A class SHALL carry its role in its exported name as well as in its file name.

**Why** TypeScript-only aliases in schema files passed for validation, and 34 domain classes lacked the role their scaffold names.

### Decision: process-owns-topology · The Process aggregate owns ordering and cycles

[@origin:2026-11-27-domain-contracts-and-topology](https://github.com/aquine-kujaruk/openspec-schemas/issues/177) @applies:schemas,factory @enforced:value-object-holds-several-values,process-aggregate-unit-test @by:person

A work center SHALL describe its direct dependencies; the Process aggregate SHALL own ordering and cycle detection across centers, and both the runtime loader and the domain SHALL use that one calculation. Value objects of a single value SHALL become validated fields of their owner's schema.

**Why** `WorkCenter` was anemic while `Process` and `WorkCenterTopologyService` each traversed the graph; `WorkCenterId` and `StandardId` wrap a string.

### Decision: internal-ports-composed-directly · An adapter wraps an external system; contexts meet in sagas

[@origin:2026-12-25-in-memory-adapters-are-tests](https://github.com/aquine-kujaruk/openspec-schemas/issues/397) @applies:schemas,factory @enforced:adapter-wraps-external-system,in-memory-adapter-lives-in-tests,repository-depends-on-adapter-interface,repository-parses-nothing,saga-orchestrates-use-cases @by:person

An adapter SHALL wrap an external system (a package, an API, the disk, the environment); an in-memory stand-in for one is a test double and lives with the tests. A backend whose bounded contexts need each other SHALL coordinate them in a saga in the framework of the context that owns the entry: a process manager that calls the use cases in order, passes each one what the previous returned (records or only identifiers), and declares the compensation of every step that writes. No repository SHALL call another context.

**Why** A saga coordinates a long-running process as a sequence of local steps, each with a compensating action (Garcia-Molina and Salem, *Sagas*, 1987); a process manager keeps that sequence in one place (Hohpe and Woolf, *Enterprise Integration Patterns*). The internal ports hid that coordination inside repositories.

### Decision: code-breathes · Blocks are separated; a comment is the exception

[@origin:2026-11-28-change-control-review-fixes](https://github.com/aquine-kujaruk/openspec-schemas/issues/185) @applies:schemas,factory @enforced:code-breathes @by:person

A statement SHALL be separated by a blank line from the statement before it when either spans several lines or when it is a `return` or `throw` that is not alone in its block; single-line declarations and imports MAY stay together. A class member SHALL be separated by a blank line from the member before it, except between field declarations. A comment SHALL stay only when it is a seed the next agent could not deduce from the code and the artifacts.

**Why** Code that breathes reads in blocks, and a comment is a second copy of what the code says that the next change has to keep in step. Methods written one after another on consecutive lines read as one block.

### Decision: domain-object-owns-its-file · A domain file is its class

[@origin:2026-11-28-change-control-review-fixes](https://github.com/aquine-kujaruk/openspec-schemas/issues/185) @applies:schemas,factory @enforced:domain-helpers-are-private,closed-set-validated-by-schema @by:person

A file of `domain/entities`, `domain/aggregates`, `domain/value-objects` or `domain/services` SHALL declare its class and nothing else at the top level: a helper SHALL be a private method of the class and a type SHALL live in `domain/schemas`. A closed set declared in `domain/schemas` SHALL be validated by the schema package's enum form in the same file.

**Why** Helpers outside the class and types exported beside it spread one concept over loose functions, and a closed set nothing validates is a list of strings with a name.

### Decision: exports-have-callers · Every export has a caller

[@origin:2026-11-28-change-control-review-fixes](https://github.com/aquine-kujaruk/openspec-schemas/issues/185) @applies:schemas,factory @enforced:no-unused-exports @by:person

A product SHALL export a value or a type only when another file imports it; entry files are the product's public surface and stay exempt.

**Why** An export without a caller is an API nobody uses that every change has to keep working.

### Decision: adapter-interface-names-the-contract · The contract an adapter implements is its adapter interface

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:adapter-interface-paired,adapter-implements-interface,repository-depends-on-adapter-interface @by:person

A repository implementation SHALL depend on `<Name>AdapterInterface`, declared with its record schemas in `infrastructure/adapter-interfaces/<name>.adapter-interface.ts`. A backend saga SHALL pass results of operations in other bounded contexts to the local use case.

**Why** The adapter interface describes the boundary to an external system. A saga coordinates application operations across bounded contexts.

### Decision: adapter-parses-its-output · An adapter returns parsed records

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:repository-parses-nothing @by:person

An adapter SHALL parse the external records it returns. A repository implementation SHALL receive those records and map them to the local application contract.

**Why** The external shape is validated at the adapter boundary. The repository maps typed records for a bounded context.

### Decision: saga-engine-chosen-at-start · A project picks its saga engine when it starts

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:review @by:person

Whether a backend uses sagas, and the engine that runs them, SHALL be chosen by the person when the project starts, and the first saga of a product SHALL ask it; the plan SHALL draw each saga in Mermaid. Factory's sagas SHALL run in process on XState, declared as state machines, with no saga library of its own.

**Why** The engine depends on where the product runs (a cloud orchestrator, an event bus, a single process); factory is a command that runs before every write of an agent, so a workflow server is out of reach.

### Decision: adapter-per-external-system · One adapter wraps one external system

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:adapter-is-a-class,review @by:person

An adapter SHALL be a class that wraps one external system with generic operations, as an internal SDK does (for OpenSpec: read, write, update and list artifacts), and SHALL live in shared when several contexts use it; a repository states which artifact or query it needs.

**Why** One adapter per need gave factory 53 adapters, nine of them over the same OpenSpec folder; an adapter is the boundary with one system, not with one use case.

### Decision: model-the-domain · The domain is modelled from the process it serves

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:domain-helpers-are-private,review @by:person

A product's model SHALL come from the process it serves, named in its ubiquitous language. An entity SHALL be identified by an attribute of its own that tells it apart, placed first in its schema with a comment that says so; the audit SHALL flag a module with a domain and no entity, and for a domain service outside shared it SHALL propose the object that should own the logic; an aggregate SHALL compose entities and value objects only when it guards a rule over the group.

**Why** An entity is defined by a thread of continuity and identity, a domain service is for a significant process that is not the natural responsibility of an entity or value object, and an aggregate marks a consistency boundary (Evans, *Domain-Driven Design*, chs. 5 and 6). A service with no owner is usually a missing object, as `StandingRecordsService` was the missing standardizer.

### Decision: backend-enters-through-handlers · A backend enters through handlers and a typed route table

[@origin:2026-11-28-bounded-contexts-and-sagas](https://github.com/aquine-kujaruk/openspec-schemas/issues/79) @applies:schemas,factory @enforced:handler-enters-one-transport,route-table-is-typed,controller-methods-are-static @by:person

Every backend framework SHALL enter through handlers, one per transport, which hand what arrives to a router in shared together with the module's controllers and a route table. Each route SHALL map a source to a controller and one of its static methods, named as `XController.method.name`. A CLI's commands SHALL be noun then verb.

**Why** The transport changes (a CLI command, an API Gateway request, a domain event) while the path to the core does not; a typed route table keeps that path visible in one place per module, and static methods let a route name its target.
