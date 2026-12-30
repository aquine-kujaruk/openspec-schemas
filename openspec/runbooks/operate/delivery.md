# delivery

### Procedure: cambio-secuencial · Open, integrate and close one repository change

From the plan [2026-12-30-decision-model-on-opencode](https://github.com/aquine-kujaruk/openspec-schemas/issues/630). <!-- @origin:2026-12-30-decision-model-on-opencode @env:local,prod @by:person -->

**When** Starting a change or resuming an interrupted integration.

**Requires** Git, OpenSpec, APM, the `github-personal` and `plans-in-github` access, and the key of `probe-decision-model` in the `.env` of the original checkout.

**Steps**

1. Fetch origin. Inspect the open plans (`gh issue list --label plan`), worktrees, pull requests to main, the previous closure and pending decisions. Resume the first unfinished delivery. If there is no new intention, propose the first pending decision.
2. Fast-forward local main and confirm it equals origin/main. When the release workflow of the last merge is still running, wait for it, fast-forward again, and run `pnpm install`.
3. Confirm `apm.yml` pins the highest `packages-v<version>` on origin and `pnpm exec factory --version` prints that version. When it does not, deliver `chore(deps): install factory <version>` on its own branch first, as the release procedure says.
4. Create the change's worktree and branch from the clean checkout, at `~/.worktrees/<repository>/<branch>`, and run `pnpm install` in it.
5. Run `pnpm exec factory equipment inspect --fix` in the worktree. It copies the `.env` of the original checkout and must report no key as missing.
6. Bring the kept checks, with the command below. When the original checkout has none, the first check runs everything.
7. Plan the change. Its plan lists the combinations of use it must hold, one task tries each with the real command, and it says what it does not cover. Ask the person whether they review its pull request, and record the answer.
8. Obtain approval, validate the plan and publish it with `pnpm exec factory artifact publish <change>`. Then remove the worktree of the plan and its branch: the plan is in GitHub.
9. To build, make a fresh worktree as in steps 4 to 6 and bring the plan with `pnpm exec factory work-order take <change>`. Start from a clean tree.
10. Implement, verify and archive: the archive leaves the plan in its issues. Review the consolidated artifacts and update any pending decision the change enforces. Commit the result.
11. Run `pnpm run check` on the final tree. Push the branch and open its pull request against main with the `create-pull-request` skill, with verify's evidence, the last line of the check and the line `Closes #…` of the archive.
12. Merge it with the commits intact without asking, unless the plan records that the person reviews it. In that case leave it open and tell them.
13. Once it is merged, take the kept checks back with the second command below, then remove the worktree and its branch and run `git pull --ff-only` in the original checkout.
14. Go back to step 2, so the next session starts on the release this delivery published.

```bash
mkdir -p node_modules/.vite && cp -r <original checkout>/node_modules/.vite/task-cache node_modules/.vite/
rm -rf <original checkout>/node_modules/.vite/task-cache && cp -r node_modules/.vite/task-cache <original checkout>/node_modules/.vite/
```

**Verification** `pnpm run check` passed on the final tree, and the pull request carries verify's evidence and is merged, or left open as the plan records. The plan and its phases are closed issues marked `archived`, `git worktree list` shows only the original checkout, and local main matches origin/main.

### Procedure: bucle-corto · Check each task against what it can break

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @env:local @by:person

**When** Building a change: after each task, before ticking it, and at the close of each phase.

**Requires** The change's worktree with `pnpm install` run, `origin/main` fetched and the kept checks brought from the original checkout.

**Steps**

1. After each task, run `pnpm run test:changed`. It runs only the test files whose imports reach the edits since `origin/main`; a test that starts the command as a process is not among them.
2. At the close of each phase, run `pnpm exec vp run checks`. It repeats the checks that read a file you changed, those tests included, and answers the rest from what it kept. `pnpm exec vp run --dry-run checks` says which ones without running them.
3. Once, when every task is ticked and before the pull request, run `pnpm run check`. After `verify` it repeats only what verify does not cover.

**Verification** `pnpm exec vp run --dry-run checks` after a passing check answers that every check is a hit.
