# plans

### Procedure: plans-in-github · Reach the issues that hold a project's plans

[@origin:2026-12-08-artifacts-live-in-github](https://github.com/aquine-kujaruk/openspec-schemas/issues/343) @env:local,prod @probed:2026-12-07 @by:agent

**When** Publishing, fetching or taking a change in a project whose artifacts live in GitHub.

**Requires** `gh`, logged in with an account that can write issues in the repository, or its token in `GH_TOKEN`. A cloud session receives `GH_TOKEN` from its environment.

**Steps**

1. `gh api repos/{owner}/{repo} --jq .has_issues` in the project's checkout.
2. `gh api "repos/{owner}/{repo}/issues?labels=plan&state=open" --jq '.[].number'`.

**Verification** The first prints `true` and the second lists the open plans, or nothing when there are none.
