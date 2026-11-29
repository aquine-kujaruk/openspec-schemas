# delivery

### Procedure: cambio-secuencial · Open, integrate and close one repository change

@origin:2026-11-29-archive-delivers-and-reinstalls @env:local,prod @by:agent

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
