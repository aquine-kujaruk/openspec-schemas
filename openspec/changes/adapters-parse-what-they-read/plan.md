---
name: adapters-parse-what-they-read
description: Adapters parse what they read with their interface's response schema instead of casting it, and an adapter file reads top-down with nothing after its class.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# Adapters parse what they read

## Goal

What an adapter reads from outside the code (a file, a process, an API) is parsed with the response schema its adapter interface declares. No adapter casts it with `as`. An adapter file reads top-down: imports, then the constants and types its class uses, then the class, with nothing after it. The factory's nine casting adapters and six disordered adapter files follow.

## Findings

- `AuditAdapter.readPass` returns `JSON.parse(readFileSync(file, "utf8")) as Partial<ReturnType<AuditAdapterInterface["readPass"]>>`, and `listPackageNames` casts `package.json` with `as { dependencies?: …; devDependencies?: … }`. The person asked why there is no schema anywhere when there are transformations, and said the transformations always happen in the adapter, whose interface says, as Zod schemas and method types, what it expects. Source: frame 2542 (capture 20261129-120647, 25:42), capture 25:29–26:14; `factory/audit/infrastructure/adapters/audit.adapter.ts`, 2026-11-29.
- The person praised `write-boundary.adapter-interface.ts`, which declares `WriteBoundaryRecordSchema`, and `write-boundary.adapter.ts`, which parses with it, as how it should look. Source: capture, 26:33–28:01, frames 2635 and 2765.
- Nine adapter files cast what they read: `audit.adapter.ts` 2, `typescript.adapter.ts` 2, `catalog.adapter.ts` 2, `lint.adapter.ts` 3, `stage-hold.adapter.ts` 1, `decision-model.adapter.ts` 2, `openspec.adapter.ts` 2, `process.adapter.ts` 2, `terminal.adapter.ts` 4. Source: `grep -rnE 'JSON\.parse\(.*\) as|as \{|as Partial'` over the adapters, 2026-11-29.
- Rubric row S10 already asks whether raw external data goes beyond the adapter interface without being validated, but nothing deterministic enforces it. Source: `RUBRIC.md`, 2026-11-29.
- In `plant.adapter.ts` a module-level `const { existsSync, mkdirSync } = fileSystem` sits between the imports and the class, and a constant, a type and the exported function `prepareRoots(cwd, o)` follow the class. The person asked why things are declared down there: "in TypeScript you don't usually write it like that". Source: frame 3807 (capture, 38:41), capture 38:27–39:00; `factory/engineering/infrastructure/adapters/plant.adapter.ts`, 2026-11-29.
- Declarations follow the class in `plant.adapter.ts` (3), `rubric-evidence.adapter.ts` (10), `environment.adapter.ts` (1), `file-system.adapter.ts` (1), `process.adapter.ts` (2) and `terminal.adapter.ts` (1). Source: awk over `factory/**/infrastructure/adapters/*.ts`, 2026-11-29.
- `adapter-imports-no-domain-schema` forbids an adapter from importing domain schemas, so response schemas live in the adapter interface. Source: `openspec/specs/architecture/adapters/spec.md`, 2026-11-29.

## Decisions

- `adapter-casts-nothing` forbids `as` in adapters except `as const`. Allowing casts to `unknown` was discarded: `JSON.parse` already returns `any`, which the response schema's `parse` takes. @by:agent
- The shared singletons exported after a class (`fileSystem`, the process constants) become instances built where they are used, or methods of their adapter. Keeping a module-level singleton was discarded, because it is how `plant.adapter.ts` came to destructure one at the top of a file. @by:agent
- The response schemas take the names `names-say-what-they-are` sets (`…ResponseSchema`), so this change comes after it. @by:agent
- Phase 1's rule and example tasks share their first passing `pnpm run test:changed`: `stage start` generates all four cases at once, so none passes before both rules and their examples exist. Each task is still ticked in order. @by:agent
- Phase 2 also parses in the five adapters `adapter-casts-nothing` flags beyond the nine first counted (`architecture-samples`, `gauge-run`, `quality-certificate-file`, `rubric-evidence`, `equipment`): the Goal already says no adapter casts, and the rule would fail the line check otherwise. A cast that narrows an error (`error as NodeJS.ErrnoException`) becomes a type guard. @by:agent
- The former Phase 3 (files read top-down) joins Phase 2: the line check that closes Phase 2 already runs `adapter-file-reads-top-down`, so neither half can pass alone. `architecture-samples.adapter.ts`, also flagged, gains its own task. @by:agent
- `AuditPassResponseSchema` types each file as `{ hash, commit }`, the record audit passes store; the earlier seam's plain string did not match it. @by:agent

## Open questions


## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The rules

**Seams**

```ts
// schemas/shared/cores/clean-core/workstreams/adapters/adapters.rules.ts
{ id: "adapter-casts-nothing" }        // no `as` but `as const` in infrastructure/adapters
{ id: "adapter-file-reads-top-down" }  // no top-level statement after the class
```

**Tests**

- The generated `adapters` suite runs `adapter-casts-json`, `adapter-casts-partial`, `function-after-class` and `constant-after-class`, and the adapters reference keeps both rules.

- [x] adapters: write `adapter-casts-nothing` in `adapters.rules.ts`
- [x] adapters: write the cases `adapter-casts-json` and `adapter-casts-partial` under `## adapter-casts-nothing` in `adapters.examples.md`, each with the valid twin parsing with a `…ResponseSchema`
- [x] adapters: write `adapter-file-reads-top-down` in `adapters.rules.ts`
- [x] adapters: write the cases `function-after-class` and `constant-after-class` under `## adapter-file-reads-top-down` in `adapters.examples.md`
- [x] adapters: run `pnpm run factory:dev gauge make` and `pnpm run factory:dev expect adapters`, and read the recorded diff
- [x] adapters: teach both rules in `schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md`, one sentence each with its slug
- [x] adapters: verify the phase: `pnpm run test -- schemas/shared/cores/clean-core/workstreams/adapters`

### Phase 2: The factory's adapters parse and read top-down

**Seams**

```ts
// e.g. factory/audit/infrastructure/adapter-interfaces/audit.adapter-interface.ts
export const AuditPassResponseSchema: z.ZodObject<{ rubric: z.ZodOptional<z.ZodString>; files: z.ZodRecord<z.ZodString, z.ZodObject<{ hash: z.ZodString; commit: z.ZodNullable<z.ZodString> }>> }>;
export const PackageManifestResponseSchema: z.ZodObject<{ dependencies: z.ZodOptional<…>; devDependencies: z.ZodOptional<…> }>;
// factory/engineering/infrastructure/adapters/plant.adapter.ts
export class PlantAdapter implements PlantAdapterInterface {
  prepareRoots(root: string, roots: RootsResponse): Promise<string[]>; // the former free function, now a method
}
```

**Tests**

- Each repository's integration test under `test/integration/<module>/` gains one case where the adapter reads malformed content and the repository receives a domain exception, not a half-typed object.

- [x] infrastructure: declare `AuditPassResponseSchema` and `PackageManifestResponseSchema` in `audit.adapter-interface.ts`
- [x] adapters: parse with them in `audit.adapter.ts` and remove both casts
- [x] infrastructure: declare the response schemas `typescript.adapter.ts` needs in `typescript.adapter-interface.ts`
- [x] adapters: parse with them in `typescript.adapter.ts` and remove both casts
- [x] infrastructure: declare the response schemas `catalog.adapter.ts` needs in `catalog.adapter-interface.ts`
- [x] adapters: parse with them in `catalog.adapter.ts` and remove both casts
- [x] infrastructure: declare the response schemas `lint.adapter.ts` needs in `lint.adapter-interface.ts`
- [x] adapters: parse with them in `lint.adapter.ts` and remove the three casts
- [x] infrastructure: declare the response schema `stage-hold.adapter.ts` needs in `stage-hold.adapter-interface.ts`
- [x] adapters: parse with it in `stage-hold.adapter.ts` and remove the cast
- [x] infrastructure: declare the response schemas of the decision model's answers in `factory/shared/infrastructure/adapter-interfaces/` for `decision-model.adapter.ts`
- [x] adapters: parse with them in `decision-model.adapter.ts` and remove both casts
- [x] infrastructure: declare the response schemas `openspec.adapter.ts` needs in `openspec.adapter-interface.ts`
- [x] adapters: parse with them in `openspec.adapter.ts` and remove both casts
- [x] infrastructure: declare the response schemas `process.adapter.ts` needs in `process.adapter-interface.ts`
- [x] adapters: parse with them in `process.adapter.ts` and remove both casts
- [x] infrastructure: declare the response schemas `terminal.adapter.ts` needs in `terminal.adapter-interface.ts`
- [x] adapters: parse with them in `terminal.adapter.ts` and remove the four casts
- [x] infrastructure: declare the response schemas `architecture-samples.adapter.ts` needs in `architecture-samples.adapter-interface.ts`
- [x] adapters: parse with them in `architecture-samples.adapter.ts` and remove its casts
- [x] infrastructure: declare the response schemas `gauge-run.adapter.ts` needs in `gauge-run.adapter-interface.ts`
- [x] adapters: parse with them in `gauge-run.adapter.ts` and remove its casts
- [x] infrastructure: declare the response schemas `quality-certificate-file.adapter.ts` needs in `quality-certificate-file.adapter-interface.ts`
- [x] adapters: parse with them in `quality-certificate-file.adapter.ts` and remove its casts
- [x] adapters: replace the casts in `rubric-evidence.adapter.ts` with parsing or type guards
- [x] infrastructure: declare the response schemas `equipment.adapter.ts` needs in `equipment.adapter-interface.ts`
- [x] adapters: parse with them in `equipment.adapter.ts` and remove its casts
- [x] infrastructure: add the malformed-content case to each affected repository test under `test/integration/<module>/`
- [x] adapters: in `plant.adapter.ts`, move `DEFAULT_BASE` and `Roots` above the class, make `prepareRoots` a method with `o` renamed `roots`, use `fileSystem` without the top-level destructuring, and update the callers of the free `prepareRoots`
- [x] adapters: in `rubric-evidence.adapter.ts`, move the 10 declarations after the class above it or into private methods
- [x] adapters: in `architecture-samples.adapter.ts`, move the declarations after the class above it or into private methods
- [x] adapters: in `environment.adapter.ts`, replace the declaration after the class
- [x] adapters: in `file-system.adapter.ts`, replace the exported `fileSystem` singleton after the class with instances built by its users
- [x] adapters: in `process.adapter.ts`, replace the two declarations after the class, moving `PACKAGE_ROOT`, `PROJECT_ROOT` and `SOURCE_EXT` above it
- [x] adapters: in `terminal.adapter.ts`, replace the declaration after the class
- [x] modules: verify the phase: `pnpm run factory:dev line check` and `pnpm run check`


## Feedback

- **the implement phase**: Validation task-names-target: the Phase 2 malformed-content task named no target; it now names `test/integration/<module>/`.
- **the implement phase**: All four Phase 1 tests are generated at stage start and need both rules and their examples before the required test:changed check can pass. The adapter lint gate also found five casting adapters beyond the nine assigned cast-removal tasks in Phase 2: architecture-samples, gauge-run, quality-certificate-file, rubric-evidence and equipment.
- **the implement phase**: Phase 2's line check runs adapter-file-reads-top-down, which only Phase 3's tasks satisfy, and the signed AuditPassResponseSchema typed files as strings while audit passes store { hash, commit }. Phases 2 and 3 merge into one phase; the seam now matches the stored record; architecture-samples.adapter.ts gains its top-down task.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
