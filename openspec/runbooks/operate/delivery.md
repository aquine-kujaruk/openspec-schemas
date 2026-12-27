# delivery

### Procedure: cambio-secuencial · Open, integrate and close one repository change

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @env:local,prod @by:person

**When** Starting a change or resuming an interrupted integration.

**Requires** Git, OpenSpec, APM and the `github-personal` and `plans-in-github` access.

**Steps**

1. Fetch origin. Inspect the open plans (`gh issue list --label plan`), worktrees, pull requests to main, the previous closure and pending decisions. Resume the first unfinished delivery. If there is no new intention, propose the first pending decision.
2. Fast-forward local main and confirm it equals origin/main. When the release workflow of the last merge is still running, wait for it, fast-forward again, and run `pnpm install`.
3. Confirm `apm.yml` pins the highest `packages-v<version>` on origin and `pnpm exec factory --version` prints that version. When it does not, because the workflow's install step failed, point `apm.yml` at the highest, run `apm install`, set `devDependencies.factory` to the new tarball, run `pnpm install` and `pnpm exec factory equipment inspect --fix`, and deliver `chore(deps): install factory <version>` on its own branch first.
4. Create the change's worktree and branch from the clean checkout, and run `pnpm install` in it. Bring the kept checks: `mkdir -p node_modules/.vite && cp -r <original checkout>/node_modules/.vite/task-cache node_modules/.vite/`. When the original checkout has none, the first check runs everything.
5. Plan the change. Its plan lists the combinations of use the change must hold (how many products, of which kinds, platforms and schemas, how they are joined, with products declared or not, with changes in the folder or in GitHub), one task tries each of them with the real command, and the plan says what the change does not cover. While planning, ask the person whether they want to review its pull request, and record the answer. Obtain approval, then validate the plan and publish it with `pnpm exec factory artifact publish <change>`. Start implementation from a clean tree.
6. Implement, verify and archive: the archive leaves the plan in its issues. Review the consolidated artifacts and update any pending decision the change enforces. Commit the result.
7. Run `pnpm run check` on the final tree. It repeats only the checks whose files changed since they passed. Push the branch and open its PR against main with the `create-pull-request` skill, with the evidence verify printed under 📸 Evidence and ✅ How I verified it, the last line of the check, and the line `Closes #…` that the archive printed. Merge it with the commits intact without asking, unless the plan records that the person reviews it. In that case, leave it open and tell them.
8. Before removing the worktree, take the kept checks back: `rm -rf <original checkout>/node_modules/.vite/task-cache && cp -r node_modules/.vite/task-cache <original checkout>/node_modules/.vite/`.
9. Go back to step 2, so the next session starts on the release this delivery published.

**Verification** `pnpm run check` passed on the final tree, the PR carries verify's evidence and is merged (or left open for the person, as the plan records). The plan lists its combinations and a ticked task tried them. The plan and its phases are closed issues with the plan marked `archived`, `openspec/changes/` holds no file in git, local main matches origin/main, and `pnpm exec factory --version` prints the highest published release.

### Procedure: bucle-corto · Check each task against what it can break

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @env:local @by:person

**When** Building a change: after each task, before ticking it, and at the close of each phase.

**Requires** The change's worktree with `pnpm install` run, `origin/main` fetched and the kept checks brought from the original checkout.

**Steps**

1. After each task, run `pnpm run test:changed`. It runs only the test files whose imports reach the edits since `origin/main`; a test that starts the command as a process is not among them.
2. At the close of each phase, run `pnpm exec vp run checks`. It repeats the checks that read a file you changed, those tests included, and answers the rest from what it kept. `pnpm exec vp run --dry-run checks` says which ones without running them.
3. Once, when every task is ticked and before the pull request, run `pnpm run check`. After `verify` it repeats only what verify does not cover.

**Verification** `pnpm exec vp run --dry-run checks` after a passing check answers that every check is a hit.
