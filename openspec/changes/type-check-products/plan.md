---
name: type-check-products
description: clean-backend and clean-react type-check each product as a whole-product check, and the packages ask for the type definitions it reads.
created_at: 2026-12-04
created_by: Edgar
approved_at: 2026-12-04
schema: spec-plan
---

# Products are type-checked

## Goal

`factory line check` and verify fail when a product does not type-check. clean-backend and clean-react each declare the whole-product check `no-type-errors`, with the compiler options their products need. A product's own `tsconfig.json` can override those options. The backend and fullstack packages ask for `@types/node`. A project that installs this release meets the check as a changed rule and adapts its code through `adapt-to-rules-<version>`. The linked change `checks-run-their-tool` lets a check run `tsc`.

## Findings

- No check runs the TypeScript compiler over a consumer's product. mau found it out the hard way: a selector class that missed a member of its interface (`roots`) passed every check, reached production and broke the session hook on the person's machine (mau pull requests #22 and #23, 2026-12-03).
- This repository type-checks itself (`pnpm run typecheck` inside `check:factory` and `check:schemas`, `tsconfig.json` with `strict`). Its consumers do not, because the schemas declare no such check (`schemas/shared/cores/clean-core/checks.ts`, read 2026-12-04).
- Probe on mau with `tsc` 7.0.2 and the options this plan gives clean-backend (`target`/`lib` `es2024`, `module` `esnext`, `moduleResolution` `bundler`, `types` `["node"]`, `strict`, `skipLibCheck`, `allowImportingTsExtensions`, `noEmit`), over `apps/api/src` without the generated `*.feature.test.ts`. It reported 1 error, a real one: `ReadableStream<any>` assigned to `ReadableStream<Uint8Array>` in `local-session-files.adapter.ts`. With `lib` `es2023`, 6 more errors came from `Promise.withResolvers`, which `es2024` types. `apps/mcp/src` reported 0 (2026-12-04).
- Probe on mau's `apps/web/src` without DOM-free options: 5 errors. Four were `import.meta.env` and one a CSS side-effect import, which `types: ["vite/client"]` covers. The web product keeps `vite`, `@types/react` and `@types/node` in its own `package.json` (2026-12-04).
- The implementer's whole-product tests are hand-written in `test/schemas/implementer/line.ts` and `test/schemas/core.test.ts`. They run `factory line check` in a scratch project under the system's temporary folder, which has no `node_modules` (`scratchProject` in `test/schemas/support/factory-fixtures.ts`, read 2026-12-04).

## Decisions

- The check is named `no-type-errors`, like the other whole-product checks, which name the state they require. @by:agent
- clean-backend's options target `es2024`, the language of the oldest Node the packages accept (22.18). They resolve modules as a bundler and accept `.ts` extensions in imports, so both import styles that consumers use type-check. The discarded option was `nodenext`, which rejects extensionless relative imports, and mau writes those. @by:agent
- clean-react adds the DOM libraries, `jsx: react-jsx` and `vite/client` to the same base, because a clean-react product is built by Vite. @by:agent
- `verbatimModuleSyntax` and `erasableSyntaxOnly` stay off in the schemas' options. They would fail code that compiles and runs today, and a project can turn them on in its own `tsconfig.json`. @by:agent
- The packages suggest `@types/node` 22.20.7, the types of the oldest Node they accept. A project may declare any version. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Each schema type-checks its products

**Proves** implementer

This change touches the schemas side. It starts once `checks-run-their-tool` has finished its phase, because it declares checks with `tool: "tsc"` and adds them to a schema that sits on a core.

One helper builds the check, so both schemas share the base options and add only what differs.

```ts
/** The whole-product type check, over the base compiler options plus the schema's own. */
export const typeCheck = (options: Record<string, unknown>): Check => ({
  id: "no-type-errors",
  tool: "tsc",
  args: [],
  config: () => ({ compilerOptions: { ...BASE, ...options } }),
});
```

- [x] Add `typeCheck` and its `BASE` options (`target` `es2024`, `lib` `["es2024"]`, `module` `esnext`, `moduleResolution` `bundler`, `strict`, `skipLibCheck`, `allowImportingTsExtensions`, `noEmit`) to `schemas/shared/cores/clean-core/checks.ts`.

Then each schema declares its check. These two tasks may go in parallel:

- [x] Declare `checks: [typeCheck({ types: ["node"] })]` in `schemas/clean-backend/schema.ts`.
- [x] Declare `checks: [typeCheck({ lib: ["es2024", "dom", "dom.iterable"], jsx: "react-jsx", types: ["vite/client"] })]` in `schemas/clean-react/schema.ts`.

The packages that build a backend ask for the type definitions that clean-backend's options name. These two tasks may go in parallel:

- [x] Add `types: { "@types/node": "22.20.7" }` to `project` in `packages/backend.ts`.
- [x] Add `types: { "@types/node": "22.20.7" }` to `project` in `packages/fullstack.ts`.

The tests prove the requirements of the delta spec, in a scratch project that links this repository's `node_modules`, so that `tsc` and `@types/node` resolve. Write them in series:

- [x] Add `no-type-errors` to the expected checks of both schemas in the test "the whole-product checks belong to no workstream" of `test/schemas/core.test.ts`.
- [x] Add `no-type-errors` to the checks, and the requirements "Type errors fail the whole-product check" and "A product's own tsconfig overrides the schema's options", with one case per row of the delta spec, in `test/schemas/implementer/line.ts`.

The upgrade guide tells a project what the release asks of it.

- [x] Add a section "Type checks" to `docs/upgrading.md`. It says that `factory line check` and verify now run `no-type-errors`, that setup asks for `@types/node` on a backend, and that the project adapts its code through `adapt-to-rules-<version>`. It also says that a product's own tsconfig overrides the schema's options.

Run `pnpm run test:changed` after each task, then close the phase with the schemas check and the whole suite.

- [x] Verify the phase with `pnpm run check:schemas && pnpm run check`.

## Feedback

- **the verify phase**: The four rows of 'Type errors fail the whole-product check' had test names with an extra 'when the configuration ignores' suffix, so verify could not match them to the scenario. Renamed the test to the scenario title; no behaviour change.
- **the verify phase**: The docs task named tsconfig.json in backticks, which reads as a file the task changes. Reworded it without backticks; the docs section is unchanged.

## Next step

Approve both plans, implement `checks-run-their-tool`, then this change, then verify, archive and merge both in one pull request.
