---
change: factory-runs-on-its-last-release
verdict: verified
digest: 6d989b5abb69b824a65b8d143b47905b3613d8aedb633933f182b5bf28f56a8e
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

Run: 0 warning(s).

## Procedures

| Procedure | Environment | Treatment | Outcome |
| --- | --- | --- | --- |
| cambio-secuencial | local | executed | passed |
| cambio-secuencial | prod | reviewed only |  |
| maintain-architecture-rules | local | executed | passed |
