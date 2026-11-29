---
name: archive-delivers-and-reinstalls
description: This repository's own configuration delivers an archived change to main through a pull request, unless the person asked to review it, reinstalls the newest release after each delivery, and runs the checks on pull requests.
created_at: 2026-11-29
created_by: Edgar
schema: spec-plan
approved_at: 2026-11-29
---

# Archiving delivers, and every session starts on the newest release

## Goal

Delivery is this repository's configuration, not the package's: the factory stays out of how a project versions its code. This repository gets a committed project rule, `.claude/rules/branches.md`, as M·A·U already has:

- Every change starts on a fresh branch from an up-to-date `main`.
- Archiving is the person's approval. Right after it, the change goes to `main` through a pull request that is merged without asking, unless the person said, while planning, to leave the pull request for their review.
- After each delivery the repository pulls `main` and reinstalls the newest release, so every session starts on the last update.

A `check` workflow runs on every pull request, and the release workflow's own install step works on a fresh checkout.

## Findings

- M·A·U keeps the rule as its own `.claude/rules/branches.md`, written by hand and committed. Source: `~/Documents/dev/personal/mau/.claude/rules/branches.md`, `git ls-files`, 2026-11-29.
- The person said the rule is the project's configuration, not any schema's: the package does not get involved in a project's code versioning. They also said: deliver straight to `main` for now, unless they say otherwise; while planning (`hash-it-out`, an interview), ask what they expect; when they have a doubt, they will say to leave the pull request for them to review. Source: the person, 2026-11-29.
- The release workflow published `v1.0.1` and `packages-v1.0.1`. Its step "Install the published release in this repository" then failed: on a fresh checkout `apm install` refused to overwrite `.claude/skills/setup/SKILL.md`, `.claude/skills/setup/assets/manifest.json` and their `.agents` copies ("no trustworthy local deployment baseline… use --force only to intentionally overwrite it"). Source: run 46281543501, 2026-11-29.
- Installing 1.0.1 by hand showed a second fault in the script: `apm install` removes the old tarball, so the next `pnpm add -w -D ./…/factory-1.0.1.tgz` fails reading `factory-1.0.0.tgz`. Setting `devDependencies.factory` to the new tarball and running `pnpm install` works. Source: local install on `chore/install-factory-1.0.1`, 2026-11-29.
- `.github/workflows/` holds only `release.yml`, on push to `main`, so pull request #26 was merged with no check. Source: `ls .github/workflows`, 2026-11-29.
- The person asked that each delivered pull request be followed not only by merging and pulling `main`, but also by updating the APM package, so every start is on the last update. Source: the person, 2026-11-29.

## Decisions

- The rule is a project file, `.claude/rules/branches.md`. APM leaves it alone because it manages only the files it wrote, and so does the guard, which protects `.claude/skills` and the settings but not `.claude/rules`. Shipping it in the package was discarded by the person. @by:person
- Delivery is straight to `main` unless the person asked to review the pull request. While planning, the agent asks whether they want to review it when the change is risky or they doubt it, and records the answer under Decisions. @by:person
- The install script runs `apm install --force`: on a fresh checkout every file APM would overwrite is a committed copy of what APM itself wrote, which the guard keeps agents from editing. @by:agent
- The script pins the new tarball by editing `devDependencies.factory` and running `pnpm install`, instead of `pnpm add`. @by:agent

## Open questions

## Architecture decisions

### Decision: delivery-is-project-configuration · Delivery belongs to the project, not to the package

@adds @area:production @topic:delivery @applies:repository,ci @enforced:branches-rule,check-workflow @by:person

How a change reaches `main` SHALL be configured by each project, not shipped by the package. In this repository, an archived change SHALL be delivered to `main` through a merged pull request without asking, unless the person asked to review it, and every session SHALL start on the newest release.

**Why** Each "do I deliver it?" question is a bottleneck on the person's attention (2026-11-27). The factory must not impose a way of versioning code on the projects that install it (2026-11-29).

**Alternatives** A package-wide delivery rule: discarded by the person. Asking before every merge: discarded by the person.

**Consequences** Each project writes its own rule; M·A·U keeps its own.

## Procedures

### Procedure: cambio-secuencial · Open, integrate and close one repository change

@modifies:cambio-secuencial @base:2026-11-29-factory-runs-on-its-last-release @purpose:operate @topic:delivery @env:local,prod @by:agent

**When** Starting a change or resuming an interrupted integration.

**Requires** Git, OpenSpec, APM and the `github-personal` access.

**Steps**

1. Fetch origin. Inspect active changes, worktrees, pull requests to main, the previous closure and pending decisions. Resume the first unfinished delivery. If there is no new intention, propose the first pending decision.
2. Fast-forward local main and confirm it equals origin/main. When the release workflow of the last merge is still running, wait for it, fast-forward again, and run `pnpm install`.
3. Confirm `apm.yml` pins the highest `packages-v<version>` on origin and `pnpm exec factory --version` prints that version. When it does not, because the workflow's install step failed, point `apm.yml` at the highest, run `apm install`, set `devDependencies.factory` to the new tarball, run `pnpm install` and `pnpm exec factory equipment inspect --fix`, and deliver `chore(deps): install factory <version>` on its own branch first.
4. Create a change branch from the clean checkout. Plan the change; while planning, ask the person whether they want to review its pull request, and record the answer. Obtain approval, then validate and commit the plan and its artifacts. Start implementation from a clean tree.
5. Implement, verify and archive. Review the consolidated artifacts and update any pending decision the change enforces. Commit the result separately from the approved plan.
6. Push the branch, open its PR against main and wait for the `check` workflow. Merge it with the commits intact without asking, unless the plan records that the person reviews it. In that case, leave it open and tell them.
7. Go back to step 2, so the next session starts on the release this delivery published.

**Verification** The PR has a passing `check` run and is merged (or left open for the person, as the plan records). The approved plan and the implementation are in history, the OpenSpec change is archived, local main matches origin/main, and `pnpm exec factory --version` prints the highest published release.

## Screens

## Phases

### Phase 1: The project rule

**Tests**

- No suite: the rule is read by agents. The verification task reads it back.

- [x] write `.claude/rules/branches.md` with the rule: fresh branch from an up-to-date `main`; archiving is the approval; deliver right after archiving through a PR against `main`, merged with commits intact once `check` passes, without asking, unless the plan records that the person reviews it; while planning, ask whether they want to review it; after delivery, follow step 2 of `cambio-secuencial` to pull and reinstall
- [x] delete the section "Pendiente: archivar es entregar a `main`, sin preguntar" from `AGENTS.md`, keeping Edgar's other notes
- [x] verify the phase: `git ls-files .claude/rules/branches.md` lists it and `apm install` leaves it unchanged (`git diff --exit-code .claude/rules/branches.md`)

### Phase 2: Pull requests run the checks

**Tests**

- `test/schemas/release-workflow.test.ts` (new): `check.yml` runs on pull requests against `main` with the same install, gauge and check steps as `release.yml`.

- [x] write `.github/workflows/check.yml`: on pull requests against `main`, pnpm 11.22.0 and Node 22.22.3, `pnpm install --frozen-lockfile`, `pnpm run factory:dev gauge make`, `pnpm run check`
- [x] write `test/schemas/release-workflow.test.ts` comparing those steps with `release.yml`'s
- [x] verify the phase: `pnpm exec vitest run test/schemas/release-workflow.test.ts`

### Phase 3: The release installs itself on a fresh checkout

**Tests**

- `tools/install-release.test.ts`: the logged calls become `apm install --force`, `apm compile`, `pnpm install`, `pnpm exec factory equipment inspect --fix`, and `package.json` names the new tarball.

- [x] change `apm install` to `apm install --force` in `.github/scripts/install-release.sh`
- [x] replace `pnpm add -w -D …` in `install-release.sh` with setting `devDependencies.factory` to `file:.claude/skills/setup/assets/factory-<version>.tgz` (with `node -e`) followed by `pnpm install`
- [x] update the expected calls and add the `package.json` check in `tools/install-release.test.ts`
- [x] verify the phase: `pnpm exec vitest run tools/install-release.test.ts`

## Feedback

## Next step

Implement every phase in order, after the changes before it in the implementation order.
