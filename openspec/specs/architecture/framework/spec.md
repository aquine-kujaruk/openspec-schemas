# architecture/framework Specification

## Purpose
The client of the core, in React, without its JSX: controllers in `framework/controllers`, queries, mutations, view-models and stores. It decides _when_ and _what_ to show and hands it to the JSX through one controller hook per page; the JSX itself is the `ui` layer. It is thrown away and rebuilt without touching the core. It never imports infrastructure except the repository implementation and the adapter instance it composes, from queries and mutations.

It receives from application the name and `execute` signature of each use case and the exceptions it throws, from infrastructure the name of each `XRepositoryImplementation` and of each `xAdapter` instance, from domain the entities and value objects to read, and from `ui` the stub controllers whose shape the pages destructure. It delivers `use<Name>Controller` in `framework/controllers/<name>.controller.ts`, keeping the shape of the stub it replaces.

Every rule is verified against the cases in `schemas/<schema>/workstreams/<workstream>/<layer>.examples.md`: under each rule, one case per way of breaking it, and a `reference` section. What the tools report on each case, file by file with the tools that reported it, is recorded in the case's `expect` block by `factory expect`, and every case is compared with that record. A case prefixed `todo.` is a known gap that the rule does not catch yet. The reference sections of the workstream and of the workstreams it depends on together form a correct module that breaks no rule of that workstream.

## Requirements

### Requirement: framework-vocabulary · framework is a closed vocabulary

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:agent -->

The framework SHALL contain only the folders `ui`, `controllers`, `queries`, `mutations`, `view-models`, `reducers`, `stores` and `bridges`, with files `*.controller.ts`, `*.query.ts`, `*.mutation.ts`, `*.view-model.ts`, `*.reducer.ts`, `*.store.ts` and `*.bridge.tsx`; `ui` holds pages and components, `.tsx` files without a single suffix. A reusable hook is a controller.

#### Scenario Outline: `<example>` breaks framework-vocabulary

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                 |
  | ------------------------- | -------------------- |
  | folder-outside-vocabulary | framework-vocabulary |
  | wrong-suffix              | framework-vocabulary |
  | controller-inside-ui      | framework-vocabulary |
  | reducer-inside-stores     | framework-vocabulary |

### Requirement: query-bridges-use-case · framework queries and mutations bridge a use case

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:person -->

Every file in `queries` or `mutations` SHALL do `new XUseCase(new XRepositoryImplementation(xAdapter))`, with `xAdapter` an adapter-interface-typed instance an adapter file exports. A file in `queries` SHALL call `useQuery`. A file in `mutations` SHALL call no hook of React Query: it runs the effect a reducer asked for and gives the store what the use case answered. It SHALL NOT do `new XAdapter(`: the file is the composition root, the adapter file decides which backend answers in each environment, and there is no container.

#### Scenario Outline: `<example>` breaks query-bridges-use-case

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                     | rule                   |
  | --------------------------- | ---------------------- |
  | news-an-adapter             | query-bridges-use-case |
  | no-use-case                 | query-bridges-use-case |
  | imports-repository-instance | query-bridges-use-case |
  | mutation-is-a-hook          | query-bridges-use-case |

### Requirement: one-hook-per-file · framework hooks live one per file, named after the hook

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:agent -->

Every file in `queries` SHALL export exactly one hook `use<Name>Query` and SHALL be named `<name>.query.ts`. Every file in `mutations` SHALL export exactly one function `<name>Mutation`, which is no hook, and SHALL be named `<name>.mutation.ts`. `<name>` is in kebab case in the file (`useListOrdersQuery` → `list-orders.query.ts`, `payOrderMutation` → `pay-order.mutation.ts`).

#### Scenario Outline: `<example>` breaks one-hook-per-file

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                         | rule              |
  | ------------------------------- | ----------------- |
  | two-hooks-in-one-file           | one-hook-per-file |
  | file-name-differs-from-hook     | one-hook-per-file |
  | two-mutations-in-one-file       | one-hook-per-file |
  | file-name-differs-from-mutation | one-hook-per-file |

### Requirement: use-case-bridged-once · framework bridges every use case exactly once

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

For every `export class XUseCase` in `application/use-cases`, exactly one file in `framework/queries` or `framework/mutations` SHALL do `new XUseCase(`. This is the seam application → framework.

#### Scenario Outline: `<example>` breaks use-case-bridged-once

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                  |
  | ------------------------- | --------------------- |
  | use-case-without-bridge   | use-case-bridged-once |
  | use-case-with-two-bridges | use-case-bridged-once |

### Requirement: controller-exports-no-types · framework controllers and hooks export no types

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

No file in `framework/controllers` SHALL export a type or interface: the JSX infers the controller's shape, so the stub controller the UI is built against and the controller that replaces it share their shape without naming it.

#### Scenario Outline: `<example>` breaks controller-exports-no-types

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                   | rule                        |
  | ------------------------- | --------------------------- |
  | controller-exports-a-type | controller-exports-no-types |

### Requirement: query-keys-from-factory · framework query keys come from a factory

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

No framework file SHALL pass an array literal to `queryKey`, `setQueryData`, `invalidateQueries`, `removeQueries` or `getQueryData`: the key comes from the `xQueryKey(...)` factory the query exports.

#### Scenario Outline: `<example>` breaks query-keys-from-factory

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example           | rule                    |
  | ----------------- | ----------------------- |
  | literal-query-key | query-keys-from-factory |

### Requirement: view-model-imports-only-domain · framework view-models import only domain

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

A file in `framework/view-models` SHALL import only domain files.

#### Scenario Outline: `<example>` breaks view-model-imports-only-domain

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example             | rule                           |
  | ------------------- | ------------------------------ |
  | imports-application | view-model-imports-only-domain |

### Requirement: no-framework-import · framework view-models import no React

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

A file in `framework/view-models` SHALL NOT import `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query` or `zustand`.

#### Scenario Outline: `<example>` breaks no-framework-import

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                |
  | ------------------------ | ------------------- |
  | view-model-imports-react | no-framework-import |

### Requirement: store-imports-domain-and-view-models · framework stores import only domain and view-models

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:agent -->

A file in `framework/stores` SHALL import only domain and view-model files and the reducer whose state it holds, and SHALL NOT import React Query: two caches never mix. A file in `framework/reducers` SHALL import only domain and view-model files.

#### Scenario Outline: `<example>` breaks store-imports-domain-and-view-models

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                        | rule                                 |
  | ------------------------------ | ------------------------------------ |
  | imports-react-query            | store-imports-domain-and-view-models |
  | imports-infrastructure         | store-imports-domain-and-view-models |
  | reducer-imports-infrastructure | store-imports-domain-and-view-models |

### Requirement: no-environment · framework queries, mutations, view-models and stores never touch the environment

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:agent -->

A file in `framework/controllers`, `framework/queries`, `framework/mutations`, `framework/view-models`, `framework/reducers` or `framework/stores` SHALL NOT use any global the configured platform provides: only infrastructure adapters touch the environment.

#### Scenario Outline: `<example>` breaks no-environment

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                      | rule           |
  | ---------------------------- | -------------- |
  | store-calls-environment      | no-environment |
  | controller-calls-environment | no-environment |

### Requirement: controller-reaches-core-through-queries · framework controllers reach the core only through queries, mutations and stores

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:person -->

A file in `framework/controllers` SHALL import only domain, queries, stores, reducers, view-models and other controllers. It SHALL NOT import a mutation: it dispatches an event to a store, and the store's reducer asks for the effect a mutation runs. It SHALL NOT import anything of React Query, and so neither reads nor writes the query cache: cache invalidation goes in the mutation, and the JSX is never a dependency of the controller that feeds it.

#### Scenario Outline: `<example>` breaks controller-reaches-core-through-queries

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                | rule                                    |
  | ---------------------- | --------------------------------------- |
  | imports-infrastructure | controller-reaches-core-through-queries |
  | imports-ui             | controller-reaches-core-through-queries |
  | reads-cache-itself     | controller-reaches-core-through-queries |
  | imports-a-mutation     | controller-reaches-core-through-queries |

### Requirement: no-hooks · hooks live only in the framework

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

No file in `domain`, `application` or `infrastructure` SHALL export or declare a function named `use<Something>`: hooks belong to the framework.

#### Scenario Outline: `<example>` breaks no-hooks

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example             | rule     |
  | ------------------- | -------- |
  | core-exports-a-hook | no-hooks |

### Requirement: A reference module satisfies the whole layer

[`@origin:2026-11-15-clean-react`](https://github.com/aquine-kujaruk/openspec-schemas/issues/89)

The reference module of the workstream that owns this layer, assembled from the `## reference` sections of its example files and of the workstreams it depends on, SHALL break no rule of that workstream.

#### Scenario: `reference` breaks no rule

- **GIVEN** the example `reference` <!-- referenceFolder -->
- **WHEN** every rule of the workstream is checked <!-- workstreamChecked -->
- **THEN** no file breaks any rule <!-- noBrokenFiles -->

### Requirement: S03 reviews the rendering view

`@by:agent` [`@origin:2026-12-02-scope-react-view-review`](https://github.com/aquine-kujaruk/openspec-schemas/issues/305)

The clean-react audit SHALL ask S03 of files in the UI layer. It SHALL assess markup and compare exposed controller properties with their use when both are visible in the reviewed file. A controller whose implementation is outside that file SHALL NOT require a verdict on its exposed properties. Standalone framework files SHALL remain eligible for the rows that apply to them.

#### Scenario Outline: auditing a controller, store and page reports `<result>`

- **GIVEN** a page using a controller backed by a store <!-- pageUsesControllerAndStore -->
- **WHEN** the React architecture is audited <!-- reactArchitectureAudited -->
- **THEN** S03 is asked only of the page <!-- onlyPageAskedForViewState -->
- **AND** the verdict for the page leaves the audit `<result>` <!-- viewAuditResult -->

##### Examples:

  | result   |
  | -------- |
  | complete |

### Requirement: reducer-is-pure · a reducer is one pure transition

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:person -->

Every file in `framework/reducers` SHALL export a function `transition` that takes a state and an event and returns the next state and the effects it asks for. It SHALL import no package, SHALL keep no state of its own in a `let` or a `var` outside a function, and SHALL read neither the clock nor chance (`Date`, `Math.random`, `crypto`, `performance`): the same events in the same order always leave the same state.

#### Scenario Outline: `<example>` breaks reducer-is-pure

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule            |
  | -------------------------- | --------------- |
  | reducer-without-transition | reducer-is-pure |
  | reducer-imports-a-package  | reducer-is-pure |
  | reducer-keeps-its-own-state | reducer-is-pure |
  | reducer-reads-the-clock    | reducer-is-pure |

### Requirement: store-only-dispatches · the store of a reducer only dispatches

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:person -->

For every `reducers/<name>.reducer.ts` there SHALL be exactly one `stores/<name>.store.ts`. That store SHALL change its state only with what `transition` returns, and the only function its state offers SHALL be `dispatch`. It SHALL export `run<Name>With`, through which the entry gives it the mutations that run its effects.

#### Scenario Outline: `<example>` breaks store-only-dispatches

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                  |
  | -------------------------- | --------------------- |
  | reducer-without-store      | store-only-dispatches |
  | store-sets-beside-dispatch | store-only-dispatches |
  | store-skips-transition     | store-only-dispatches |

### Requirement: mutation-runs-an-effect · every mutation answers to a reducer

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:person -->

Every file in `framework/mutations` SHALL import, from a file in `framework/reducers` of its module, the type of the effect it runs. So a module that writes through a mutation has a reducer that decides what is on its way, what failed and what the page may do meanwhile.

#### Scenario Outline: `<example>` breaks mutation-runs-an-effect

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                  | rule                    |
  | ------------------------ | ----------------------- |
  | mutation-without-reducer | mutation-runs-an-effect |

### Requirement: mutation-state-lives-in-reducers · nothing reads the state of a mutation from React Query

From the plan [2026-12-30-interaction-state-in-a-reducer](https://github.com/aquine-kujaruk/openspec-schemas/issues/537). <!-- @origin:2026-12-30-interaction-state-in-a-reducer @by:person -->

No file of the framework SHALL call `useMutation`, `useMutationState` or `useIsMutating`, and only a file in `framework/mutations` SHALL reach the mutation cache of the query client. What is pending, what failed and what was lost are read from the store of a reducer.

#### Scenario Outline: `<example>` breaks mutation-state-lives-in-reducers

- **GIVEN** the example `<example>` <!-- exampleFolder -->
- **WHEN** rule `<rule>` is checked <!-- ruleChecked -->
- **THEN** it is broken in the files the expectation records <!-- brokenAsExpected -->

##### Examples:

  | example                    | rule                             |
  | -------------------------- | -------------------------------- |
  | query-reads-mutation-state | mutation-state-lives-in-reducers |
  | store-reads-mutation-cache | mutation-state-lives-in-reducers |
  | page-calls-use-mutation    | mutation-state-lives-in-reducers |
