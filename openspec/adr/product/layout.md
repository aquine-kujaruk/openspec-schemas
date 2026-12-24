# layout

### Decision: factory-is-a-clean-backend-line · The factory is a clean-backend line reached by the command line

[@origin:2026-12-01-clean-backend-transports](https://github.com/aquine-kujaruk/openspec-schemas/issues/278) @applies:factory,tools,schemas,packages @enforced:factory-check @by:person

The command's code SHALL be a line of this plant manufactured with the `clean-backend` process with the transport `cli`: `factory/<module>/` holds only what the process's work centers make, including the optional `framework/controllers`, the entry files sit directly under `factory/` (`main.ts`, one composition file per module, and `sdk.ts`, the only part `schemas/` and `packages/` import, as `factory/sdk`), and the tests sit in `test/acceptance/<module>/`, `test/unit/<module>/` and `test/integration/<module>/`. `pnpm exec factory line check` SHALL pass on it. What only this repository runs SHALL live in `tools/`, which no package carries, and the tests of this repository's schemas in `test/schemas/`, which the line ignores.

**Why** The factory teaches the clean core; held by the same standards it gives every line, its own code cannot drift.
