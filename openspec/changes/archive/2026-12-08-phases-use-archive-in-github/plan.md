---
name: phases-use-archive-in-github
description: The plan and archive skills, the flow instruction and the documentation follow the archive to GitHub.
created_at: 2026-12-08
created_by: Edgar
approved_at: 2026-12-08
schema: spec-plan
---

# The phases read history where it lives

## Goal

In a project whose artifacts live in GitHub, the agent reads archived changes there, by the module they touched or by the link of a standing block, and the archive skill says what happens to the files. The linked change `archive-lives-in-github` gives the commands and the labels.

## Findings

- The plan skill and the plan's instruction send the agent to `openspec/changes/archive` for context, with the same sentences, and `test/schemas/flow/plan.test.ts` looks for them (read 2026-12-08).
- `docs/flow.md` says the archive stays in the repository, and `docs/upgrading.md` tells how to move open changes only (read 2026-12-08).

## Decisions

- The agent finds history in GitHub with `gh issue list --label archived --label spec:<module> --state all` and opens the plan a standing block links. The discarded option was a command of the factory, which would only wrap it. @by:agent
- The sentence that names the folder stays and gains the one that names GitHub, so a folder project reads what it read. @by:agent
- The pull request is the same one of the linked change. @by:agent

## Open questions

None.

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The skills and the documentation follow the archive

**Proves** flow/plan

Both texts that send the agent to the archive gain this sentence, after the one about `openspec/changes/archive`: "In a project whose artifacts live in GitHub the archive is there: open the plan the `@origin` of a standing block links, or list those of a module with `gh issue list --label archived --label spec:<product>/<module> --state all`."

- [x] Add it to `planInstruction` in `schemas/spec-plan/schema.ts`.
- [x] Add it to step 5 of `schemas/shared/phases/plan/SKILL.md`.
- [x] Say in `schemas/shared/phases/archive/SKILL.md` that spikes are committed before archiving, that in GitHub the change's folder leaves the repository, and that an abandoned branch gets its files back with `pnpm exec factory artifact fetch <number>`.
- [x] Say in `schemas/shared/instructions/flow.md` that an archived change stays in GitHub and the repository keeps only what stands.
- [x] Correct "Where open changes live" in `docs/flow.md`: the module labels, the mark of an archived plan, the links both ways, what stays in the repository and `factory artifact move`.
- [x] Add to `docs/upgrading.md` how a GitHub project moves its archive: `gh` signed in, a clean tree on a branch, `pnpm exec factory artifact move`, the checks, and the commit that removes the folder.
- [x] Add to `test/schemas/flow/plan.test.ts` the cases of the new outline.
- [x] Verify the phase with `pnpm run check:schemas`. @unchanged

## Feedback

## Next step

Build after `archive-lives-in-github`, on the same branch.
