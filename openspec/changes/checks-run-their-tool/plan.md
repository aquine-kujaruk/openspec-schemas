---
name: checks-run-their-tool
description: A whole-product check can run the TypeScript compiler as well as fallow, and setup asks for the type definitions the package declares.
created_at: 2026-12-04
created_by: Edgar
approved_at: 2026-12-04
schema: clean-backend
---

# A check runs the tool it names

## Goal

A whole-product check that a schema declares can name `tsc` as its tool. `factory line check` then type-checks the product with a configuration it composes. Setup reports the type definitions a package declares when a project does not have them, so that the type check can resolve them. The linked change `type-check-products` declares the type check in the schemas and the type definitions in the packages.

## Findings

- Every whole-product check runs through fallow. `Check` is `{ id, args, config }` (`factory/shared/domain/schemas/line-types.schema.ts`), and `check` in `factory/inspection/infrastructure/adapters/lint.adapter.ts` calls `runTool("fallow", [...args, "--config", <composed>])` for each check. No step of `factory line check`, `factory module check` or verify runs `tsc` (read 2026-12-04).
- The packages pin `typescript` 7.0.2 as `project.typeChecker` (`packages/backend.ts`, `packages/frontend.ts`, `packages/fullstack.ts`). Only the language server uses it (`tsc --lsp --stdio`), and setup only reports whether the project declares it (`equipment-inspection.service.ts`) (read 2026-12-04).
- The lint adapter already composes a tsconfig for a module scope. `scopedTsconfig` extends the product's own `tsconfig.json`, at the product's folder or at the repository root, or falls back to `{ module: "esnext", moduleResolution: "bundler", jsx: "preserve" }` (`lint.adapter.ts`, read 2026-12-04).
- The rules ledger fingerprints each check by its id and its args (`lint.adapter.ts`, `checks` map). So a check that an update adds reaches a consumer project as a changed rule: `factory equipment inspect` prints it as `outdated` when the project breaks it, and `plan` offers `adapt-to-rules-<version>` (read 2026-12-04).
- In mau, a class that missed a member of its interface reached `main` and production (pull request #22, fixed in #23). No check caught it, and mau has no `tsconfig.json` (seen 2026-12-03).
- Probe: `tsc` 7.0.2 in mau ran with `-p <composed>`, where the composed file is `{ "extends": [<defaults>, <project overrides>], "include": [<product src>], "exclude": ["**/node_modules", "**/*.feature.test.ts"] }`. It printed `file(line,col): error TSxxxx: …` with `--pretty false`, in 0.2–0.8 s per product. It found 1 real error in `apps/api` and 0 in `apps/mcp`. `apps/web` had 5 errors, all from settings that `type-check-products` gives a React product (`import.meta.env` and a CSS side-effect import need `vite/client`) (2026-12-04).
- Probe: without `@types/node` among the project's own dependencies (pnpm keeps it only under `node_modules/.pnpm`), `types: ["node"]` fails with `TS2688: Cannot find type definition file for 'node'`. A project must declare the type definitions the check reads (mau, 2026-12-04).
- A schema on a core gets only its core's checks: `checks: core.checks ?? []` in `factory/engineering/infrastructure/adapters/catalog.adapter.ts`, so the schema's own `checks` are dropped (read 2026-12-04).
- `runTool` runs a bin that the factory itself depends on (`tool(pkg, bin)` in `process.adapter.ts`). TypeScript is not one of them: the project supplies it (read 2026-12-04).
- A finding's `tool` is a free string (`InspectionFinding` in `lint.adapter-interface.ts`, `defect.schema.ts`), so `tsc` needs no new value (read 2026-12-04).
- `gh` answers as `aquine-kujaruk` with `GH_TOKEN=$(gh auth token -u aquine-kujaruk)`: open pull requests and recent runs listed (2026-12-04).

## Decisions

- The type check is a whole-product check, so it runs in `factory line check` with no scope and in verify. The per-task workstream check and the module check do not run it, because an interface and its implementation can land in different tasks. The discarded option was to type-check every task. @by:agent
- The composed tsconfig extends the schema's options first and then the product's own `tsconfig.json`, so a project can override any option the schema sets. The discarded option was to use the project's tsconfig in place of the schema's options, which would lose the schema's defaults whenever a project adds one setting. @by:agent
- `tool` is optional and defaults to `fallow`, so the checks that schemas declare today do not change. @by:agent
- The pull request of both changes merges after checks and archival, without waiting for the person's review. The discarded option was to leave it open for them. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: A whole-product check runs `tsc`

**Proves** factory/maintenance/maintain-equipment

This change touches the factory side. The schemas side (`type-check-products`) starts after this phase, because it declares a check with the new field.

`Check` gains the tool it runs. Its `config` keeps the same role: for a `tsc` check, it returns the tsconfig body that the schema wants (`compilerOptions`, and optionally `include` or `exclude`).

```ts
export type Check = {
  id: string;
  /** The tool the check runs: fallow when absent. */
  tool?: "fallow" | "tsc";
  args: string[];
  config: (options: Options) => Record<string, unknown>;
};
```

- [x] app-domain: add the optional `tool` field to `Check` in `factory/shared/domain/schemas/line-types.schema.ts`, so that a check declared without it still runs through fallow.

Today a schema that sits on a core loses its own checks: the catalog gives it `core.checks` only. The type check depends on the schema (a React product needs the DOM and JSX, a backend does not), so a schema must be able to add checks to its core's.

- [x] adapters: give a schema on a core its core's checks followed by its own in `factory/engineering/infrastructure/adapters/catalog.adapter.ts` (`checks: [...(core.checks ?? []), ...(written.checks ?? [])]`), and throw an `EngineeringException` naming the id when a schema declares a check id that its core already declares.

The adapter dispatches on the tool, after the fallow checks run. For a `tsc` check, it writes the schema's body to `<cache>/<id>.defaults.json`. Then it writes `.factory-<id>.tsconfig.json` in the product's folder (the repository root for a project without products), which extends that file and then the product's own `tsconfig.json` when one exists. Use the same lookup as `scopedTsconfig`: the product's folder, then the repository root. The file sits in the product's folder because TypeScript resolves `types` from the folder of the tsconfig: a web product keeps `vite` and its `@types` in its own `node_modules`. The adapter removes the file after the run, as it removes the module scope's tsconfig. The composed file includes the files the product reaches: the entries, the module sources and the acceptance, unit and integration tests. It excludes the configuration's `ignore` paths, the product's `elsewhere` paths, `**/node_modules/**` and the generated `**/*.feature.test.ts`. The adapter runs the project's own `tsc`, which setup already requires as the type checker, resolved from the product's folder: `tsc -p <composed> --noEmit --pretty false ...check.args`. The factory does not ship TypeScript: the project pins the version its language server uses. When the project resolves no `tsc`, the check fails and says to run setup. It records each `file(line,col): error TS…` line as a finding with `file` relative to the project root, `standard` set to the check id and `tool: "tsc"`. A non-zero exit fails the check, like a fallow check does.

- [x] adapters: run a check whose `tool` is `tsc` with the composed tsconfig, and record its findings, in `factory/inspection/infrastructure/adapters/lint.adapter.ts`.

Setup reports the type definitions that the package declares, the same way it reports the end-to-end and workspace packages. A package lists them under `project.types` (name → suggested version), and the project must declare each one, at any version. The check reads only what the project resolves.

```ts
project: {
  testRunner: string;
  typeChecker: { name: string; version: string };
  /** The type definitions the type check reads, with the version setup suggests. */
  types?: Record<string, string>;
  e2e?: { packages: Record<string, string>; node: string };
  workspace?: { packages: Record<string, string>; node: string };
};
```

These tasks go in series:

- [x] app-domain: add `types?: Record<string, string>` to `project` of `PackageManifest` in `factory/shared/domain/schemas/line-types.schema.ts`.
- [x] app-domain: add `types: z.record(z.string(), z.string()).optional()` to `project` in `factory/maintenance/domain/schemas/equipment.schema.ts`.
- [x] infrastructure: add the same field to the project schema in `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts`.
Check by name only, as for the type checker, because type definitions follow the project's Node. Setup with repair keeps reporting them, because the project supplies them.

- [x] app-domain: report `the type definitions` as missing in `factory/maintenance/domain/services/equipment-inspection.service.ts`, naming each undeclared package of `project.types` with its suggested version.
- [x] app-domain: run `pnpm run factory:dev gauge make` to regenerate `test/acceptance/maintenance/maintain-equipment.feature.test.ts` from the delta spec.
- [x] app-domain: handle `the type definitions` in the step `projectLacking` of `test/acceptance/maintenance/maintain-equipment.feature.steps.ts`: a manifest that declares `@types/node`, and a project that does not.

Run `pnpm run test:changed` after each task, then close the phase with the factory check.

- [x] Verify the phase with `pnpm run check:factory`.

## Feedback

- **the verify phase**: code-breathes: catalog.adapter.ts needs a blank line between the coreChecks declaration and the multi-line repeated lookup. Added it; no other change.

## Next step

Approve the plan, then implement Phase 1, then the linked change `type-check-products`, then verify, archive and merge both.
