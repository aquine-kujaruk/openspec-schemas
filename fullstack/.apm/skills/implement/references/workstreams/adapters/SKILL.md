---
name: adapters
description: Build the adapters workstream of the implementer: the resource adapters behind each adapter interface, the only place where the environment lives. Read from the implement skill.
---

# adapters

**Owns:** `src/<module>/infrastructure/adapters/` and `src/shared/infrastructure/adapters/` (the base adapters every module composes, such as `http-api.adapter.ts`).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the change's product and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

**Receives:** the adapter interfaces of `infrastructure` (`adapter-interfaces/<name>.adapter-interface.ts`: `interface <Name>AdapterInterface` and the schemas of its records), fixed before this workstream starts, and the domain exceptions an adapter throws. The adapter interface is the seam: a repository implementation receives an adapter typed by it and never imports or constructs one, so this workstream and `infrastructure` are built apart.

**Fakes:** nothing. Adapters are the edge; behind them is the real resource.

## How

1. Read the `## reference` of `adapters.examples.md`. The shared base `http-api.adapter.ts` already exists: the seam step renders it from its scaffold when it is missing.
2. Build one adapter class per external system. Give it operations named for the system's resources and reuse the class across callers. Keep it in its bounded context when used there alone. Put it in `shared/infrastructure/adapters` when multiple contexts use it. The composition root chooses the implementation. In a web product the `e2e` environment can select an in-memory implementation seeded with the approved spike's data.
3. Parse external data with the adapter interface's record schemas. Return validated records for the repository to map (`repository-parses-nothing`). Translate the resource's failures into domain exceptions with the caught error in `cause`.

Parse what the adapter reads without type assertions other than `as const` (`adapter-casts-nothing`). Place imports and declarations before the adapter class, with no statements after it (`adapter-file-reads-top-down`).

Expose the external system through its adapter interface (`adapter-interface-paired`) and name the class for its adapter role (`infrastructure-names-the-role`). Use a backend saga to coordinate local use cases across contexts.

No product tests for now: the rules are the check. Contract tests against the real services (testcontainers or similar) are a later decision; when they come, they belong here.

**Check:** `pnpm exec factory line check --workstream adapters [--module <module>]`.
