---
change: faster-delivery-loop
verdict: verified
digest: 3953bbe05431c7f01d22bc43f4ae39604da9460287fb6fa30b27bf9a26c1cc9c
---

# Evidence of faster-delivery-loop

## Scenarios

None.

## Checks

Every check passes.

## Review

Skipped: the project configures no OPENAI_API_KEY.

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| Make `.github/scripts/install-release.sh` remove every schema folder (not link) that `gauge make` emitted before `pnpm exec factory equipment inspect --fix`, so the step links the installed schemas and commits. | `.github/scripts/install-release.sh` | changed |
| Add to `tools/install-release.test.ts` the case of the emitted schema folders, asserting the script exits 0 and removes them. | `tools/install-release.test.ts` | changed |
| Add the script `test:changed` to `package.json` as `vitest run --changed origin/main`, so it runs only the tests the edits reach. | `package.json` | changed |

## Procedures

| Procedure | Environment | Treatment | Outcome |
| --- | --- | --- | --- |
| bucle-corto | local | executed | passed |
