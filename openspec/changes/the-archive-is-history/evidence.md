---
change: the-archive-is-history
verdict: verified
digest: 10cc6e2204fba34e747cd4cf518c688b6ae8f6ad344726424ca4fa63ab7170ae
---

# Evidence of the-archive-is-history

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| flow/plan | Planning stands on what is consolidated, and the archive is history | planning with `a consolidated decision and an older archived change that disagrees` takes `the consolidated decision` as the rule | passed |
| flow/plan | Planning stands on what is consolidated, and the archive is history | planning with `two archived changes that disagree, neither consolidated` takes `the newer archived change, cited as context` as the rule | passed |
| flow/plan | Planning stands on what is consolidated, and the archive is history | planning with `a consolidated decision the intention contradicts` takes `a block that modifies the consolidated one` as the rule | passed |

## Checks

Every check passes.

## Review

Skipped: the project configures no OPENAI_API_KEY.

## Procedures

None.
