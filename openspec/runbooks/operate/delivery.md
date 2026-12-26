# delivery

### Procedure: cambio-secuencial · Open, integrate and close one repository change

[@origin:2026-12-26-package-holds-any-use](https://github.com/aquine-kujaruk/openspec-schemas/issues/469) @env:local,prod @by:person

**When** Starting a change or resuming an interrupted integration.

**Requires** Git, OpenSpec, APM and the `github-personal` and `plans-in-github` access.

**Steps**

1. Fetch origin. Inspect the open plans (`gh issue list --label plan`), worktrees, pull requests to main, the previous closure and pending decisions. Resume the first unfinished delivery. If there is no new intention, propose the first pending decision.
2. Fast-forward local main and confirm it equals origin/main. When the release workflow of the last merge is still running, wait for it, fast-forward again, and run `pnpm install`.
3. Confirm `apm.yml` pins the highest `packages-v<version>` on origin and `pnpm exec factory --version` prints that version. When it does not, because the workflow's install step failed, point `apm.yml` at the highest, run `apm install`, set `devDependencies.factory` to the new tarball, run `pnpm install` and `pnpm exec factory equipment inspect --fix`, and deliver `chore(deps): install factory <version>` on its own branch first.
4. Create a change branch from the clean checkout. Plan the change. Its plan lists the combinations of use the change must hold (how many products, of which kinds, platforms and schemas, how they are joined, with products declared or not, with changes in the folder or in GitHub), one task tries each of them with the real command, and the plan says what the change does not cover. While planning, ask the person whether they want to review its pull request, and record the answer. Obtain approval, then validate the plan and publish it with `pnpm exec factory artifact publish <change>`. Start implementation from a clean tree.
5. Implement, verify and archive: the archive leaves the plan in its issues. Review the consolidated artifacts and update any pending decision the change enforces. Commit the result.
6. Run `pnpm run check` on the final tree. Push the branch and open its PR against main with the `create-pull-request` skill, with the evidence verify printed under 📸 Evidence and ✅ How I verified it, and the line `Closes #…` that the archive printed. Merge it with the commits intact without asking and without waiting for the `check` workflow, unless the plan records that the person reviews it. In that case, leave it open and tell them.
7. Go back to step 2, so the next session starts on the release this delivery published.

**Verification** `pnpm run check` passed on the final tree, the PR carries verify's evidence and is merged (or left open for the person, as the plan records). The plan lists its combinations and a ticked task tried them. The plan and its phases are closed issues with the plan marked `archived`, `openspec/changes/` holds no file in git, local main matches origin/main, and `pnpm exec factory --version` prints the highest published release.

### Procedure: bucle-corto · Check each task against the tests of its side

[@origin:2026-12-01-check-by-side](https://github.com/aquine-kujaruk/openspec-schemas/issues/276) @env:local @by:person

**When** Building a change: after each task, before ticking it, and at the close of each phase.

**Requires** The change's worktree with `pnpm install` run and `origin/main` fetched.

**Steps**

1. Name the side of the change in its plan: `factory` (files under `factory/`, `test/unit`, `test/acceptance`, `test/integration`) or `schemas` (files under `schemas/`, `test/schemas`, `tools`). A change that edits `factory/sdk.ts` or `factory/shared/domain/schemas/configuration.schema.ts` touches both. A change that would touch both otherwise is split in two linked changes.
2. After each task, run `pnpm run test:changed`. It runs only the test files that the edits since `origin/main` reach.
3. At the close of each phase, run the check of the side: `pnpm run check:factory` or `pnpm run check:schemas`.
4. Once, when every task is ticked and before the pull request, run the whole suite with `pnpm run check`; the `verify` skill runs it too.

**Verification** `pnpm run check:factory` prints only test files of `test/unit`, `test/acceptance` and `test/integration`; `pnpm run check:schemas` prints none of them; both exit 0.
