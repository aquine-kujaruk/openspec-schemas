---
change: factory-runs-on-its-last-release
verdict: verified
digest: 5c4b5e5ab4da6818b5671a607fa5ad5d7694ae72782f07e0cf1114c6a663dcf1
---

# Evidence of factory-runs-on-its-last-release

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| implementer | The command's own tests are generated from its specs as changes in implementation leave them | a `in implementation` change adding `1` scenario(s) to `flow/verify` leaves `3` generated for it | passed |
| implementer | The command's own tests are generated from its specs as changes in implementation leave them | a `ready, not started` change adding `1` scenario(s) to `flow/verify` leaves `2` generated for it | passed |
| implementer | The command's own tests are generated from its specs as changes in implementation leave them | a `not ready` change adding `1` scenario(s) to `flow/verify` leaves `2` generated for it | passed |

## Checks

Every check passes.

## Review

Run: 4 warning(s).
- S10 p=0.87 factory/inspection/infrastructure/adapters/gherkin.adapter.ts:8-26 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.95 factory/shared/infrastructure/adapters/process.adapter.ts:135-143 — Separate distinct logical steps with a blank line
- S10 p=0.85 factory/shared/infrastructure/adapters/process.adapter.ts:145-146 — Raw external data is typed as an unknown record until the adapter interface validates it
- S24 p=0.88 factory/shared/infrastructure/adapters/process.adapter.ts:148-161 — Separate distinct logical steps with a blank line

## Procedures

| Procedure | Environment | Treatment | Outcome |
| --- | --- | --- | --- |
| cambio-secuencial | local | executed | passed |
| cambio-secuencial | prod | reviewed only |  |
| maintain-architecture-rules | local | executed | passed |
