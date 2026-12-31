---
name: modules
description: Run the modules reduce workstream of the implementer: merge app-domain, infrastructure and adapters, resolve conflicts at their seams and pass the cross-module rules. Read from the implement skill.
---

# modules

**Reduces:** the workstreams the topology lists under it (by default `app-domain`, `infrastructure` and `adapters`).

**Owns:** the cross-module rules (`modules.rules.ts`): modules do not import one another, `shared` imports no module, no cycles, every file in a zone, no tests in `src`, with module packages nothing in the product's own `test/` folder (`tests-live-in-their-module`: a test and its fixtures live in a module, or in `shared` when they belong to no feature module), with module packages no test outside the declared kinds (`tests-are-of-a-declared-kind`: a file that is a test, or supports one, by its name, its folder, a test library it imports or a test it declares, has the place and the form of a unit, acceptance, integration or end-to-end test or of a fixture; `fixture-declares-no-test`; `one-test-runner`: no configuration, dependency or script of another test runner). When one of them reports a file, do what its message says: never move or rename the file to pass, no `any` and no raw errors in the core, no module and no file of the core named after a provider or a protocol (`core-names-no-technology`), and no escape from the harness (a lint rule disabled, a type error suppressed or expected, a cast through `unknown`). It also owns the entry (`src/main.ts` by default), the composition root: the only place that builds adapters, repositories and use cases together, unless the schema's framework claims the entry in its own skill (in `clean-react`, `react-framework` writes it and its queries and mutations compose).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

## How

1. Merge the upstream workstreams' work. A conflict can only be at a seam: if both sides changed a repository interface or an adapter interface, the seam was not fixed first; settle it on what the consumer needs (the use case for a repository interface, the repository implementation for an adapter interface) and adapt the other side.
2. Run the check. This is where it shows whether each map workstream built what its spec, its skill and its seams asked for. A failure names the workstream: go back to it and fix it there, keeping the seams and the artifacts as they are, then run this check again. A decision the artifacts do not settle and you cannot take goes to the person, as the implement skill says.
3. Build the bounded contexts the plan discovered with the person. Each module has its own model and ubiquitous language. Put only genuinely shared contracts and infrastructure in `shared`. Connect backend use cases from different contexts through a saga in its owning framework. Run the module isolation and cycle checks. [Evans, *Domain-Driven Design Reference*](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)

Leave a blank line between consecutive statements when either spans multiple lines, and before a `return` or `throw` that follows another statement (`code-breathes`). Separate distinct logical steps even when each uses a single line (S24). Keep a comment only when it gives the next agent context they cannot infer from code and artifacts (S20). Name every identifier with a whole word of three characters or more; only `i`, `j` and `id` are shorter (`identifiers-are-words`). Spell each word out instead of abbreviating it: `config`, not `cfg`; `message`, not `msg` (S29).

**Check:** `pnpm exec factory module check <module> --workstream modules` for each module you touched. Its rules read every module, so the close of the phase runs them once over the whole product; what the other workstreams prove is attested by the commits of their phases.

The rules of names, shape and imports read the product's files through an import graph the check reads from the root of the project, whatever `tsconfig.json` the project has. When the check reports `import-graph-is-read`, those rules judged nothing: it names the `tsconfig.json` that cannot be read, or the source file the graph lacks. Repair that file and run the check again; never take the other rules' silence for a pass.

No file left unused and duplication under 4 % are checked over the whole product by `pnpm exec factory line check` and by the verify phase, not here: halfway through a change some code is not wired yet. When verify sends one back naming a file of this workstream, fix it here.
