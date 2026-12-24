# delivery

### Decision: delivery-is-project-configuration · Delivery belongs to the project, not to the package

[@origin:2026-11-29-archive-delivers-and-reinstalls](https://github.com/aquine-kujaruk/openspec-schemas/issues/207) @applies:repository,ci @enforced:branches-rule,check-workflow @by:person

How a change reaches `main` SHALL be configured by each project, not shipped by the package. In this repository, an archived change SHALL be delivered to `main` through a merged pull request without asking, unless the person asked to review it, and every session SHALL start on the newest release.

**Why** Each "do I deliver it?" question is a bottleneck on the person's attention (2026-11-27). The factory must not impose a way of versioning code on the projects that install it (2026-11-29).
