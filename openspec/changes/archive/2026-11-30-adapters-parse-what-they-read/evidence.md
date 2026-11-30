---
change: adapters-parse-what-they-read
verdict: verified
digest: 1026f2359505e618e408cd1d42d18540756dac9476c807cb4c6e39587ced54a7
---

# Evidence of adapters-parse-what-they-read

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| architecture/adapters | infrastructure-vocabulary · adapter files are named by their suffix | `wrong-suffix` breaks infrastructure-vocabulary | passed |
| architecture/adapters | adapter-imports-no-domain-schema · adapters import no domain schema | `imports-domain-schema` breaks adapter-imports-no-domain-schema | passed |
| architecture/adapters | infrastructure-imports-only-core · adapters import only infrastructure, application and domain | `imports-entry` breaks infrastructure-imports-only-core | passed |
| architecture/adapters | no-framework-import · adapters import no framework package | `imports-framework-package` breaks no-framework-import | passed |
| architecture/adapters | infrastructure-names-the-role · adapters are named by their role | `class-named-helper` breaks infrastructure-names-the-role | passed |
| architecture/adapters | infrastructure-names-the-role · adapters are named by their role | `file-named-util` breaks infrastructure-names-the-role | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-raw-error` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-own-exception-class` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-without-cause` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | infrastructure-throws-domain-exceptions · adapters throw only domain exceptions | `throws-shared-exception` breaks infrastructure-throws-domain-exceptions | passed |
| architecture/adapters | A reference module satisfies the whole layer | `reference` breaks no rule | passed |
| architecture/adapters | adapter-wraps-external-system · adapters wrap something outside the code | `adapter-forwards-callback` breaks adapter-wraps-external-system | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-without-adapter` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-exports-class` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-interface-paired · adapters implement every adapter interface | `adapter-interface-declares-port` breaks adapter-interface-paired | passed |
| architecture/adapters | adapter-implements-interface · resource adapters implement an adapter interface | `adapter-without-interface` breaks adapter-implements-interface | passed |
| architecture/adapters | adapter-implements-interface · resource adapters implement an adapter interface | `implements-other-module-interface` breaks adapter-implements-interface | passed |
| architecture/adapters | adapter-is-a-class · an adapter is a class | `adapter-as-function` breaks adapter-is-a-class | passed |
| architecture/adapters | adapter-casts-nothing · an adapter parses what it reads instead of asserting its type | `adapter-casts-json` breaks adapter-casts-nothing | passed |
| architecture/adapters | adapter-casts-nothing · an adapter parses what it reads instead of asserting its type | `adapter-casts-partial` breaks adapter-casts-nothing | passed |
| architecture/adapters | adapter-file-reads-top-down · an adapter file holds its imports, its declarations, then its class | `function-after-class` breaks adapter-file-reads-top-down | passed |
| architecture/adapters | adapter-file-reads-top-down · an adapter file holds its imports, its declarations, then its class | `constant-after-class` breaks adapter-file-reads-top-down | passed |

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| adapters: write `adapter-casts-nothing` in `adapters.rules.ts` | `adapters.rules.ts` | changed |
| adapters: write the cases `adapter-casts-json` and `adapter-casts-partial` under `## adapter-casts-nothing` in `adapters.examples.md`, each with the valid twin parsing with a `…ResponseSchema` | `adapters.examples.md` | changed |
| adapters: write `adapter-file-reads-top-down` in `adapters.rules.ts` | `adapters.rules.ts` | changed |
| adapters: write the cases `function-after-class` and `constant-after-class` under `## adapter-file-reads-top-down` in `adapters.examples.md` | `adapters.examples.md` | changed |
| adapters: teach both rules in `schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md`, one sentence each with its slug | `schemas/shared/cores/clean-core/workstreams/adapters/SKILL.md` | changed |
| infrastructure: declare `AuditPassResponseSchema` and `PackageManifestResponseSchema` in `audit.adapter-interface.ts` | `audit.adapter-interface.ts` | changed |
| adapters: parse with them in `audit.adapter.ts` and remove both casts | `audit.adapter.ts` | changed |
| infrastructure: declare the response schemas `typescript.adapter.ts` needs in `typescript.adapter-interface.ts` | `typescript.adapter.ts`, `typescript.adapter-interface.ts` | changed |
| adapters: parse with them in `typescript.adapter.ts` and remove both casts | `typescript.adapter.ts` | changed |
| infrastructure: declare the response schemas `catalog.adapter.ts` needs in `catalog.adapter-interface.ts` | `catalog.adapter.ts`, `catalog.adapter-interface.ts` | changed |
| adapters: parse with them in `catalog.adapter.ts` and remove both casts | `catalog.adapter.ts` | changed |
| infrastructure: declare the response schemas `lint.adapter.ts` needs in `lint.adapter-interface.ts` | `lint.adapter.ts`, `lint.adapter-interface.ts` | changed |
| adapters: parse with them in `lint.adapter.ts` and remove the three casts | `lint.adapter.ts` | changed |
| infrastructure: declare the response schema `stage-hold.adapter.ts` needs in `stage-hold.adapter-interface.ts` | `stage-hold.adapter.ts`, `stage-hold.adapter-interface.ts` | changed |
| adapters: parse with it in `stage-hold.adapter.ts` and remove the cast | `stage-hold.adapter.ts` | changed |
| infrastructure: declare the response schemas of the decision model's answers in `factory/shared/infrastructure/adapter-interfaces/` for `decision-model.adapter.ts` | `factory/shared/infrastructure/adapter-interfaces`, `decision-model.adapter.ts` | changed |
| adapters: parse with them in `decision-model.adapter.ts` and remove both casts | `decision-model.adapter.ts` | changed |
| infrastructure: declare the response schemas `openspec.adapter.ts` needs in `openspec.adapter-interface.ts` | `openspec.adapter.ts`, `openspec.adapter-interface.ts` | changed |
| adapters: parse with them in `openspec.adapter.ts` and remove both casts | `openspec.adapter.ts` | changed |
| infrastructure: declare the response schemas `process.adapter.ts` needs in `process.adapter-interface.ts` | `process.adapter.ts`, `process.adapter-interface.ts` | changed |
| adapters: parse with them in `process.adapter.ts` and remove both casts | `process.adapter.ts` | changed |
| infrastructure: declare the response schemas `terminal.adapter.ts` needs in `terminal.adapter-interface.ts` | `terminal.adapter.ts`, `terminal.adapter-interface.ts` | changed |
| adapters: parse with them in `terminal.adapter.ts` and remove the four casts | `terminal.adapter.ts` | changed |
| infrastructure: declare the response schemas `architecture-samples.adapter.ts` needs in `architecture-samples.adapter-interface.ts` | `architecture-samples.adapter.ts`, `architecture-samples.adapter-interface.ts` | changed |
| adapters: parse with them in `architecture-samples.adapter.ts` and remove its casts | `architecture-samples.adapter.ts` | changed |
| infrastructure: declare the response schemas `gauge-run.adapter.ts` needs in `gauge-run.adapter-interface.ts` | `gauge-run.adapter.ts`, `gauge-run.adapter-interface.ts` | changed |
| adapters: parse with them in `gauge-run.adapter.ts` and remove its casts | `gauge-run.adapter.ts` | changed |
| infrastructure: declare the response schemas `quality-certificate-file.adapter.ts` needs in `quality-certificate-file.adapter-interface.ts` | `quality-certificate-file.adapter.ts`, `quality-certificate-file.adapter-interface.ts` | changed |
| adapters: parse with them in `quality-certificate-file.adapter.ts` and remove its casts | `quality-certificate-file.adapter.ts` | changed |
| adapters: replace the casts in `rubric-evidence.adapter.ts` with parsing or type guards | `rubric-evidence.adapter.ts` | changed |
| infrastructure: declare the response schemas `equipment.adapter.ts` needs in `equipment.adapter-interface.ts` | `equipment.adapter.ts`, `equipment.adapter-interface.ts` | changed |
| adapters: parse with them in `equipment.adapter.ts` and remove its casts | `equipment.adapter.ts` | changed |
| adapters: in `plant.adapter.ts`, move `DEFAULT_BASE` and `Roots` above the class, make `prepareRoots` a method with `o` renamed `roots`, use `fileSystem` without the top-level destructuring, and update the callers of the free `prepareRoots` | `plant.adapter.ts` | changed |
| adapters: in `rubric-evidence.adapter.ts`, move the 10 declarations after the class above it or into private methods | `rubric-evidence.adapter.ts` | changed |
| adapters: in `architecture-samples.adapter.ts`, move the declarations after the class above it or into private methods | `architecture-samples.adapter.ts` | changed |
| adapters: in `environment.adapter.ts`, replace the declaration after the class | `environment.adapter.ts` | changed |
| adapters: in `file-system.adapter.ts`, replace the exported `fileSystem` singleton after the class with instances built by its users | `file-system.adapter.ts` | changed |
| adapters: in `process.adapter.ts`, replace the two declarations after the class, moving `PACKAGE_ROOT`, `PROJECT_ROOT` and `SOURCE_EXT` above it | `process.adapter.ts` | changed |
| adapters: in `terminal.adapter.ts`, replace the declaration after the class | `terminal.adapter.ts` | changed |

## Procedures

None.
