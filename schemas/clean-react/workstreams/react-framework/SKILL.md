---
name: react-framework
description: Build the react-framework workstream of the implementer: the React framework, both its JSX (pages and components in framework/ui, the bridges and the entry) and the layer without it (controllers, queries, mutations, view-models, reducers, stores). It builds the screens against a stub controller per page first, and later replaces each stub with the real controller over the core's seams. Read from the implement skill.
---

# react-framework

**Owns:** `src/<module>/framework/ui/` (pages and components, `.tsx` only), `src/<module>/framework/bridges/` and the entry (`src/main.tsx`: providers, bridges and routing); `src/<module>/test/e2e/` (the end-to-end tests of the module's pages and their fixtures); and `src/<module>/framework/controllers/`, `queries/`, `mutations/`, `view-models/`, `reducers/` and `stores/`. Navigation lives in `ui`, the bridges and the entry: they may read and change the location, and they neither persist nor talk to the network.

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `src/main.tsx` for the configured entry and `src/<module>/test/e2e` for the end-to-end root of the module; `e2e.config.ts` and `.e2e` sit in the product's folder, and nothing lives in the product's own `test/` folder. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

**Receives:** first, the screens of the change, each with its approved spike (`@spike`, a throwaway HTML page under `openspec/changes/<change>/spikes/`) and its journeys in plain words, and the domain entities and value objects they paint. Later, at the end of the same phase, the use-case signatures of `app-domain` and the adapter instances `adapters` exports, signed as seams of their phases before any phase starts. What a page needs from its controller is not a seam: it is discovered by writing the page, and it stays inside this workstream.

**Fakes:** the controller, and only until the end of the phase. Its seam with the core is the composition root: each query or mutation does `new XUseCase(new XRepositoryImplementation(xAdapter))` exactly once, and nothing else in the framework reaches the core.

Each module is one family of views over the same data, named after what those views show (`orders`, `invoices`), never after a layer and never one module for the whole app. The shell with its navigation and quick actions, the router and the notices live in `shared`: a module does not own them and does not import another module. A page that shows data of two families reaches the second through its own module's adapters or through `shared`.

The work comes in two parts of one phase. The phase starts with the phases of the core closed. The first part is the screens against stubs, with their end-to-end tests; the second, the real controllers, follows with no wait between. Take the plan's tasks in order.

## Screens, against stubs

Each page destructures one hook, `use<Name>Controller` from `framework/controllers/<name>.controller.ts`. Until its real body is written, it is a stub that returns literal data and imports nothing but React:

```ts
export const useOrdersListController = () => ({
  rows: [{ id: "O-1", placedOn: "2026-01-05", status: "Pending", total: "25.98 EUR" }],
  isEmpty: false,
  onNext: () => {},
});
```

When the screen offers an action that writes (pay, cancel, save), the stub keeps its literal data in local state and the action changes it, so that the journey's end-to-end test sees the result against the stubs. It is the minimum that passes the test: no store, no query cache, nothing else. Its body is replaced later by the store of a reducer, whose mutation writes:

```ts
import { useState } from "react";
export const useInvoiceDetailController = () => {
  const [status, setStatus] = useState("Pending");
  return { status, canPay: status === "Pending", onPay: () => setStatus("Paid") };
};
```

The page infers its props from the stub (`ReturnType<typeof useX>` when a component needs the type); the controller exports no type. A page reaches the core only through its controller: never a query, a store or the query client.

1. Read the `## reference` of `ui.examples.md`: it is the shape of correct code. The other sections show each way of breaking a rule.
2. Start every page and every stub controller from its scaffold, then fill it in; never write one of them from nothing. `<ref>` is the folder this skill is in, `<Name>` and `<name>` the screen's name in PascalCase and kebab-case, and the configured module root replaces `src`:
   ```bash
   # stub controller (its body is replaced later, keeping its shape)
   mkdir -p src/<module>/framework/controllers && pnpm dlx ejs@7.0.2 <(sed -n '\#^```ejs src/<module>/framework/controllers/<name>.controller.ts$#,/^```$/{//!p}' <ref>/ui.examples.md) -o src/<module>/framework/controllers/<name>.controller.ts Name=<Name> name=<name> module=<module>
   # page
   mkdir -p src/<module>/framework/ui/<name> && pnpm dlx ejs@7.0.2 <(sed -n '\#^```ejs src/<module>/framework/ui/<name>/<name>.page.tsx$#,/^```$/{//!p}' <ref>/ui.examples.md) -o src/<module>/framework/ui/<name>/<name>.page.tsx Name=<Name> name=<name> module=<module>
   ```
3. Per screen, open its spike and build what it shows: the page, its components, its stub controller with the literal data the spike paints. The spike is a mockup: take its layout, controls, states, texts and data, and write the markup and styles the way the reference and the product write them. The JSX neither compares nor counts: the controller exposes `isEmpty`, `isSelected`, `count`.
4. Routing and anything that must read the location go in a bridge (`x.bridge.tsx`), which the entry mounts.
5. Mount the app with the product's `local-run` procedure and look at each screen against its spike.
6. Per journey the screen lists, write its end-to-end test at `src/<module>/test/e2e/<journey>.e2e.ts`, in the module of its screen: the actions as `agent.act` in natural language, taken from the journey's steps, and the checks as locators and `expect` on what the page shows, never `agent.waitFor` or `agent.extract`. A helper only this module's journeys use is a fixture beside them, `src/<module>/test/e2e/<name>.fixture.ts`; a helper the journeys of several modules share is a fixture at `src/shared/test/e2e/<name>.fixture.ts`. `duplication-below-threshold` leaves every `*.e2e.ts` out and counts the fixtures: write each journey whole in its own file, and move to a fixture only what several journeys share. The first web change of a product also writes `e2e.config.ts` at the product's root: its `tests` as `src/*/test/e2e/**/*.e2e.ts`, the target's `app.command` and `app.url` from the `local-run` procedure, and `claudeCode()` of `@e2e-dev/acp` as the executor, and no other. Run `pnpm exec factory gauge run e2e` until they pass against the stubs, and commit `.e2e/cache` with them.

## Controllers, over the core

The body of each stub is replaced by queries, mutations, stores and view-models, keeping the shape the JSX reads. What a write is doing is decided by a reducer, a pure function that takes each event and returns the next state and the effects it asks for: nothing reads it from React Query. The project's type check fails when the shape drifts, and the fix is in the controller, never in the page.

1. Read the `## reference` of `framework.examples.md`: it is the shape of correct code. The other sections show each way of breaking a rule.
2. Start every query, reducer, store of a reducer and mutation from its scaffold, then fill it in; never write one from nothing. `<Name>`, `<name>` and `<camel>` are the use case's name in PascalCase, kebab-case and camelCase (`ListInvoices`, `list-invoices`, `listInvoices`), and `<Resource>`, `<resource>` and `<resourceCamel>` the name of the repository implementation and adapter it composes (`Invoice`, `invoice`, `invoice`); for a mutation, `<query>` and `<queryCamel>` name the query whose key it invalidates (`list-invoices`, `listInvoices`), and `<Reducer>` and `<reducer>` the reducer that asks for its effect (`InvoicePayment`, `invoice-payment`). A reducer and its store share one `<Name>` and `<name>`, those of the interaction and not of a use case (`InvoicePayment`, `invoice-payment`); the configured module root replaces `src`:
   ```bash
   # query
   mkdir -p src/<module>/framework/queries && pnpm dlx ejs@7.0.2 <(sed -n '\#^```ejs src/<module>/framework/queries/<name>.query.ts$#,/^```$/{//!p}' <ref>/framework.examples.md) -o src/<module>/framework/queries/<name>.query.ts Name=<Name> name=<name> camel=<camel> Resource=<Resource> resource=<resource> resourceCamel=<resourceCamel> module=<module>
   # reducer, one per interaction
   mkdir -p src/<module>/framework/reducers && pnpm dlx ejs@7.0.2 <(sed -n '\#^```ejs src/<module>/framework/reducers/<name>.reducer.ts$#,/^```$/{//!p}' <ref>/framework.examples.md) -o src/<module>/framework/reducers/<name>.reducer.ts Name=<Name> name=<name> module=<module>
   # the store of that reducer
   mkdir -p src/<module>/framework/stores && pnpm dlx ejs@7.0.2 <(sed -n '\#^```ejs src/<module>/framework/stores/<name>.store.ts$#,/^```$/{//!p}' <ref>/framework.examples.md) -o src/<module>/framework/stores/<name>.store.ts Name=<Name> name=<name> module=<module>
   # mutation
   mkdir -p src/<module>/framework/mutations && pnpm dlx ejs@7.0.2 <(sed -n '\#^```ejs src/<module>/framework/mutations/<name>.mutation.ts$#,/^```$/{//!p}' <ref>/framework.examples.md) -o src/<module>/framework/mutations/<name>.mutation.ts Name=<Name> name=<name> camel=<camel> Resource=<Resource> resource=<resource> resourceCamel=<resourceCamel> query=<query> queryCamel=<queryCamel> Reducer=<Reducer> reducer=<reducer> module=<module>
   ```
3. Per use case that reads: one query that bridges it, with its keys from a factory, then the view-models the screens need.
4. Per interaction that writes, a simple form too, in this order, because each file is written against the one before:
   1. Its reducer, `reducers/<interaction>.reducer.ts`: list the events first, from the journeys and the failures of the screen (the person pressed, the server answered, it failed), then `transition(state, event)`, which returns the next state and the effects it asks for. Decide here what a second press does, what stays on the page when the answer is lost and what may be tried again. It imports no package and reads no clock and no chance: an identifier or a time comes in the event.
   2. Its store, `stores/<interaction>.store.ts`: it sets what `transition` returns, runs each effect with what `run<Name>With` received, and offers only `dispatch`.
   3. One mutation per use case that writes, `mutations/<use-case>.mutation.ts`: a plain function, never a hook, that runs one effect and dispatches what happened, `answered` or `failed` with its notice. On success it invalidates every query whose data it changed, through the key factories those queries export, before it dispatches; the screen then reads again what the server says.
   4. In the entry, once and before the first render, `run<Name>With(<useCase>Mutation(queryClient))`. When the effects of a reducer are of several kinds, give it one function that hands each kind to its mutation.
5. Per URL page whose own state changes (a filter, a step, a draft, a selection): one store, `stores/<page>.store.ts` named after the page, with its setters, that holds every such state of that page and nothing that came from a fetch. Where the stub kept local state (`useState`, `useReducer`), the real controller reads a store instead; keep local state only where no store can hold it, and expect the review to ask why (S23).
6. Per stub controller: the real one. It selects from queries and stores, and dispatches; an effect in it that decides something belongs in the reducer. It imports domain, queries, stores, reducers, view-models and other controllers; never a mutation, never the JSX, nothing of React Query, never a platform global. It exports no type.

## Failure tests, over the in-memory adapters

At the end of the phase, after the real controllers are in, write for every page the change adds or changes its failure tests, at `src/<module>/test/e2e/<page>.failures.e2e.ts`: one test per operation the page calls. A stub has no failure path, so these tests come once the stubs are gone. Each test switches its operation to fail before the page loads, and checks the state the screen lists for that failure, such as the section that says it could not load with its Retry, or the order that stays Pending with a notice that says why:

```ts
await browser.addInitScript((operations) => { globalThis.failingOperations = operations; }, ["listOrders"]);
await browser.goto("/orders");
await expect(screen.getByRole("region", { name: "Orders" })).toContainText("could not load");
```

The in-memory adapters take the set of operations that fail, and the instance module builds it from `globalThis.failingOperations`, which only the end-to-end test sets (see `framework.examples.md`, the static `instance` of `InvoiceAdapter` in `invoice.adapter.ts`: nothing may follow the class of an adapter file). Write the failure tests with the page, never against a stub.

## End to end

The end-to-end tests written against the stubs are the proof of both parts. The instance modules pick the in-memory adapters only in mode `e2e`, seeded with the literal data the stubs painted, so the same rows, totals and messages show once the real controllers are behind the screens; in every other mode, development included, they pick the HTTP adapters, so the dev server reaches the real API and the walk of verify exercises the real app. Keep the roles, labels and texts the tests check. `pnpm exec factory gauge run e2e` runs them, failure tests included, and `--module <module>` runs one module's: at the close of each phase that touches the screens, and at verify.

**Spike:** `react-framework` is `clean-react`'s spike workstream: the plan spikes the screens as throwaway HTML and the person approves them; `react-framework` builds them first, from those spikes, against its stubs.

**Declared skills** (installed with the package, at the commit its manifest pins; never edit them):

- `composition-patterns`: sections 1, 3 and 4 (component architecture, implementation patterns, React 19 APIs) when writing components; section 2 (state management: decouple the implementation, the context interface, lift state) when writing stores.
- `web-design-guidelines`: after the pages exist, review `framework/ui` with it. It fetches the current guidelines at run time, so it needs the network; offline, skip it and say so.
- Where they disagree with this factory, the factory's rules win. Comparisons and counts stay in the controller (`jsx-neither-compares-nor-counts`). A controller's `isEmpty` or `isSelected` is a value the JSX reads, not a "boolean prop" of a component API.

**Check:** `pnpm exec factory module check <module> --workstream react-framework` and the project's type check, then the web-design review. The end-to-end tests are not part of this check: halfway through a phase the core may not be built yet. The close of the phase runs those of the whole product and attests them in its commit. `renderHook` tests over an in-memory adapter are a later decision.
