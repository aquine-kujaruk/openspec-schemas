---
change: the-archive-is-history
verdict: verified
digest: 5ade6a49eec4af57a348eadb29073106a0337bfd743662a139a26c84078f93c3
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
