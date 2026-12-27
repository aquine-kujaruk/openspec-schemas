# delivery

### Decision: delivery-is-project-configuration · Delivery belongs to the project, not to the package

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @applies:repository,ci @enforced:branches-rule,release-workflow-test @by:person

How a change reaches `main` SHALL be configured by each project, not shipped by the package. In this repository, an archived change SHALL be delivered to `main` through a merged pull request without asking, unless the person asked to review it, and every session SHALL start on the newest release.

**Why** Each "do I deliver it?" question is a bottleneck on the person's attention (2026-11-27). The factory must not impose a way of versioning code on the projects that install it (2026-11-29).

### Decision: a-change-is-proved-once · What a session proved is not proved again

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @applies:repository,ci @enforced:release-workflow-test @by:person

A change of this repository SHALL be proved once, in its session, by the kept checks of its final tree. GitHub SHALL run only what a session cannot prove: that the package builds, installs and releases on a clean machine with the oldest Node it supports. No workflow SHALL run on a pull request.

**Why** Nobody waited for the run on the pull request, which never failed in 61 times. The two failures of the run before publishing, in 72, came from the machine and not from the code.
